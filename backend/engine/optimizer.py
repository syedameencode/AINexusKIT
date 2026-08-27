"""
AquaFair — Optimization Engine
================================
Implements the complete mathematical water distribution pipeline:

  1. Demand calculation:  D_i = Base_Demand_i × Seasonal_Factor_i × Trend_Factor_i
  2. Mode switching:      NORMAL  (S ≥ ΣM_i)  vs  EMERGENCY_SHORTAGE  (S < ΣM_i)
  3. Normal-mode:         Constrained quadratic optimization via scipy
  4. Emergency-mode:      Priority-weighted proportional rationing
  5. Jain's Fairness:     J = (Σx_i)² / (n · Σx_i²)  ×  100
  6. Structured alert generation (CRITICAL / WARNING / INFO)
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import Optional

import numpy as np
from scipy.optimize import minimize, LinearConstraint, Bounds

from backend.models import (
    Area,
    AllocationResult,
    StructuredAlert,
    SystemMetrics,
    AllocateResponse,
)

logger = logging.getLogger(__name__)


# ── Demand Forecasting ──────────────────────────────────────────────────────

def calculate_demand(area: Area) -> float:
    """D_i = Base_Demand_i × Seasonal_Factor_i × Trend_Factor_i"""
    return area.base_demand * area.seasonal_factor * area.trend_factor


# ── Weight Calculation ───────────────────────────────────────────────────────

def _compute_weights(
    areas: list[Area],
    demands: np.ndarray,
) -> np.ndarray:
    """
    w_i = 0.4 × priority_i  +  0.3 × (pop_i / Σpop)  +  0.3 × (D_i / ΣD)
    Normalised so Σw = 1.
    """
    total_pop = sum(a.population for a in areas) or 1
    total_demand = float(demands.sum()) or 1.0

    raw = np.array(
        [
            0.4 * a.priority_level
            + 0.3 * (a.population / total_pop)
            + 0.3 * (d / total_demand)
            for a, d in zip(areas, demands)
        ],
        dtype=np.float64,
    )
    return raw / raw.sum()


# ── Normal-Mode Optimizer ────────────────────────────────────────────────────

def _optimize_normal(
    areas: list[Area],
    demands: np.ndarray,
    essentials: np.ndarray,
    supply: float,
) -> np.ndarray:
    """
    Constrained quadratic optimisation.

    Minimise   Σ  w_i · (D_i − A_i)²
    Subject to Σ  A_i  ≤  S
               M_i  ≤  A_i  ≤  D_i   ∀ i

    Uses scipy.optimize.minimize (SLSQP) for smooth constrained QP.
    """
    n = len(areas)
    weights = _compute_weights(areas, demands)

    # If supply covers all demand, just give everyone their demand
    if supply >= demands.sum():
        return demands.copy()

    # Initial feasible point: start at essentials
    x0 = essentials.copy()

    def objective(a: np.ndarray) -> float:
        return float(np.sum(weights * (demands - a) ** 2))

    def grad(a: np.ndarray) -> np.ndarray:
        return -2.0 * weights * (demands - a)

    # Bounds: M_i <= A_i <= D_i
    bounds = Bounds(lb=essentials, ub=demands)

    # Constraint: sum(A_i) <= S
    budget_constraint = LinearConstraint(
        np.ones(n, dtype=np.float64),
        lb=-np.inf,
        ub=supply,
    )

    result = minimize(
        objective,
        x0,
        jac=grad,
        method="SLSQP",
        bounds=bounds,
        constraints=[{"type": "ineq", "fun": lambda a: supply - a.sum()}],
        options={"maxiter": 500, "ftol": 1e-12},
    )

    if not result.success:
        logger.warning("Optimizer did not converge: %s — using best estimate", result.message)

    allocations = np.clip(result.x, essentials, demands)

    # Correct any floating-point budget overshoot
    overshoot = allocations.sum() - supply
    if overshoot > 0:
        # Trim proportionally from amounts above essential
        excess = allocations - essentials
        total_excess = excess.sum()
        if total_excess > 0:
            allocations = essentials + excess * (1 - overshoot / total_excess)
            allocations = np.clip(allocations, essentials, demands)

    return allocations


# ── Emergency-Mode Allocator ─────────────────────────────────────────────────

def _allocate_emergency(
    areas: list[Area],
    essentials: np.ndarray,
    supply: float,
) -> np.ndarray:
    """
    S < Σ M_i  →  not enough water even for essentials.

    Priority-weighted emergency distribution:
        E_i  =  0.6 × priority_i  +  0.4 × (M_i / ΣM_j)
    Normalise E so Σ(E_i · S) = S, then cap at M_i.

    Uses iterative water-filling to redistribute caps.
    """
    n = len(areas)
    total_essential = float(essentials.sum()) or 1.0

    # Raw emergency weights
    raw_e = np.array(
        [
            0.6 * a.priority_level + 0.4 * (essentials[i] / total_essential)
            for i, a in enumerate(areas)
        ],
        dtype=np.float64,
    )
    e_norm = raw_e / raw_e.sum()

    # Iterative water-filling: allocate proportionally, redistribute from caps
    allocations = np.zeros(n, dtype=np.float64)
    remaining = supply
    active = np.ones(n, dtype=bool)

    for _ in range(n + 1):  # converges in ≤ n iterations
        if not active.any() or remaining <= 0:
            break

        active_weights = e_norm * active
        w_sum = active_weights.sum()
        if w_sum <= 0:
            break

        proposal = (active_weights / w_sum) * remaining

        # Cap at M_i
        capped = np.minimum(proposal, essentials - allocations)
        capped = np.maximum(capped, 0.0)

        newly_capped = active & ((allocations + capped) >= essentials)
        allocations += capped
        remaining = supply - allocations.sum()

        if remaining <= 1e-6:
            break

        active[newly_capped] = False

    # Final safety: ensure sum == supply
    current_sum = allocations.sum()
    if current_sum > 0 and abs(current_sum - supply) > 1e-6:
        allocations *= supply / current_sum

    return np.clip(allocations, 0.0, essentials)


# ── Jain's Fairness Index ────────────────────────────────────────────────────

def jains_fairness_index(allocations: np.ndarray, demands: np.ndarray) -> float:
    """
    x_i  =  A_i / D_i
    J    =  (Σ x_i)² / (n · Σ x_i²)  ×  100

    Returns 0–100 (percentage).
    """
    n = len(allocations)
    if n == 0:
        return 100.0

    # Avoid division by zero for zones with zero demand
    safe_demands = np.where(demands > 0, demands, 1.0)
    x = allocations / safe_demands

    sum_x = float(x.sum())
    sum_x2 = float((x ** 2).sum())

    if sum_x2 == 0:
        return 100.0

    j = (sum_x ** 2) / (n * sum_x2) * 100.0
    return round(min(j, 100.0), 2)


# ── Legacy String Alert Generator ────────────────────────────────────────────

def _generate_alerts(
    areas: list[Area],
    allocations: np.ndarray,
    demands: np.ndarray,
    essentials: np.ndarray,
    mode: str,
) -> list[str]:
    alerts: list[str] = []

    if mode == "EMERGENCY_SHORTAGE":
        alerts.append(
            "⚠️  EMERGENCY SHORTAGE MODE ACTIVE — Supply is below aggregate essential needs."
        )

    for i, area in enumerate(areas):
        d_i = demands[i]
        a_i = allocations[i]
        m_i = essentials[i]
        ratio = a_i / d_i if d_i > 0 else 1.0

        if ratio < 0.70:
            alerts.append(
                f"🔴 CRITICAL: {area.name} (P{area.priority_level}) fulfillment at "
                f"{ratio:.0%} — allocated {a_i:,.0f}L of {d_i:,.0f}L demand."
            )
        if a_i < m_i:
            alerts.append(
                f"🚨 EMERGENCY CUT: {area.name} receiving {a_i:,.0f}L, "
                f"below essential minimum of {m_i:,.0f}L."
            )

    return alerts


# ── Structured Alert Generator (Requirement 6) ──────────────────────────────

def _generate_structured_alerts(
    areas: list[Area],
    allocations: np.ndarray,
    demands: np.ndarray,
    essentials: np.ndarray,
    supply: float,
    mode: str,
) -> list[StructuredAlert]:
    """
    Produce machine-readable StructuredAlert objects with severity,
    zone attribution, timestamp, and recommended municipal actions.
    """
    now = datetime.now(timezone.utc).isoformat()
    structured: list[StructuredAlert] = []

    total_essential = float(essentials.sum())

    # 🔴 CRITICAL — system-level emergency shortage
    if mode == "EMERGENCY_SHORTAGE":
        structured.append(
            StructuredAlert(
                id=f"alert-{uuid.uuid4().hex[:8]}",
                severity="CRITICAL",
                title="Emergency Shortage Mode Active",
                message=(
                    f"Total supply ({supply:,.0f}L) is below aggregate essential "
                    f"needs ({total_essential:,.0f}L). Priority-weighted emergency "
                    f"rationing is in effect."
                ),
                zone_name=None,
                timestamp=now,
                recommended_action=(
                    "Activate municipal emergency water tanker dispatch. "
                    "Contact regional water authority for emergency pipeline diversion. "
                    "Issue public conservation advisory."
                ),
            )
        )

    for i, area in enumerate(areas):
        d_i = demands[i]
        a_i = allocations[i]
        m_i = essentials[i]
        ratio = a_i / d_i if d_i > 0 else 1.0

        # 🟡 WARNING — zone fulfillment below 70%
        if ratio < 0.70:
            structured.append(
                StructuredAlert(
                    id=f"alert-{uuid.uuid4().hex[:8]}",
                    severity="WARNING",
                    title=f"Low Fulfillment: {area.name}",
                    message=(
                        f"Zone {area.name} (P{area.priority_level}) is receiving "
                        f"only {ratio:.0%} of its forecasted demand "
                        f"({a_i:,.0f}L of {d_i:,.0f}L)."
                    ),
                    zone_name=area.name,
                    timestamp=now,
                    recommended_action=(
                        f"Consider supplementary tanker delivery to {area.name}. "
                        f"Review if priority level P{area.priority_level} should be elevated."
                    ),
                )
            )

        # ℹ️ INFO — imputed data (missing previous_consumption)
        if area.previous_consumption is None:
            structured.append(
                StructuredAlert(
                    id=f"alert-{uuid.uuid4().hex[:8]}",
                    severity="INFO",
                    title=f"Data Imputed: {area.name}",
                    message=(
                        f"Zone {area.name} has no previous consumption record. "
                        f"Demand was estimated using municipal per-capita imputation "
                        f"(average_consumption={area.average_consumption:,.0f}L)."
                    ),
                    zone_name=area.name,
                    timestamp=now,
                    recommended_action=(
                        f"Install or repair metering infrastructure at {area.name} "
                        f"to improve forecasting accuracy."
                    ),
                )
            )

    return structured


# ── Public Entry Point ───────────────────────────────────────────────────────

def run_allocation(
    areas: list[Area],
    daily_supply: float,
    custom_overrides: Optional[dict] = None,
) -> AllocateResponse:
    """
    Master pipeline: demand → mode switch → optimise → metrics → alerts → response.

    Parameters
    ----------
    areas : list[Area]
        All registered distribution zones.
    daily_supply : float
        Total water available for distribution today (Liters).
    custom_overrides : dict | None
        Optional per-zone overrides (e.g. {"zone_03": {"base_demand": 25000}}).

    Returns
    -------
    AllocateResponse
        Contains SystemMetrics + per-zone AllocationResult list.
    """
    if not areas:
        return AllocateResponse(
            metrics=SystemMetrics(
                total_supply=daily_supply,
                total_demand=0.0,
                total_essential=0.0,
                total_allocated=0.0,
                total_shortage=0.0,
                jains_fairness_index=100.0,
                mode="NORMAL",
                alerts=["No zones registered."],
            ),
            allocations=[],
        )

    # Apply custom overrides
    if custom_overrides:
        for area in areas:
            if area.area_id in custom_overrides:
                overrides = custom_overrides[area.area_id]
                for key, value in overrides.items():
                    if hasattr(area, key):
                        setattr(area, key, value)

    n = len(areas)

    # 1. Compute demands
    demands = np.array([calculate_demand(a) for a in areas], dtype=np.float64)
    essentials = np.array([a.minimum_essential for a in areas], dtype=np.float64)

    total_demand = float(demands.sum())
    total_essential = float(essentials.sum())

    # 2. Mode switching
    if daily_supply >= total_essential:
        mode = "NORMAL"
        alloc_arr = _optimize_normal(areas, demands, essentials, daily_supply)
        is_emergency = [False] * n
    else:
        mode = "EMERGENCY_SHORTAGE"
        alloc_arr = _allocate_emergency(areas, essentials, daily_supply)
        is_emergency = [True] * n

    # 3. Build per-zone results
    total_allocated = float(alloc_arr.sum())
    total_shortage = max(total_demand - total_allocated, 0.0)

    allocation_results: list[AllocationResult] = []
    for i, area in enumerate(areas):
        d_i = demands[i]
        a_i = alloc_arr[i]
        ratio = a_i / d_i if d_i > 0 else 1.0
        shortage = max(d_i - a_i, 0.0)

        allocation_results.append(
            AllocationResult(
                area_id=area.area_id,
                name=area.name,
                expected_demand=round(d_i, 2),
                minimum_essential=round(area.minimum_essential, 2),
                allocated_amount=round(a_i, 2),
                fulfillment_ratio=round(min(ratio, 1.0), 4),
                shortage=round(shortage, 2),
                is_emergency_cut=is_emergency[i],
                priority_level=area.priority_level,
                lat=area.lat,
                lng=area.lng,
            )
        )

    # 4. Jain's Fairness Index
    fairness = jains_fairness_index(alloc_arr, demands)

    # 5. Legacy string alerts (backward compatibility)
    alerts = _generate_alerts(areas, alloc_arr, demands, essentials, mode)

    # 6. Structured alerts (Requirement 6)
    structured_alerts = _generate_structured_alerts(
        areas, alloc_arr, demands, essentials, daily_supply, mode
    )

    # 7. Assemble response
    metrics = SystemMetrics(
        total_supply=round(daily_supply, 2),
        total_demand=round(total_demand, 2),
        total_essential=round(total_essential, 2),
        total_allocated=round(total_allocated, 2),
        total_shortage=round(total_shortage, 2),
        jains_fairness_index=fairness,
        mode=mode,
        alerts=alerts,
        structured_alerts=structured_alerts,
    )

    return AllocateResponse(metrics=metrics, allocations=allocation_results)
