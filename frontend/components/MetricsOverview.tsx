"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Droplets,
  ShieldCheck,
  AlertTriangle,
  Activity,
} from "lucide-react";
import { animate } from "framer-motion";
import type { SystemMetrics } from "@/app/types";

interface MetricsOverviewProps {
  metrics: SystemMetrics | null;
  loading: boolean;
}

/* ── Animated Number Counter (Framer Motion) ──────────────── */
export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.5,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const [current, setCurrent] = useState(0);
  const prev = useRef(0);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1], // fluid easeOutExpo
      onUpdate: (v) => setCurrent(v),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, duration]);

  const formatted =
    decimals > 0 ? current.toFixed(decimals) : Math.round(current).toLocaleString();

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  accent,
  glow,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent: string;
  glow?: string;
}) {
  return (
    <div
      className="glass-card p-5 flex flex-col gap-3 transition-all duration-300 hover:border-cyan-500/40 min-h-[130px]"
      style={glow ? { boxShadow: glow } : undefined}
    >
      <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
        {icon}
        {label}
      </div>
      <div className={`text-2xl font-black tracking-tight ${accent}`}>
        {value}
      </div>
      {sub && <div className="text-xs text-slate-300 font-medium leading-relaxed">{sub}</div>}
    </div>
  );
}

export default function MetricsOverview({
  metrics,
  loading,
}: MetricsOverviewProps) {
  if (loading || !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass-card p-5 h-32 shimmer" />
        ))}
      </div>
    );
  }

  // Fairness color
  const jfi = metrics.jains_fairness_index;
  let fairnessColor = "text-emerald-300";
  let fairnessGlow = "0 0 20px rgba(16, 185, 129, 0.2)";
  if (jfi < 70) {
    fairnessColor = "text-rose-400";
    fairnessGlow = "0 0 20px rgba(244, 63, 94, 0.25)";
  } else if (jfi < 85) {
    fairnessColor = "text-amber-300";
    fairnessGlow = "0 0 20px rgba(245, 158, 11, 0.2)";
  }

  // Essential protection
  const essentialProtected = metrics.total_essential <= metrics.total_supply;
  const coverageRatio =
    metrics.total_demand > 0
      ? (metrics.total_supply / metrics.total_demand) * 100
      : 100;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* 1. Supply vs Demand */}
      <MetricCard
        icon={<Droplets className="w-4 h-4 text-cyan-400" />}
        label="Supply vs Demand"
        accent="text-cyan-300"
        value={
          <span className="flex items-baseline gap-1">
            <AnimatedCounter
              value={metrics.total_supply / 1000}
              decimals={0}
              suffix="k"
            />
            <span className="text-sm font-bold text-slate-300">L</span>
          </span>
        }
        sub={
          <span>
            of <span className="font-semibold text-white">{(metrics.total_demand / 1000).toFixed(0)}k L</span> demanded ·{" "}
            <strong className="text-cyan-300 font-mono font-bold">
              <AnimatedCounter value={coverageRatio} decimals={0} suffix="%" />
            </strong>{" "}
            coverage
          </span>
        }
      />

      {/* 2. Jain's Fairness Index */}
      <MetricCard
        icon={<Activity className="w-4 h-4 text-purple-400" />}
        label="Fairness Index"
        accent={fairnessColor}
        glow={fairnessGlow}
        value={<AnimatedCounter value={jfi} decimals={1} suffix="%" />}
        sub={
          jfi >= 85
            ? "Equitable distribution achieved"
            : jfi >= 70
            ? "Moderate disparity detected"
            : "Severe inequity — review allocations"
        }
      />

      {/* 3. Essential Needs */}
      <MetricCard
        icon={
          <ShieldCheck
            className={`w-4 h-4 ${
              essentialProtected ? "text-emerald-400" : "text-rose-400"
            }`}
          />
        }
        label="Essential Needs"
        accent={essentialProtected ? "text-emerald-300" : "text-rose-400"}
        glow={
          essentialProtected
            ? undefined
            : "0 0 20px rgba(244, 63, 94, 0.25)"
        }
        value={
          essentialProtected ? (
            <span className="flex items-center gap-1">
              <AnimatedCounter value={100} decimals={0} suffix="%" /> Protected
            </span>
          ) : (
            "CRITICAL WARNING"
          )
        }
        sub={
          <span>
            <strong className="text-white font-mono">{(metrics.total_essential / 1000).toFixed(0)}k L</strong> essential minimum floor
          </span>
        }
      />

      {/* 4. Shortage Alerts */}
      <MetricCard
        icon={<AlertTriangle className="w-4 h-4 text-amber-400" />}
        label="Shortage Alerts"
        accent={
          metrics.alerts.length === 0 ? "text-emerald-300" : "text-amber-300"
        }
        glow={
          metrics.alerts.length > 3
            ? "0 0 20px rgba(244, 63, 94, 0.25)"
            : undefined
        }
        value={
          metrics.alerts.length === 0 ? (
            "None"
          ) : (
            <span className="flex items-center gap-1.5">
              <AnimatedCounter
                value={metrics.alerts.length}
                decimals={0}
                suffix=" Active"
              />
            </span>
          )
        }
        sub={
          metrics.alerts.length > 0
            ? metrics.alerts[0].replace(/^[^\w]+/, "").slice(0, 80) + "…"
            : "All zones within acceptable thresholds"
        }
      />
    </div>
  );
}
