"""
AquaFair — Data Models
======================
Pydantic models for the Smart Water Distribution & Allocation System.
Supports official problem statement schema, structured alerts, and distribution history.
"""

from __future__ import annotations

from pydantic import BaseModel, Field, model_validator, field_validator
from typing import Optional


class Area(BaseModel):
    """Represents a city zone / distribution area."""

    area_id: str = Field(..., description="Unique zone identifier (e.g. 'kg_01')")
    name: str = Field(..., description="Human-readable zone name")
    number_of_households: int = Field(
        default=0, ge=0, description="Number of households in the zone"
    )
    population: int = Field(..., ge=0, description="Total population served")
    priority_level: int = Field(
        ...,
        ge=1,
        le=5,
        description="Priority tier: 1 (lowest) to 5 (critical — hospitals, etc.)",
    )
    minimum_required_quantity: float = Field(
        default=0.0,
        ge=0.0,
        description="Minimum essential water requirement (Liters/day)",
    )
    previous_consumption: Optional[float] = Field(
        default=None,
        ge=0.0,
        description="Previous day consumption in Liters (None if missing)",
    )
    average_consumption: float = Field(
        default=0.0, ge=0.0, description="Average daily consumption in Liters"
    )
    seasonal_demand: float = Field(
        default=1.0,
        ge=0.1,
        le=3.0,
        description="Seasonal multiplier (e.g. 1.15 for summer peak)",
    )
    trend_factor: float = Field(
        default=1.0,
        ge=0.1,
        le=3.0,
        description="Growth/trend multiplier (e.g. 1.05)",
    )
    lat: float = Field(..., description="Latitude coordinate")
    lng: float = Field(..., description="Longitude coordinate")

    # Backward compatibility properties & validators
    @model_validator(mode="before")
    @classmethod
    def reconcile_aliases(cls, data: dict) -> dict:
        if not isinstance(data, dict):
            return data

        # number_of_households <-> households
        if "number_of_households" not in data and "households" in data:
            data["number_of_households"] = data["households"]
        elif "households" not in data and "number_of_households" in data:
            data["households"] = data["number_of_households"]

        # minimum_required_quantity <-> minimum_essential
        if "minimum_required_quantity" not in data and "minimum_essential" in data:
            data["minimum_required_quantity"] = data["minimum_essential"]
        elif "minimum_essential" not in data and "minimum_required_quantity" in data:
            data["minimum_essential"] = data["minimum_required_quantity"]

        # average_consumption <-> base_demand / historical_consumption
        if "average_consumption" not in data:
            if "base_demand" in data:
                data["average_consumption"] = data["base_demand"]
            elif "historical_consumption" in data:
                data["average_consumption"] = data["historical_consumption"]

        # seasonal_demand <-> seasonal_factor
        if "seasonal_demand" not in data and "seasonal_factor" in data:
            data["seasonal_demand"] = data["seasonal_factor"]
        elif "seasonal_factor" not in data and "seasonal_demand" in data:
            data["seasonal_factor"] = data["seasonal_demand"]

        return data

    @property
    def households(self) -> int:
        return self.number_of_households

    @property
    def minimum_essential(self) -> float:
        return self.minimum_required_quantity

    @property
    def base_demand(self) -> float:
        return self.average_consumption

    @property
    def seasonal_factor(self) -> float:
        return self.seasonal_demand


class WaterSupply(BaseModel):
    """Current state of the water supply system."""

    tank_capacity: float = Field(
        ..., ge=0.0, description="Maximum tank capacity (Liters)"
    )
    current_tank_level: float = Field(
        ..., ge=0.0, description="Current water level in tank (Liters)"
    )
    daily_available_supply: float = Field(
        ..., ge=0.0, description="Water available for distribution today (Liters)"
    )
    distribution_schedule: Optional[str] = Field(
        default="Daily 05:30 - 09:30 & 16:30 - 18:30",
        description="Active distribution schedule",
    )

    @field_validator("current_tank_level")
    @classmethod
    def tank_level_within_capacity(cls, v: float, info) -> float:
        capacity = info.data.get("tank_capacity")
        if capacity is not None and v > capacity:
            raise ValueError(
                f"current_tank_level ({v}) cannot exceed tank_capacity ({capacity})"
            )
        return v


