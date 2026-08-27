"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Droplets,
  Flame,
  MapPin,
  PenLine,
  Radio,
  Sparkles,
} from "lucide-react";

// Child components
import LiquidTank from "@/components/LiquidTank";
import SupplyControl from "@/components/SupplyControl";
import MetricsOverview from "@/components/MetricsOverview";
import ZoneGrid from "@/components/ZoneGrid";
import AlertsAndHistory from "@/components/AlertsAndHistory";
import ExplainModal from "@/components/ExplainModal";
import ImmersiveScrollWater from "@/components/ImmersiveScrollWater";

// Dynamic imports for SSR safety (Leaflet and modal components)
const LiveZoneMap = dynamic(() => import("@/components/LiveZoneMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] w-full items-center justify-center rounded-xl bg-slate-900/60 font-mono text-sm text-slate-400">
      Loading OpenStreetMap Live Telemetry…
    </div>
  ),
});

const CustomInputModal = dynamic(
  () => import("@/components/CustomInputModal"),
  { ssr: false }
);

const CrisisSimulator = dynamic(
  () => import("@/components/CrisisSimulator"),
  { ssr: false }
);

import { api } from "@/app/api-client";
import type {
  AllocationResult,
  AllocateResponse,
  Area,
  WaterSupply,
} from "@/app/types";
import type { CrisisScenarioPayload } from "@/components/CrisisSimulator";

const KANGEYAM_CENTER: [number, number] = [11.002, 77.567];
const KANGEYAM_ZOOM = 13;

const DEFAULT_SUPPLY: WaterSupply = {
  tank_capacity: 500_000,
  current_tank_level: 350_000,
  daily_available_supply: 220_000,
  distribution_schedule: "Daily 05:30 - 09:30 & 16:30 - 18:30 (Morning/Evening Shifts)",
};

