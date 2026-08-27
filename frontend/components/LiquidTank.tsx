"use client";

import React from "react";
import { Droplets } from "lucide-react";
import { motion } from "framer-motion";

interface LiquidTankProps {
  capacity?: number;
  currentLevel?: number;
  label?: string;
}

export default function LiquidTank({
  capacity = 500_000,
  currentLevel = 220_000,
  label = "MUNICIPAL RESERVOIR",
}: LiquidTankProps) {
  const safeCapacity = capacity > 0 ? capacity : 500_000;
  const pct = Math.max(0, Math.min(100, (currentLevel / safeCapacity) * 100));
  const isLow = pct < 35;

  // Cylinder dimensions in SVG coordinates
  const tankWidth = 140;
  const tankHeight = 180;
  const cx = 110;
  const topY = 30;
  const bottomY = topY + tankHeight;
  const rx = tankWidth / 2; // 70
  const ry = 14; // ellipse vertical radius

  // Water level Y coordinate
  const waterY = bottomY - (tankHeight * pct) / 100;

  return (
    <div className="glass-card p-5 flex flex-col justify-between h-full min-h-[340px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Droplets className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black tracking-wider text-white uppercase">
              {label}
            </h3>
            <span className="text-[10px] font-mono text-slate-400">
              Cap: {(safeCapacity / 1000).toFixed(0)}k L
            </span>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
            isLow
              ? "bg-rose-500/20 text-rose-400 border-rose-500/30 animate-pulse"
              : "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
          }`}
        >
          {isLow ? "CRITICAL" : "OPTIMAL"}
        </span>
      </div>

      {/* 3D Glass Cylinder SVG Visualizer */}
      <div className="relative my-auto flex justify-center items-center py-2">
        <svg
          viewBox="0 0 220 240"
          className="w-full max-w-[210px] h-[190px] overflow-visible select-none"
        >
          <defs>
            {/* Water Linear Gradient */}
            <linearGradient id="waterBodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isLow ? "#e11d48" : "#0284c7"} stopOpacity="0.85" />
              <stop offset="35%" stopColor={isLow ? "#f43f5e" : "#38bdf8"} stopOpacity="0.9" />
              <stop offset="70%" stopColor={isLow ? "#fb7185" : "#0ea5e9"} stopOpacity="0.85" />
              <stop offset="100%" stopColor={isLow ? "#be123c" : "#0369a1"} stopOpacity="0.8" />
            </linearGradient>

            {/* Top Surface Water Ellipse Gradient */}
            <linearGradient id="waterSurfaceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isLow ? "#fda4af" : "#7dd3fc"} stopOpacity="0.95" />
              <stop offset="100%" stopColor={isLow ? "#f43f5e" : "#0284c7"} stopOpacity="0.8" />
            </linearGradient>

            {/* Glass Cylinder Sheen Gradient */}
            <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
              <stop offset="25%" stopColor="#ffffff" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#000000" stopOpacity="0.2" />
              <stop offset="85%" stopColor="#38bdf8" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* ── Tick Marks & Labels on the Left ───────────────────────── */}
          {[
            { frac: 1.0, label: "500k" },
            { frac: 0.75, label: "375k" },
            { frac: 0.5, label: "250k" },
            { frac: 0.25, label: "125k" },
          ].map(({ frac, label: tickLabel }) => {
            const y = bottomY - tankHeight * frac;
            return (
              <g key={tickLabel} className="font-mono text-[9px] fill-slate-400 font-bold">
                <line
                  x1={cx - rx - 14}
                  y1={y}
                  x2={cx - rx - 4}
                  y2={y}
                  stroke="#334155"
                  strokeWidth="1.5"
                />
                <text x={cx - rx - 18} y={y + 3} textAnchor="end">
                  {tickLabel}
                </text>
              </g>
            );
          })}

          {/* ── Tank Base Oval (Back) ─────────────────────────────────── */}
          <ellipse
            cx={cx}
            cy={bottomY}
            rx={rx}
            ry={ry}
            fill="#0b1320"
            stroke="#1e293b"
            strokeWidth="1.5"
          />

          {/* ── Glass Body Background ─────────────────────────────────── */}
          <rect
            x={cx - rx}
            y={topY}
            width={tankWidth}
            height={tankHeight}
            fill="#0a1220"
            fillOpacity="0.7"
          />

          {/* ── Liquid Body ───────────────────────────────────────────── */}
          {pct > 0 && (
            <g>
              {/* Bottom rounded cap */}
              <path
                d={`M ${cx - rx} ${bottomY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bottomY} L ${cx + rx} ${waterY} L ${cx - rx} ${waterY} Z`}
                fill="url(#waterBodyGrad)"
              />

              {/* Water surface top ellipse */}
              <ellipse
                cx={cx}
                cy={waterY}
                rx={rx}
                ry={ry}
                fill="url(#waterSurfaceGrad)"
                stroke={isLow ? "#fecdd3" : "#bae6fd"}
                strokeWidth="1"
              />
            </g>
          )}

          {/* ── Outer Glass Cylinder Highlights ───────────────────────── */}
          <rect
            x={cx - rx}
            y={topY}
            width={tankWidth}
            height={tankHeight}
            fill="url(#glassSheen)"
            stroke="#334155"
            strokeWidth="1.5"
            pointerEvents="none"
          />

          {/* ── Top Rim Ellipse ───────────────────────────────────────── */}
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="#64748b"
            strokeWidth="2"
          />

          {/* ── Bottom Rim Ellipse ────────────────────────────────────── */}
          <path
            d={`M ${cx - rx} ${bottomY} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bottomY}`}
            fill="none"
            stroke="#475569"
            strokeWidth="2"
          />

          {/* ── Level Indicator Arrow & Line on the Right ─────────────── */}
          <g transform={`translate(${cx + rx + 6}, ${waterY})`}>
            <motion.path
              d="M 0 0 L 6 -4 L 6 4 Z"
              fill="#22d3ee"
              animate={{ x: [0, 3, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            />
          </g>
        </svg>
      </div>

      {/* Footer Stats */}
      <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs font-mono">
        <div>
          <span className="text-[10px] text-slate-400 block uppercase font-bold">
            SUPPLY
          </span>
          <span className="text-white font-black text-sm">
            {Math.round(currentLevel).toLocaleString("en-US")} L
          </span>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-slate-400 block uppercase font-bold">
            FILL
          </span>
          <span className="text-cyan-400 font-black text-sm">
            {pct.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