class AllocationResult(BaseModel):
    """Allocation outcome for a single zone after optimization."""

    area_id: str
    name: str
    expected_demand: float = Field(
        ..., description="Calculated demand: Base × Seasonal × Trend"
    )
    minimum_essential: float = Field(
        ..., description="Minimum essential requirement (Liters)"
    )
    allocated_amount: float = Field(
        ..., ge=0.0, description="Final allocated water (Liters)"
    )
    fulfillment_ratio: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="Fraction of demand fulfilled (A_i / D_i)",
    )
    shortage: float = Field(
        ..., ge=0.0, description="Unmet demand (D_i - A_i), floored at 0"
    )
    is_emergency_cut: bool = Field(
        default=False,
        description="True if zone was subject to emergency rationing",
    )
    priority_level: int = Field(..., ge=1, le=5)
    lat: float = Field(default=0.0, description="Zone latitude")
    lng: float = Field(default=0.0, description="Zone longitude")


class StructuredAlert(BaseModel):
    """Requirement 6: Structured system alert with municipal recommendation."""

    id: str = Field(..., description="Unique alert identifier")
    severity: str = Field(
        ..., pattern=r"^(CRITICAL|WARNING|INFO)$", description="Alert severity"
    )
    title: str = Field(..., description="Short alert headline")
    message: str = Field(..., description="Detailed description")
    zone_name: Optional[str] = Field(default=None, description="Impacted zone name")
    timestamp: str = Field(..., description="Alert timestamp")
    recommended_action: str = Field(
        ..., description="Actionable recommendation for municipal engineers"
    )


class SystemMetrics(BaseModel):
    """Aggregate system-wide metrics produced after each allocation run."""

    total_supply: float
    total_demand: float
    total_essential: float
    total_allocated: float
    total_shortage: float
    jains_fairness_index: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Jain's Fairness Index scaled to 0-100%",
    )
    mode: str = Field(
        ...,
        pattern=r"^(NORMAL|EMERGENCY_SHORTAGE)$",
        description="Operating mode: NORMAL or EMERGENCY_SHORTAGE",
    )
    alerts: list[str] = Field(
        default_factory=list,
        description="String alerts list for backward compatibility",
    )
    structured_alerts: list[StructuredAlert] = Field(
        default_factory=list,
        description="Structured alerts list for Requirement 6",
    )


class HistoryRecord(BaseModel):
    """Requirement 7: Distribution History Ledger Record."""

    run_id: str
    timestamp: str
    scenario_name: str = "Standard Allocation"
    total_supply: float
    total_demand: float
    total_allocated: float
    total_essential: float
    jains_fairness_index: float
    mode: str
    alerts_count: int
    structured_alerts: list[StructuredAlert] = Field(default_factory=list)
    allocations_snapshot: list[AllocationResult] = Field(default_factory=list)


class AllocateRequest(BaseModel):
    """Payload for POST /api/allocate. Supports custom supply and custom zone array."""

    daily_available_supply: Optional[float] = Field(
        default=None, gt=0.0, description="Total water to distribute (Liters)"
    )
    water_supply: Optional[WaterSupply] = Field(
        default=None, description="Full water supply configuration"
    )
    areas: Optional[list[Area]] = Field(
        default=None, description="Custom array of zone areas"
    )
    custom_overrides: Optional[dict] = Field(
        default=None,
        description="Optional per-zone overrides keyed by area_id",
    )
    scenario_name: Optional[str] = Field(
        default="Standard Run",
        description="Optional label for the history ledger",
    )


class PresetResponse(BaseModel):
    """Response schema for preset endpoints (e.g. GET /api/presets/kangeyam)."""

    water_supply: WaterSupply
    areas: list[Area]


class ExplainRequest(BaseModel):
    """Payload for POST /api/explain."""

    area_id: str = Field(..., description="Zone to explain")
    allocation_data: dict = Field(
        ..., description="Allocation result dict for the zone"
    )


class AllocateResponse(BaseModel):
    """Full response for the /api/allocate endpoint."""

    metrics: SystemMetrics
    allocations: list[AllocationResult]