export default function Page() {
  // ── State ─────────────────────────────────────────────────────────────────
  const [areas, setAreas] = useState<Area[]>([]);
  const [waterSupply, setWaterSupply] = useState<WaterSupply>(DEFAULT_SUPPLY);
  const [allocation, setAllocation] = useState<AllocateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPreset, setLoadingPreset] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Map view state
  const [mapCenter, setMapCenter] = useState<[number, number]>(KANGEYAM_CENTER);
  const [mapZoom, setMapZoom] = useState(KANGEYAM_ZOOM);

  // Modals & Drawers
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [crisisModalOpen, setCrisisModalOpen] = useState(false);
  const [activeScenarioName, setActiveScenarioName] = useState("Kangeyam Standard Run");
  const [selectedZoneForExplain, setSelectedZoneForExplain] = useState<AllocationResult | null>(null);
  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationSource, setExplanationSource] = useState<"gemini" | "fallback" | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Core Runner ───────────────────────────────────────────────────────────
  const runAllocation = useCallback(
    async (supply: WaterSupply, zoneList: Area[], scenarioName?: string) => {
      setLoading(true);
      try {
        const res = await api.allocate({
          water_supply: supply,
          areas: zoneList,
          scenario_name: scenarioName || activeScenarioName,
        });
        setAllocation(res);
        setError(null);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to run allocation";
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [activeScenarioName]
  );

  // ── Boot Initializer ──────────────────────────────────────────────────────
  useEffect(() => {
    const boot = async () => {
      try {
        const preset = await api.getKangeyamPreset();
        setAreas(preset.areas);
        setWaterSupply(preset.water_supply);
        setMapCenter(KANGEYAM_CENTER);
        setMapZoom(KANGEYAM_ZOOM);
        await runAllocation(preset.water_supply, preset.areas, "Kangeyam 10-Zone");
      } catch {
        setError("Backend API is connecting or starting up on port 8001...");
        setLoading(false);
      }
    };
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Handlers ──────────────────────────────────────────────────────────────

  // 1. Supply Slider & Presets Change
  const handleSupplyChange = useCallback(
    (newSupplyLiters: number) => {
      const updatedSupply: WaterSupply = {
        ...waterSupply,
        daily_available_supply: newSupplyLiters,
        current_tank_level: Math.min(newSupplyLiters, waterSupply.tank_capacity),
      };
      setWaterSupply(updatedSupply);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        runAllocation(updatedSupply, areas, "Supply Control Adjustment");
      }, 250);
    },
    [waterSupply, areas, runAllocation]
  );

  // 2. Load Kangeyam Preset Button (1-Click)
  const handleLoadKangeyam = useCallback(async () => {
    if (loadingPreset) return;
    setLoadingPreset(true);
    setError(null);
    try {
      const preset = await api.getKangeyamPreset();
      setAreas(preset.areas);
      setWaterSupply(preset.water_supply);
      setMapCenter(KANGEYAM_CENTER);
      setMapZoom(KANGEYAM_ZOOM);
      setActiveScenarioName("Kangeyam 10-Zone");
      await runAllocation(preset.water_supply, preset.areas, "Kangeyam 10-Zone");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load Kangeyam preset";
      setError(msg);
    } finally {
      setLoadingPreset(false);
    }
  }, [loadingPreset, runAllocation]);

  // 3. Custom Input Save & Run
  const handleSaveAndRunCustom = useCallback(
    async (payload: { water_supply: WaterSupply; areas: Area[] }) => {
      setAreas(payload.areas);
      setWaterSupply(payload.water_supply);
      setActiveScenarioName(`Custom Scenario (${payload.areas.length} Zones)`);

      // Re-center map to centroid of custom zones
      if (payload.areas.length > 0) {
        const avgLat = payload.areas.reduce((s, a) => s + a.lat, 0) / payload.areas.length;
        const avgLng = payload.areas.reduce((s, a) => s + a.lng, 0) / payload.areas.length;
        setMapCenter([avgLat, avgLng]);
        setMapZoom(13);
      }

      await runAllocation(
        payload.water_supply,
        payload.areas,
        `Custom Scenario (${payload.areas.length} Zones)`
      );
    },
    [runAllocation]
  );

  // 4. Crisis Simulator Trigger
  const handleTriggerCrisisScenario = useCallback(
    async (scenario: CrisisScenarioPayload) => {
      setAreas(scenario.areas);
      setWaterSupply(scenario.supply);
      setActiveScenarioName(scenario.name);
      setCrisisModalOpen(false);

      await runAllocation(scenario.supply, scenario.areas, scenario.name);
    },
    [runAllocation]
  );

  // 5. Zone Explain Click
  const handleExplainZone = useCallback(
    async (zone: AllocationResult) => {
      setSelectedZoneForExplain(zone);
      setExplainModalOpen(true);
      setExplanation(null);
      setExplanationSource(null);
      setExplanationLoading(true);

      try {
        const res = await api.explain(zone.area_id, {
          name: zone.name,
          priority_level: zone.priority_level,
          minimum_essential: zone.minimum_essential,
          expected_demand: zone.expected_demand,
          allocated_amount: zone.allocated_amount,
          fulfillment_ratio: zone.fulfillment_ratio,
          shortage: zone.shortage,
          is_emergency_cut: zone.is_emergency_cut,
        });
        setExplanation(res.explanation);
        setExplanationSource(res.source);
      } catch {
        setExplanation(
          `${zone.name} received ${Math.round(zone.allocated_amount).toLocaleString()} L ` +
            `(${Math.round(zone.fulfillment_ratio * 100)}% of demand) ` +
            `prioritizing essential medical and drinking baselines during municipal rationing.`
        );
        setExplanationSource("fallback");
      } finally {
        setExplanationLoading(false);
      }
    },
    []
  );

  // ── Derived Variables ─────────────────────────────────────────────────────
  const metrics = allocation?.metrics ?? null;
  const allocations = allocation?.allocations ?? [];
  const isEmergency = metrics?.mode === "EMERGENCY_SHORTAGE";

  return (
    <ImmersiveScrollWater>
      <main className="min-h-screen p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto">
        {/* ── 1. Top Header ─────────────────────────────────────────────── */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          {/* Left: Brand / Title */}
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.25)]">
              <Droplets className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white font-display">
                  AquaFair
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Kangeyam 10-Zone
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Algorithmic Water Distribution &amp; Optimization System
              </p>
            </div>
          </div>

          {/* Right: Badges & Crisis Simulator Button */}
          <div className="flex items-center gap-3">
            {/* Mode Badge */}
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                isEmergency
                  ? "bg-rose-500/20 text-rose-400 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.3)] animate-pulse"
                  : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isEmergency ? "bg-rose-400 animate-ping" : "bg-emerald-400"
                }`}
              />
              <span>{isEmergency ? "EMERGENCY SHORTAGE" : "NORMAL"}</span>
            </div>

            {/* Live Telemetry Badge */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>LIVE</span>
            </div>

            {/* Simulate Crisis Button */}
            <button
              onClick={() => setCrisisModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 hover:text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.15)] transition-all cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>Simulate Crisis</span>
            </button>
          </div>
        </header>

        {/* ── 2. Scenario Control Action Bar ────────────────────────────── */}
        <div className="glass-card py-3 px-5 flex flex-wrap items-center justify-between gap-4 border border-slate-700/60 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              <strong className="text-white font-bold">Scenario Control:</strong>{" "}
              Switch between Kangeyam preset and custom multi-zone input
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Button 1: Load 10 Kangeyam Zones */}
            <button
              id="btn-load-kangeyam"
              onClick={handleLoadKangeyam}
              disabled={loadingPreset}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 hover:text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.1)] transition-all cursor-pointer disabled:opacity-50"
            >
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>{loadingPreset ? "Loading…" : "📍 Load 10 Kangeyam Zones"}</span>
            </button>

            {/* Button 2: Custom Input & Edit Data */}
            <button
              id="btn-custom-input"
              onClick={() => setCustomModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>✏️ Custom Input &amp; Edit Data</span>
            </button>
          </div>
        </div>

        {/* ── Error Banner ──────────────────────────────────────────────── */}
        {error && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between">
            <span>⚠️ {error}</span>
            <button
              onClick={() => setError(null)}
              className="text-slate-400 hover:text-white text-xs underline cursor-pointer ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ── 3. Control & Metric Cards Grid ────────────────────────────── */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {/* Card 1: Municipal Reservoir Tank (lg:col-span-3) */}
          <div className="lg:col-span-3">
            <LiquidTank
              capacity={waterSupply.tank_capacity}
              currentLevel={waterSupply.daily_available_supply}
              label="MUNICIPAL RESERVOIR"
            />
          </div>

          {/* Card 2: Supply Control (lg:col-span-4) */}
          <div className="lg:col-span-4">
            <SupplyControl
              supply={waterSupply.daily_available_supply}
              onSupplyChange={handleSupplyChange}
            />
          </div>

          {/* Card 3: 4 Metric Overview Cards (lg:col-span-5 in 2x2 grid) */}
          <div className="lg:col-span-5">
            <MetricsOverview metrics={metrics} loading={loading} />
          </div>
        </section>

        {/* ── 4. Live Zone Distribution Map ─────────────────────────────── */}
        <section className="glass-card p-5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <h2 className="text-xs font-black tracking-wider text-white uppercase">
                LIVE ZONE DISTRIBUTION MAP
              </h2>
            </div>
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              OPENSTREETMAP LIVE · KANGEYAM
            </span>
          </div>

          <div className="h-[460px] w-full rounded-xl overflow-hidden border border-slate-700/60 shadow-inner">
            <LiveZoneMap
              zones={allocations}
              onZoneClick={handleExplainZone}
              selectedAreaId={selectedZoneForExplain?.area_id}
              mapCenter={mapCenter}
              mapZoom={mapZoom}
            />
          </div>
        </section>

        {/* ── 5. Municipal Operations & Compliance Center (Req 6 & 7) ──── */}
        <section>
          <AlertsAndHistory
            systemMetrics={metrics}
            allocations={allocations}
          />
        </section>

        {/* ── 6. Zone Allocations Grid (10 Zones) ───────────────────────── */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <h2 className="text-sm font-black tracking-wider text-white uppercase font-display">
                ZONE ALLOCATIONS ({allocations.length} ZONES)
              </h2>
            </div>

            <div className="text-xs font-mono text-cyan-400/90 bg-cyan-950/40 border border-cyan-500/20 px-3 py-1 rounded-full">
              Schedule: {waterSupply.distribution_schedule || "Daily 05:30 - 09:30 & 16:30 - 18:30 (Morning/Evening Shifts)"}
            </div>
          </div>

          <ZoneGrid
            allocations={allocations}
            loading={loading}
            onExplain={handleExplainZone}
          />
        </section>

        {/* ── Modals & Drawers ──────────────────────────────────────────── */}

        {/* Custom Input Modal */}
        {customModalOpen && (
          <CustomInputModal
            isOpen={customModalOpen}
            onClose={() => setCustomModalOpen(false)}
            initialSupply={waterSupply}
            initialAreas={areas}
            onSaveAndRun={handleSaveAndRunCustom}
          />
        )}

        {/* Crisis Simulator Modal */}
        {crisisModalOpen && (
          <div className="modal-overlay" onClick={() => setCrisisModalOpen(false)}>
            <div
              className="modal-content max-w-4xl max-h-[85vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-400">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Emergency Crisis &amp; Edge-Case Simulator
                    </h2>
                    <p className="text-xs text-slate-400">
                      Test algorithmic stability against droughts, surges, pipe ruptures and telemetry loss
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setCrisisModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <CrisisSimulator
                onTriggerScenario={handleTriggerCrisisScenario}
                onResetBaseline={handleLoadKangeyam}
                activeScenarioName={activeScenarioName}
                isEmergencyMode={isEmergency}
                baseAreas={areas}
                baseSupply={waterSupply}
                loading={loading}
              />
            </div>
          </div>
        )}

        {/* AI Explain Modal */}
        <ExplainModal
          isOpen={explainModalOpen}
          onClose={() => setExplainModalOpen(false)}
          zone={selectedZoneForExplain}
          explanation={explanation}
          isLoading={explanationLoading}
          source={explanationSource}
        />
      </main>
    </ImmersiveScrollWater>
  );
}
