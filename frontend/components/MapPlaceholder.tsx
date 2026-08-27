"use client";

import React, { useMemo } from "react";
import { MapPin } from "lucide-react";
import type { AllocationResult } from "@/app/types";

interface MapPlaceholderProps {
  allocations: AllocationResult[];
}

/* Approximate bounding box for Mumbai-ish coordinates in the seed data */
const MAP_BOUNDS = {
  minLat: 19.01,
  maxLat: 19.12,
  minLng: 72.81,
  maxLng: 72.92,
};

const ZONE_COORDS: Record<string, { lat: number; lng: number }> = {
  zone_01: { lat: 19.076, lng: 72.8777 },
  zone_02: { lat: 19.1136, lng: 72.8697 },
  zone_03: { lat: 19.0178, lng: 72.8478 },
  zone_04: { lat: 19.0625, lng: 72.905 },
  zone_05: { lat: 19.04, lng: 72.88 },
  zone_06: { lat: 19.059, lng: 72.882 },
  zone_07: { lat: 19.085, lng: 72.913 },
  zone_08: { lat: 19.03, lng: 72.865 },
  zone_09: { lat: 19.095, lng: 72.82 },
  zone_10: { lat: 19.05, lng: 72.89 },
};

function dotColor(ratio: number): string {
  if (ratio >= 0.85) return "#10b981"; // emerald
  if (ratio >= 0.7) return "#f59e0b"; // amber
  return "#ef4444"; // red
}

function dotGlow(ratio: number): string {
  if (ratio >= 0.85) return "rgba(16,185,129,0.4)";
  if (ratio >= 0.7) return "rgba(245,158,11,0.4)";
  return "rgba(239,68,68,0.4)";
}

export default function MapPlaceholder({
  allocations,
}: MapPlaceholderProps) {
  const WIDTH = 600;
  const HEIGHT = 400;
  const PAD = 50;

  const dots = useMemo(() => {
    return allocations.map((a) => {
      const coords = ZONE_COORDS[a.area_id] ?? { lat: 19.06, lng: 72.87 };
      const x =
        PAD +
        ((coords.lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) *
          (WIDTH - 2 * PAD);
      const y =
        PAD +
        ((MAP_BOUNDS.maxLat - coords.lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) *
          (HEIGHT - 2 * PAD);
      return { ...a, x, y };
    });
  }, [allocations]);

  return (
    <div className="glass-card p-5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="w-4 h-4 text-cyan-400" />
        <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
          Zone Distribution Map
        </h2>
        <span className="ml-auto text-[10px] text-slate-500 italic">
          Placeholder · Google Maps API in Phase 3
        </span>
      </div>

      {/* SVG Map */}
      <div className="relative w-full" style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background grid */}
          <defs>
            <pattern
              id="grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="rgba(148,163,184,0.06)"
                strokeWidth="1"
              />
            </pattern>
            {/* Glow filter */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width={WIDTH} height={HEIGHT} fill="rgba(15,23,42,0.5)" rx="12" />
          <rect width={WIDTH} height={HEIGHT} fill="url(#grid)" rx="12" />

          {/* Connection lines */}
          {dots.length > 1 &&
            dots.map((d, i) =>
              dots.slice(i + 1).map((d2, j) => {
                const dist = Math.hypot(d.x - d2.x, d.y - d2.y);
                if (dist > 200) return null;
                return (
                  <line
                    key={`${i}-${j}`}
                    x1={d.x}
                    y1={d.y}
                    x2={d2.x}
                    y2={d2.y}
                    stroke="rgba(148,163,184,0.08)"
                    strokeWidth="1"
                  />
                );
              })
            )}

          {/* Zone dots */}
          {dots.map((d) => (
            <g key={d.area_id} className="zone-dot">
              {/* Glow ring */}
              <circle
                cx={d.x}
                cy={d.y}
                r={16}
                fill={dotGlow(d.fulfillment_ratio)}
                opacity={0.3}
              />
              {/* Main dot */}
              <circle
                cx={d.x}
                cy={d.y}
                r={9}
                fill={dotColor(d.fulfillment_ratio)}
                stroke="rgba(15,23,42,0.8)"
                strokeWidth="2"
                filter="url(#glow)"
              />
              {/* Priority number */}
              <text
                x={d.x}
                y={d.y + 1}
                textAnchor="middle"
                dominantBaseline="central"
                fill="white"
                fontSize="8"
                fontWeight="bold"
                fontFamily="Inter, sans-serif"
              >
                {d.priority_level}
              </text>
              {/* Label */}
              <text
                x={d.x}
                y={d.y + 22}
                textAnchor="middle"
                fill="rgba(148,163,184,0.8)"
                fontSize="7"
                fontFamily="Inter, sans-serif"
              >
                {d.name.length > 20 ? d.name.slice(0, 18) + "…" : d.name}
              </text>
              {/* Fulfillment */}
              <text
                x={d.x}
                y={d.y + 32}
                textAnchor="middle"
                fill={dotColor(d.fulfillment_ratio)}
                fontSize="7"
                fontWeight="bold"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(d.fulfillment_ratio * 100)}%
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-3 text-[10px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          ≥ 85% Fulfilled
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          70–84%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
          &lt; 70%
        </span>
      </div>
    </div>
  );
}
