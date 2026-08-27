"use client";

import React, { useCallback } from "react";
import { Droplets, Zap, CloudRain, AlertTriangle } from "lucide-react";

interface SupplyControlProps {
  supply: number;
  onSupplyChange: (value: number) => void;
}

const PRESETS = [
  {
    label: "Full Supply",
    value: 200_000,
    sub: "200k L",
    icon: <Droplets className="w-4 h-4" />,
    color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/30",
  },
  {
    label: "Drought",
    value: 120_000,
    sub: "120k L",
    icon: <CloudRain className="w-4 h-4" />,
    color: "bg-amber-500/20 text-amber-400 border-amber-500/30 hover:bg-amber-500/30",
  },
  {
    label: "Critical Emergency",
    value: 50_000,
    sub: "50k L",
    icon: <AlertTriangle className="w-4 h-4" />,
    color: "bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/30",
  },
];

export default function SupplyControl({
  supply,
  onSupplyChange,
}: SupplyControlProps) {
  const handleSlider = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onSupplyChange(Number(e.target.value));
    },
    [onSupplyChange]
  );

  // Compute gradient position for the slider track fill
  const pct = ((supply - 10_000) / (300_000 - 10_000)) * 100;

  return (
    <div className="glass-card p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-xl bg-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
          <Zap className="w-5 h-5 text-cyan-300" />
        </div>
        <div>
          <h2 className="text-sm font-extrabold text-white tracking-wide uppercase">
            Supply Control
          </h2>
          <p className="text-xs text-slate-300 font-medium">
            Adjust daily available water supply
          </p>
        </div>
      </div>

      {/* Current Value */}
      <div className="text-center mb-4">
        <span className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-400 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(34,211,238,0.25)]">
          {supply.toLocaleString("en-US")}
        </span>
        <span className="text-lg text-slate-200 ml-2 font-bold">Liters</span>
      </div>

      {/* Slider */}
      <div className="relative mb-5 px-1">
        <input
          id="supply-slider"
          type="range"
          min={10_000}
          max={300_000}
          step={1_000}
          value={supply}
          onChange={handleSlider}
          className="w-full"
          style={{
            background: `linear-gradient(to right, #22d3ee ${pct}%, #2d416b ${pct}%)`,
          }}
        />
        <div className="flex justify-between mt-2 text-xs text-slate-300 font-mono font-medium">
          <span>10,000 L</span>
          <span className="text-slate-400">150,000 L</span>
          <span>300,000 L</span>
        </div>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-3 gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            id={`preset-${preset.value}`}
            onClick={() => onSupplyChange(preset.value)}
            className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer ${preset.color} ${
              supply === preset.value
                ? "ring-2 ring-offset-2 ring-offset-slate-950 ring-current scale-[1.03] shadow-lg"
                : ""
            }`}
          >
            {preset.icon}
            <span className="text-[11px] font-bold">{preset.label}</span>
            <span className="text-[10px] font-semibold opacity-90">{preset.sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
