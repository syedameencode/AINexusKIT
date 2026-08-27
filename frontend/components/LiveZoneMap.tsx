"use client";

/**
 * Must be loaded with `next/dynamic(() => import(...), { ssr: false })` from
 * the parent page — Leaflet touches `window` at import time and will crash
 * during Next.js server-side rendering otherwise.
 */

import { useEffect, useMemo } from "react";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Tooltip, TileLayer, useMap } from "react-leaflet";
import type { AllocationResult } from "@/app/types";

const KANGEYAM_CENTER: [number, number] = [11.002, 77.567];
const DEFAULT_ZOOM = 13;

interface LiveZoneMapProps {
  zones: AllocationResult[];
  onZoneClick: (zone: AllocationResult) => void;
  selectedAreaId?: string | null;
  mapCenter?: [number, number];
  mapZoom?: number;
}

// ── MapUpdater ────────────────────────────────────────────────────────────────
// Sub-component that uses the useMap() hook to fly to a new center/zoom
// whenever the parent changes them (e.g. loading Kangeyam preset or custom zones).

function MapUpdater({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type ZoneStatus = "fully_met" | "adequate" | "critical";

function deriveStatus(fulfillmentRatio: number): ZoneStatus {
  if (fulfillmentRatio >= 1.0) return "fully_met";
  if (fulfillmentRatio >= 0.7) return "adequate";
  return "critical";
}

function colorForStatus(status: ZoneStatus) {
  switch (status) {
    case "fully_met":
      return { fill: "#3b82f6", stroke: "#93c5fd", label: "Fully Met" }; // blue
    case "adequate":
      return { fill: "#eab308", stroke: "#fde047", label: "Adequate" }; // yellow
    case "critical":
    default:
      return { fill: "#ef4444", stroke: "#fca5a5", label: "Critical" }; // red
  }
}

function radiusForPopulation(population: number) {
  // Scale marker size gently with population so dense sectors read as "bigger asks".
  // AllocationResult doesn't carry population, so we estimate from priority.
  return Math.max(10, Math.min(26, 8 + population / 400));
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function LiveZoneMap({
  zones,
  onZoneClick,
  selectedAreaId,
  mapCenter = KANGEYAM_CENTER,
  mapZoom = DEFAULT_ZOOM,
}: LiveZoneMapProps) {
  const legendItems = useMemo(
    () => [
      { label: "Fully Met (≥100%)", color: "#3b82f6" },
      { label: "Adequate (70–99%)", color: "#eab308" },
      { label: "Critical (<70%)", color: "#ef4444" },
    ],
    []
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg ring-1 ring-white/10">
      <style>{`
        @keyframes zone-pulse-critical {
          0%   { stroke-opacity: 0.9; stroke-width: 2px; }
          70%  { stroke-opacity: 0;   stroke-width: 18px; }
          100% { stroke-opacity: 0;   stroke-width: 18px; }
        }
        .zone-pulse-critical {
          animation: zone-pulse-critical 1.8s ease-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .leaflet-container {
          background: #0a1420;
          font-family: inherit;
        }
        .leaflet-control-attribution {
          background: rgba(10, 20, 32, 0.7) !important;
          color: #7c93ac !important;
        }
        .leaflet-control-attribution a { color: #9fb3c8 !important; }
      `}</style>

      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        scrollWheelZoom
        zoomControl={true}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Dynamic re-centering when preset/custom data loads */}
        <MapUpdater center={mapCenter} zoom={mapZoom} />

        {zones.map((zone) => {
          const status = deriveStatus(zone.fulfillment_ratio);
          const { fill, stroke } = colorForStatus(status);
          const isSelected = zone.area_id === selectedAreaId;
          // Estimate visual size from priority; actual population not in AllocationResult
          const radius = Math.max(10, Math.min(26, 8 + zone.priority_level * 3));

          return (
            <CircleMarker
              key={zone.area_id}
              center={[zone.lat, zone.lng]}
              radius={isSelected ? radius + 4 : radius}
              pathOptions={{
                color: stroke,
                fillColor: fill,
                fillOpacity: 0.75,
                weight: isSelected ? 3 : 1.5,
                className: status === "critical" ? "zone-pulse-critical" : undefined,
              }}
              eventHandlers={{
                click: () => onZoneClick(zone),
              }}
            >
              <Tooltip direction="top" offset={[0, -radius]} opacity={1}>
                <div className="font-mono text-xs">
                  <div className="font-semibold">{zone.name}</div>
                  <div>Priority P{zone.priority_level}/5</div>
                  <div>
                    {Math.round(zone.allocated_amount).toLocaleString()} L allocated
                    ({Math.round(zone.fulfillment_ratio * 100)}% of demand)
                  </div>
                  {zone.shortage > 0 && (
                    <div className="text-red-300">
                      Shortage: {Math.round(zone.shortage).toLocaleString()} L
                    </div>
                  )}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] rounded-md border border-white/10 bg-[#0b1520]/90 px-3 py-2 backdrop-blur-sm">
        <div className="mb-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Fulfillment
        </div>
        <div className="flex flex-col gap-1">
          {legendItems.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-[11px] text-slate-200">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute top-3 right-3 z-[1000] rounded-md border border-white/10 bg-[#0b1520]/90 px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
        {zones.length} zones active
      </div>
    </div>
  );
}
