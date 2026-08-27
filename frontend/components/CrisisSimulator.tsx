/* ──────────────────────────────────────────────────────────────
   CrisisSimulator.tsx
   "What-If Crisis Simulator" panel styled like a municipal emergency dispatch board.
   Allows judges and operators to trigger real-time edge cases with one click.
   ─────────────────────────────────────────────────────────────── */
"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  Zap,
  Droplets,
  HelpCircle,
  Scale,
  RotateCcw,
  Radio,
  Sliders,
  ShieldCheck,
  Flame,
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { Area, WaterSupply } from "@/app/types";

export interface CrisisScenarioPayload {
  name: string;
  description: string;
  supply: WaterSupply;
  areas: Area[];
  badge: string;
  severity: "CRITICAL" | "HIGH" | "WARNING" | "INFO" | "NORMAL";
}

interface CrisisSimulatorProps {
  onTriggerScenario: (scenario: CrisisScenarioPayload) => void;
  onResetBaseline: () => void;
  activeScenarioName: string;
  isEmergencyMode: boolean;
  baseAreas: Area[];
  baseSupply: WaterSupply;
  loading?: boolean;
}

export default function CrisisSimulator({
  onTriggerScenario,
  onResetBaseline,
  activeScenarioName,
  isEmergencyMode,
  baseAreas,
  baseSupply,
  loading = false,
}: CrisisSimulatorProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);

  // Helper to deep copy areas
  const getClonedAreas = (): Area[] => {
    return (baseAreas.length > 0 ? baseAreas : []).map((a) => ({ ...a }));
  };

  /* ── Presets Definition ─────────────────────────────────────── */
  const presets: {
    id: string;
    icon: React.ReactNode;
    title: string;
    badge: string;
    severity: "CRITICAL" | "HIGH" | "WARNING" | "INFO";
    shortDesc: string;
    technicalDetails: string;
    generate: () => CrisisScenarioPayload;
  }[] = [
    {
      id: "severe-drought",
      icon: <Flame className="w-4 h-4 text-red-400" />,
      title: "Severe Drought",
      badge: "Supply < Essential",
      severity: "CRITICAL",
      shortDesc: "Sets supply to 120k L vs. 158k L essential baseline",
      technicalDetails:
        "Forces Emergency Priority Mode where supply is lower than aggregate essential survival floor. Priority P5/P4 zones are protected while lower tiers receive emergency proportional cuts.",
      generate: () => {
        const cloned = getClonedAreas();
        return {
          name: "🚨 Severe Drought (Supply < Essential Baseline)",
          description:
            "Emergency Shortage Mode active: 120,000 L supply vs 158,000 L essential needs.",
          badge: "EMERGENCY SHORTAGE",
          severity: "CRITICAL",
          supply: {
            ...baseSupply,
            daily_available_supply: 120_000,
            current_tank_level: 120_000,
            distribution_schedule:
              "EMERGENCY RATIONING: 06:00 - 08:00 (Priority Ward Essential Shift)",
          },
          areas: cloned,
        };
      },
    },
    {
      id: "festival-influx",
      icon: <Zap className="w-4 h-4 text-amber-400" />,
      title: "Sivanmalai Festival Influx",
      badge: "+40% Surge",
      severity: "HIGH",
      shortDesc: "Simulates sudden +40% influx in Zone KGM-03",
      technicalDetails:
        "Zone kg_03 (Chennimalai / Sivanmalai Road) demand spikes +40% due to pilgrimage influx. Constrained QP solver redistributes municipal surplus without violating essential floors in other 9 zones.",
      generate: () => {
        const cloned = getClonedAreas().map((a) => {
          if (a.area_id === "kg_03" || a.name.includes("Chennimalai")) {
            return {
              ...a,
              average_consumption: Math.round(a.average_consumption * 1.4),
              seasonal_demand: +(a.seasonal_demand * 1.35).toFixed(2),
              population: Math.round(a.population * 1.6),
            };
          }
          return a;
        });
        return {
          name: "⚡ Sivanmalai Festival Influx (+40% Surge)",
          description:
            "Zone kg_03 pilgrim influx: demand surged to ~42k L. Optimizer dynamically redistributes municipal surplus.",
          badge: "FESTIVAL SURGE",
          severity: "HIGH",
          supply: {
            ...baseSupply,
            daily_available_supply: 240_000,
            distribution_schedule:
              "Pilgrimage Shift Active: Continuous 05:00 - 11:00 & 16:00 - 21:00",
          },
          areas: cloned,
        };
      },
    },
    {
      id: "tank-rupture",
      icon: <AlertOctagon className="w-4 h-4 text-orange-400" />,
      title: "Main Tank Level Drop",
      badge: "380k → 90k L",
      severity: "CRITICAL",
      shortDesc: "Simulates main trunk feeder pipe rupture / tank depletion",
      technicalDetails:
        "Tank water volume precipitously drops from 380,000 L to 90,000 L. Triggers automatic municipal alerts and throttles all residential corridors to strict survival baselines.",
      generate: () => {
        const cloned = getClonedAreas();
        return {
          name: "📉 Main Tank Depletion / Pipe Rupture (90k L)",
          description:
            "Pipe burst alert: reservoir level dropped to 90,000 L. Immediate municipal emergency protocols triggered.",
          badge: "TANK DEPLETION",
          severity: "CRITICAL",
          supply: {
            ...baseSupply,
            tank_capacity: 500_000,
            current_tank_level: 90_000,
            daily_available_supply: 90_000,
            distribution_schedule:
              "CRITICAL RATIONING: 06:00 - 07:30 (Survival Only)",
          },
          areas: cloned,
        };
      },
    },
    {
      id: "missing-data",
      icon: <HelpCircle className="w-4 h-4 text-cyan-400" />,
      title: "Missing Data Test",
      badge: "Keeranur Imputation",
      severity: "INFO",
      shortDesc: "Tests telemetry loss & municipal per-capita imputation",
      technicalDetails:
        "Simulates telemetry meter failure in rural zones (kg_09 Alambadi/Keeranur & kg_05). System flags ℹ️ INFO alerts and performs fallback per-capita mean imputation seamlessly.",
      generate: () => {
        const cloned = getClonedAreas().map((a) => {
          if (a.area_id === "kg_09" || a.area_id === "kg_05") {
            return {
              ...a,
              previous_consumption: null,
            };
          }
          return a;
        });
        return {
          name: "🚫 Missing Telemetry & Imputation Test",
          description:
            "Rural telemetry failure: missing consumption history imputed via municipal population baseline.",
          badge: "IMPUTED DATA",
          severity: "INFO",
          supply: { ...baseSupply, daily_available_supply: 220_000 },
          areas: cloned,
        };
      },
    },
    {
      id: "overallocation-penalty",
      icon: <Scale className="w-4 h-4 text-purple-400" />,
      title: "Over-Allocation Penalty",
      badge: "Padiyur Wastage",
      severity: "WARNING",
      shortDesc: "Tests algorithmic throttling on zones with past overconsumption",
      technicalDetails:
        "Zone kg_07 (SIPCOT / Padiyur Oil Mills, P2) registered severe past over-consumption. The optimizer constrains supply to essential floor and penalizes excessive claims.",
      generate: () => {
        const cloned = getClonedAreas().map((a) => {
          if (a.area_id === "kg_07" || a.name.includes("SIPCOT")) {
            return {
              ...a,
              previous_consumption: 48_000.0, // excessive past claim
              average_consumption: 28_000.0,
            };
          }
          if (a.area_id === "kg_04") {
            return {
              ...a,
              previous_consumption: 36_000.0,
            };
          }
          return a;
        });
        return {
          name: "⚖️ Over-Allocation Wastage Penalty",
          description:
            "Low-priority industrial zone historical over-consumption detected. Algorithm enforces efficiency caps.",
          badge: "WASTAGE PENALTY",
          severity: "WARNING",
          supply: { ...baseSupply, daily_available_supply: 180_000 },
          areas: cloned,
        };
      },
    },
  ];

  const handleRunPreset = (preset: (typeof presets)[0]) => {
    setSelectedPresetId(preset.id);
    const payload = preset.generate();
    onTriggerScenario(payload);
  };

  const handleReset = () => {
    setSelectedPresetId(null);
    onResetBaseline();
  };

  return (
    <div className="glass-card overflow-hidden border border-slate-700/60 bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 shadow-2xl relative">
      {/* Decorative LED scanline on top */}
      <div
        className={`h-1 w-full transition-all duration-500 ${
          isEmergencyMode
            ? "bg-gradient-to-r from-red-500 via-orange-500 to-red-500 animate-pulse shadow-[0_0_12px_rgba(239,68,68,0.6)]"
            : "bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500"
        }`}
      />

      {/* ── Console Header ───────────────────────────────────── */}
      <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-950/50">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-red-500/20 via-amber-500/15 to-cyan-500/20 border border-slate-700/60 flex items-center justify-center">
            <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold tracking-tight text-slate-100 uppercase font-mono flex items-center gap-2">
                <span>⚡ WHAT-IF CRISIS SIMULATOR</span>
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Judges Edge Case Control
                </span>
              </h2>
            </div>
            <p className="text-[11px] text-slate-400">
              One-click live simulation of critical stress tests, seasonal surges, telemetry faults &amp; penalties
            </p>
          </div>
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center gap-2">
          {/* Active Scenario Indicator */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs font-mono">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Active:</span>
            <span className="font-bold text-slate-200 truncate max-w-[200px]">
              {activeScenarioName}
            </span>
          </div>

          {/* Reset Baseline Button */}
          <button
            id="reset-baseline-btn"
            onClick={handleReset}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-cyan-500/50 text-cyan-400 text-xs font-bold transition-all shadow-sm cursor-pointer hover:shadow-[0_0_10px_rgba(34,211,238,0.2)] disabled:opacity-50"
            title="Reset system to standard 10-Zone Kangeyam baseline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Baseline</span>
          </button>

          {/* Collapse/Expand toggle */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            title="Toggle Panel"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* ── Preset Grid ──────────────────────────────────────── */}
      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {presets.map((preset) => {
              const isSelected =
                selectedPresetId === preset.id ||
                activeScenarioName.includes(preset.title);

              const cardBorder =
                preset.severity === "CRITICAL"
                  ? isSelected
                    ? "border-red-500 bg-red-950/30 shadow-[0_0_15px_rgba(239,68,68,0.25)]"
                    : "border-red-500/30 hover:border-red-500/60 bg-red-950/10 hover:bg-red-950/20"
                  : preset.severity === "HIGH"
                  ? isSelected
                    ? "border-amber-500 bg-amber-950/30 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                    : "border-amber-500/30 hover:border-amber-500/60 bg-amber-950/10 hover:bg-amber-950/20"
                  : preset.severity === "WARNING"
                  ? isSelected
                    ? "border-purple-500 bg-purple-950/30 shadow-[0_0_15px_rgba(168,85,247,0.25)]"
                    : "border-purple-500/30 hover:border-purple-500/60 bg-purple-950/10 hover:bg-purple-950/20"
                  : isSelected
                  ? "border-cyan-500 bg-cyan-950/30 shadow-[0_0_15px_rgba(34,211,238,0.25)]"
                  : "border-cyan-500/30 hover:border-cyan-500/60 bg-cyan-950/10 hover:bg-cyan-950/20";

              return (
                <button
                  key={preset.id}
                  id={`crisis-preset-${preset.id}`}
                  onClick={() => handleRunPreset(preset)}
                  disabled={loading}
                  className={`text-left p-3.5 rounded-xl border transition-all duration-200 flex flex-col justify-between gap-2.5 cursor-pointer disabled:opacity-50 relative group ${cardBorder}`}
                >
                  <div className="space-y-1.5 w-full">
                    {/* Top Row: Icon + Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-800 shrink-0">
                        {preset.icon}
                      </div>
                      <span
                        className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded-full border ${
                          preset.severity === "CRITICAL"
                            ? "bg-red-500/20 text-red-400 border-red-500/30"
                            : preset.severity === "HIGH"
                            ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                            : preset.severity === "WARNING"
                            ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                            : "bg-cyan-500/20 text-cyan-400 border-cyan-500/30"
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </div>

                    {/* Title */}
                    <div className="font-bold text-xs text-slate-100 group-hover:text-cyan-300 transition-colors">
                      {preset.title}
                    </div>

                    {/* Short Description */}
                    <p className="text-[11px] text-slate-400 leading-tight">
                      {preset.shortDesc}
                    </p>
                  </div>

                  {/* Trigger Button Footer */}
                  <div className="w-full pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-500 group-hover:text-slate-300">
                      {isSelected ? "● RUNNING" : "▶ Simulate"}
                    </span>
                    {isSelected && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Explanatory Banner for Active Simulation */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-200">
                Algorithm Guarantee:
              </span>
              <span className="text-slate-400">
                Each simulation instantly triggers constrained quadratic optimization (or emergency proportional rationing), re-evaluating Jain&apos;s fairness and updating map telemetry in &lt;100ms.
              </span>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 px-2.5 py-1 rounded-md border border-cyan-800/40">
              ⚡ Live SciPy Solver Active
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
