/* ──────────────────────────────────────────────────────────────
   API Types — mirrors the backend Pydantic models
   Supports official problem statement schema + custom input
   ────────────────────────────────────────────────────────────── */

export interface Area {
  area_id: string;
  name: string;
  number_of_households: number;
  population: number;
  priority_level: number;
  minimum_required_quantity: number;
  previous_consumption: number | null;
  average_consumption: number;
  seasonal_demand: number;
  lat: number;
  lng: number;
  // Optional backward compatibility
  households?: number;
  minimum_essential?: number;
  base_demand?: number;
  historical_consumption?: number;
  seasonal_factor?: number;
  trend_factor?: number;
}

export interface WaterSupply {
  tank_capacity: number;
  current_tank_level: number;
  daily_available_supply: number;
  distribution_schedule?: string;
}

export interface AllocationResult {
  area_id: string;
  name: string;
  expected_demand: number;
  minimum_essential: number;
  allocated_amount: number;
  fulfillment_ratio: number;
  shortage: number;
  is_emergency_cut: boolean;
  priority_level: number;
  lat: number;
  lng: number;
}

export interface StructuredAlert {
  id: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  message: string;
  zone_name: string | null;
  timestamp: string;
  recommended_action: string;
}

export interface SystemMetrics {
  total_supply: number;
  total_demand: number;
  total_essential: number;
  total_allocated: number;
  total_shortage: number;
  jains_fairness_index: number;
  mode: "NORMAL" | "EMERGENCY_SHORTAGE";
  alerts: string[];
  structured_alerts?: StructuredAlert[];
}

export interface HistoryRecord {
  run_id: string;
  timestamp: string;
  scenario_name: string;
  total_supply: number;
  total_demand: number;
  total_allocated: number;
  total_essential: number;
  jains_fairness_index: number;
  mode: "NORMAL" | "EMERGENCY_SHORTAGE" | string;
  alerts_count: number;
  structured_alerts: StructuredAlert[];
  allocations_snapshot: AllocationResult[];
}

export interface AllocatePayload {
  daily_available_supply?: number;
  water_supply?: WaterSupply;
  areas?: Area[];
  custom_overrides?: Record<string, unknown> | null;
  scenario_name?: string;
}

export interface AllocateResponse {
  metrics: SystemMetrics;
  allocations: AllocationResult[];
}

export interface PresetResponse {
  water_supply: WaterSupply;
  areas: Area[];
}

export interface ExplainResponse {
  area_id: string;
  explanation: string;
  source: "gemini" | "fallback";
}
