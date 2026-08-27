"use client";

import React from "react";
import {
  Users,
  Droplets,
  ShieldAlert,
  MessageSquareText,
} from "lucide-react";
import type { AllocationResult } from "@/app/types";
import RippleContainer from "@/components/RippleEffect";
import MagneticButton from "@/components/MagneticButton";

interface ZoneGridProps {
  allocations: AllocationResult[];
  loading: boolean;
  onExplain: (allocation: AllocationResult) => void;
}

function priorityLabel(p: number): string {
  return ["Low", "Standard", "Medium", "High", "Critical"][p - 1] ?? "—";
}

function fulfillmentColor(ratio: number): string {
  if (ratio >= 0.85) return "bg-emerald-500";
  if (ratio >= 0.7) return "bg-amber-500";
  return "bg-red-500";
}

function fulfillmentTextColor(ratio: number): string {
  if (ratio >= 0.85) return "text-emerald-400";
  if (ratio >= 0.7) return "text-amber-400";
  return "text-red-400";
}

function ZoneCard({
  alloc,
  onExplain,
}: {
  alloc: AllocationResult;
  onExplain: () => void;
}) {
  const pct = Math.round(alloc.fulfillment_ratio * 100);

  return (
    <RippleContainer
      id={`zone-card-${alloc.area_id}`}
      className={`glass-card p-5 flex flex-col gap-3.5 relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-cyan-500/25 hover:border-cyan-400/50 cursor-pointer ${
        alloc.is_emergency_cut
          ? "border-red-500/30 shadow-[0_0_16px_rgba(239,68,68,0.1)]"
          : ""
      }`}
    >
      {/* Emergency indicator */}
      {alloc.is_emergency_cut && (
        <div className="absolute top-0 right-0 bg-red-500/90 text-[9px] text-white font-bold px-2.5 py-0.5 rounded-bl-lg tracking-wider uppercase">
          Emergency Cut
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-extrabold text-white leading-snug truncate">
            {alloc.name}
          </h3>
        </div>
        <span className={`priority-badge priority-${alloc.priority_level} shrink-0`}>
          P{alloc.priority_level}
        </span>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
          <Droplets className="w-3.5 h-3.5 text-cyan-400" />
          <span>Demand</span>
        </div>
        <div className="text-right font-mono font-bold text-white">
          {(alloc.expected_demand / 1000).toFixed(1)}k L
        </div>

        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
          <Droplets className="w-3.5 h-3.5 text-sky-400" />
          <span>Allocated</span>
        </div>
        <div className="text-right font-mono font-bold text-cyan-300">
          {(alloc.allocated_amount / 1000).toFixed(1)}k L
        </div>

        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
          <span>Essential</span>
        </div>
        <div className="text-right font-mono font-bold text-slate-200">
          {(alloc.minimum_essential / 1000).toFixed(1)}k L
        </div>

        {alloc.shortage > 0 && (
          <>
            <div className="flex items-center gap-1.5 text-rose-400 font-bold">
              <Users className="w-3.5 h-3.5" />
              <span>Shortage</span>
            </div>
            <div className="text-right font-mono font-bold text-rose-400">
              {(alloc.shortage / 1000).toFixed(1)}k L
            </div>
          </>
        )}
      </div>

      {/* Fulfillment Bar */}
      <div>
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs text-slate-300 uppercase font-bold tracking-wider">
            Fulfillment
          </span>
          <span
            className={`text-xs font-black ${fulfillmentTextColor(
              alloc.fulfillment_ratio
            )}`}
          >
            {pct}%
          </span>
        </div>
        <div className="fulfillment-bar">
          <div
            className={`fulfillment-bar-fill transition-all duration-1000 ease-out ${fulfillmentColor(
              alloc.fulfillment_ratio
            )}`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      </div>

      {/* Essential protection icon */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {alloc.allocated_amount >= alloc.minimum_essential ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-bold">
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
              Essential Protected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-bold">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              Below Essential
            </span>
          )}
        </div>

        <MagneticButton
          id={`explain-btn-${alloc.area_id}`}
          onClick={(e) => {
            e.stopPropagation();
            onExplain();
          }}
          strength={0.25}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs text-cyan-300 hover:text-white font-bold transition-all shadow-xs"
        >
          <MessageSquareText className="w-3.5 h-3.5 text-cyan-300" />
          Explain
        </MagneticButton>
      </div>
    </RippleContainer>
  );
}

export default function ZoneGrid({
  allocations,
  loading,
  onExplain,
}: ZoneGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="glass-card p-5 h-56 shimmer" />
        ))}
      </div>
    );
  }

  if (!allocations.length) {
    return (
      <div className="glass-card p-10 text-center text-slate-500">
        No allocation data. Adjust supply to begin.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
      {allocations.map((alloc) => (
        <ZoneCard
          key={alloc.area_id}
          alloc={alloc}
          onExplain={() => onExplain(alloc)}
        />
      ))}
    </div>
  );
}
