"""
AquaFair — Seed Data Generator
================================
Generates 10 realistic city zones and saves to data/mock_zones.json.
Optionally syncs to Firebase Firestore if credentials are available.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

# Ensure project root is importable
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.models import Area

# ── Zone Definitions ─────────────────────────────────────────────────────────

ZONES: list[dict] = [
    {
        "area_id": "zone_01",
        "name": "Metro General Hospital District",
        "households": 1200,
        "population": 5000,
        "priority_level": 5,
        "minimum_essential": 12000.0,
        "base_demand": 20000.0,
        "historical_consumption": 18500.0,
        "seasonal_factor": 1.10,
        "trend_factor": 1.03,
        "lat": 19.0760,
        "lng": 72.8777,
    },
    {
        "area_id": "zone_02",
        "name": "North Residential Block A",
        "households": 8500,
        "population": 35000,
        "priority_level": 3,
        "minimum_essential": 28000.0,
        "base_demand": 42000.0,
        "historical_consumption": 40200.0,
        "seasonal_factor": 1.15,
        "trend_factor": 1.05,
        "lat": 19.1136,
        "lng": 72.8697,
    },
    {
        "area_id": "zone_03",
        "name": "South Residential Block B",
        "households": 7200,
        "population": 30000,
        "priority_level": 3,
        "minimum_essential": 24000.0,
        "base_demand": 38000.0,
        "historical_consumption": 36800.0,
        "seasonal_factor": 1.12,
        "trend_factor": 1.04,
        "lat": 19.0178,
        "lng": 72.8478,
    },
    {
        "area_id": "zone_04",
        "name": "Industrial Sector 4",
        "households": 200,
        "population": 8000,
        "priority_level": 2,
        "minimum_essential": 8000.0,
        "base_demand": 30000.0,
        "historical_consumption": 28000.0,
        "seasonal_factor": 1.05,
        "trend_factor": 1.08,
        "lat": 19.0625,
        "lng": 72.9050,
    },
    {
        "area_id": "zone_05",
        "name": "Slum Rehabilitation Colony",
        "households": 15000,
        "population": 65000,
        "priority_level": 4,
        "minimum_essential": 32000.0,
        "base_demand": 35000.0,
        "historical_consumption": 22000.0,
        "seasonal_factor": 1.20,
        "trend_factor": 1.06,
        "lat": 19.0400,
        "lng": 72.8800,
    },
    {
        "area_id": "zone_06",
        "name": "Central Business District",
        "households": 3000,
        "population": 12000,
        "priority_level": 2,
        "minimum_essential": 10000.0,
        "base_demand": 25000.0,
        "historical_consumption": 24000.0,
        "seasonal_factor": 1.08,
        "trend_factor": 1.02,
        "lat": 19.0590,
        "lng": 72.8820,
    },
    {
        "area_id": "zone_07",
        "name": "East Suburb Gated Community",
        "households": 2000,
        "population": 9000,
        "priority_level": 1,
        "minimum_essential": 6000.0,
        "base_demand": 18000.0,
        "historical_consumption": 17500.0,
        "seasonal_factor": 1.18,
        "trend_factor": 1.03,
        "lat": 19.0850,
        "lng": 72.9130,
    },
    {
        "area_id": "zone_08",
        "name": "Government School & Civic Zone",
        "households": 4500,
        "population": 20000,
        "priority_level": 4,
        "minimum_essential": 18000.0,
        "base_demand": 28000.0,
        "historical_consumption": 26000.0,
        "seasonal_factor": 1.10,
        "trend_factor": 1.04,
        "lat": 19.0300,
        "lng": 72.8650,
    },
    {
        "area_id": "zone_09",
        "name": "West Agricultural Belt",
        "households": 1800,
        "population": 10000,
        "priority_level": 2,
        "minimum_essential": 15000.0,
        "base_demand": 32000.0,
        "historical_consumption": 30000.0,
        "seasonal_factor": 1.25,
        "trend_factor": 1.07,
        "lat": 19.0950,
        "lng": 72.8200,
    },
    {
        "area_id": "zone_10",
        "name": "Emergency Fire Station & Utilities Hub",
        "households": 500,
        "population": 6000,
        "priority_level": 5,
        "minimum_essential": 10000.0,
        "base_demand": 15000.0,
        "historical_consumption": 14200.0,
        "seasonal_factor": 1.05,
        "trend_factor": 1.02,
        "lat": 19.0500,
        "lng": 72.8900,
    },
]


def generate_zones() -> list[Area]:
    """Parse and validate all zone definitions into Area models."""
    return [Area(**z) for z in ZONES]


def save_to_json(zones: list[Area], path: Path | None = None) -> Path:
    """Serialize zone list to JSON file at data/mock_zones.json."""
    out_path = path or PROJECT_ROOT / "data" / "mock_zones.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    data = [z.model_dump() for z in zones]
    out_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✅  Saved {len(data)} zones → {out_path}")
    return out_path


def sync_to_firestore(zones: list[Area]) -> None:
    """
    Optional: push zones to Firebase Firestore.
    Requires GOOGLE_APPLICATION_CREDENTIALS env var pointing at a service-account JSON.
    """
    creds_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not creds_path:
        print("ℹ️  GOOGLE_APPLICATION_CREDENTIALS not set — skipping Firestore sync.")
        return

    try:
        import firebase_admin  # type: ignore
        from firebase_admin import credentials, firestore  # type: ignore

        if not firebase_admin._apps:
            cred = credentials.Certificate(creds_path)
            firebase_admin.initialize_app(cred)

        db = firestore.client()
        batch = db.batch()

        for zone in zones:
            ref = db.collection("zones").document(zone.area_id)
            batch.set(ref, zone.model_dump())

        batch.commit()
        print(f"🔥  Synced {len(zones)} zones to Firestore.")

    except ImportError:
        print("⚠️  firebase-admin not installed — run: pip install firebase-admin")
    except Exception as exc:
        print(f"❌  Firestore sync failed: {exc}")


# ── CLI Entry ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    zones = generate_zones()
    save_to_json(zones)

    if "--firestore" in sys.argv:
        sync_to_firestore(zones)

    # Print summary
    total_pop = sum(z.population for z in zones)
    total_essential = sum(z.minimum_essential for z in zones)
    total_demand = sum(z.base_demand for z in zones)

    print(f"\n📊  Summary:")
    print(f"   Zones:            {len(zones)}")
    print(f"   Total Population: {total_pop:,}")
    print(f"   Total Essential:  {total_essential:,.0f} L/day")
    print(f"   Total Base Demand:{total_demand:,.0f} L/day")
