/* ──────────────────────────────────────────────────────────────
   AnalyticsCharts.tsx
   Deep analytics visualisation for AquaFair allocation results.
   ─────────────────────────────────────────────────────────────── */
"use client";

import React, { useState, useMemo } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  Cell,
} from "recharts";
import type { AllocationResult, SystemMetrics } from "@/app/types";

/* ─── Types ─────────────────────────────────────────────────── */
interface Props {
  allocationResults: AllocationResult[];
  systemMetrics: SystemMetrics | null;
}

type ViewMode = "optimized" | "naive";

/* ─── Colour tokens ─────────────────────────────────────────── */
const C = {
  demand: "#67e8f9",
  alloc: "#0e7490",
  essential: "#ef4444",
  naive: "#f97316",
  grid: "rgba(148,163,184,0.08)",
  text: "#94a3b8",
  fairness: "#a78bfa",
  protected: "#22d3ee",
  wastage: "#10b981",
};

/* ─── Naive split helper ────────────────────────────────────── */
function computeNaive(allocations: AllocationResult[]): AllocationResult[] {
  const totalDemand = allocations.reduce((s, z) => s + z.expected_demand, 0);
  const totalSupply = allocations.reduce((s, z) => s + z.allocated_amount, 0);
  const ratio = totalDemand > 0 ? totalSupply / totalDemand : 0;
  return allocations.map((z) => ({
    ...z,
    allocated_amount: z.expected_demand * ratio,
    shortage: Math.max(0, z.expected_demand - z.expected_demand * ratio),
    fulfillment_ratio: ratio,
    is_emergency_cut: z.expected_demand * ratio < z.minimum_essential,
  }));
}

/* ─── Custom Tooltip (Chart 1) ──────────────────────────────── */
interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}

function AllocationTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const demand = payload.find((p) => p.name === "Expected Demand")?.value ?? 0;
  const alloc =
    payload.find(
      (p) => p.name === "Allocated" || p.name === "Naive Allocated"
    )?.value ?? 0;
  const essential = payload.find((p) => p.name === "Essential Floor")?.value ?? 0;
  const fulfillment = demand > 0 ? ((alloc / demand) * 100).toFixed(1) : "—";
  const shortage = Math.max(0, demand - alloc);

  return (
    <div
      style={{
        background: "rgba(15,23,42,0.97)",
        border: "1px solid rgba(148,163,184,0.2)",
        borderRadius: 12,
        padding: "12px 16px",
        fontSize: 12,
        minWidth: 220,
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
      }}
    >
      <p style={{ fontWeight: 700, color: "#f1f5f9", marginBottom: 8, fontSize: 13 }}>
        {label}
      </p>
      {payload.map((p) => (
        <div
          key={p.name}
          style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 4 }}
        >
          <span style={{ color: p.color, fontWeight: 600 }}>{p.name}</span>
          <span style={{ color: "#f1f5f9", fontFamily: "monospace" }}>
            {Number(p.value).toLocaleString()} L
          </span>
        </div>
      ))}
      <div
        style={{
          marginTop: 10,
          paddingTop: 8,
          borderTop: "1px solid rgba(148,163,184,0.15)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
          <span style={{ color: "#94a3b8" }}>Fulfillment</span>
          <span
            style={{
              fontWeight: 700,
              color:
                Number(fulfillment) >= 100
                  ? "#10b981"
                  : Number(fulfillment) >= 80
                  ? "#f59e0b"
                  : "#ef4444",
              fontFamily: "monospace",
            }}
          >
            {fulfillment}%
          </span>
        </div>
        {shortage > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 4 }}>
            <span style={{ color: "#94a3b8" }}>Shortage</span>
            <span style={{ color: "#ef4444", fontFamily: "monospace" }}>
              -{shortage.toLocaleString()} L
            </span>
          </div>
        )}
        {essential > 0 && alloc < essential && (
          <div
            style={{
              marginTop: 6,
              padding: "4px 8px",
              borderRadius: 6,
              background: "rgba(239,68,68,0.15)",
              color: "#f87171",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            ⚠ Below essential floor!
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Equity Radial Gauge ───────────────────────────────────── */
function EquityGauge({
  value,
  label,
  color,
  icon,
}: {
  value: number;
  label: string;
  color: string;
  icon: string;
}) {
  const pct = Math.min(100, Math.max(0, value));
  const data = [
    { name: "value", value: pct, fill: color },
    { name: "rest", value: 100 - pct, fill: "rgba(51,65,85,0.3)" },
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        flex: 1,
        minWidth: 140,
      }}
    >
      <div style={{ position: "relative", width: 130, height: 130 }}>
        <RadialBarChart
          width={130}
          height={130}
          cx={65}
          cy={65}
          innerRadius={42}
          outerRadius={60}
          startAngle={220}
          endAngle={-40}
          data={data}
          barSize={12}
        >
          <RadialBar
            dataKey="value"
            cornerRadius={6}
            isAnimationActive={true}
            animationDuration={1500}
            animationEasing="ease-in-out"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </RadialBar>
        </RadialBarChart>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <span style={{ fontSize: 11 }}>{icon}</span>
          <span
            style={{
              fontSize: 17,
              fontWeight: 800,
              color,
              lineHeight: 1,
              fontFamily: "JetBrains Mono, monospace",
            }}
          >
            {pct.toFixed(1)}
          </span>
          <span style={{ fontSize: 9, color: "#64748b", fontWeight: 600 }}>%</span>
        </div>
      </div>
      <p
        style={{
          fontSize: 11,
          color: "#94a3b8",
          textAlign: "center",
          fontWeight: 600,
          lineHeight: 1.4,
          maxWidth: 120,
        }}
      >
        {label}
      </p>
    </div>
  );
}

/* ─── Before/After diff legend strip ───────────────────────── */
function DiffLegendStrip({
  optimized,
  naive,
}: {
  optimized: AllocationResult[];
  naive: AllocationResult[];
}) {
  const optEmergency = optimized.filter((z) => z.is_emergency_cut).length;
  const naiveEmergency = naive.filter((z) => z.is_emergency_cut).length;
  const optAvgFulfillment =
    optimized.reduce((s, z) => s + z.fulfillment_ratio, 0) / (optimized.length || 1);
  const naiveAvgFulfillment =
    naive.reduce((s, z) => s + z.fulfillment_ratio, 0) / (naive.length || 1);

  const Pill = ({
    label,
    value,
    positive,
  }: {
    label: string;
    value: string;
    positive?: boolean;
  }) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 3,
        padding: "8px 14px",
        borderRadius: 10,
        background: positive ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)",
        border: `1px solid ${positive ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)"}`,
      }}
    >
      <span
        style={{
          fontWeight: 800,
          fontSize: 16,
          color: positive ? "#10b981" : "#ef4444",
          fontFamily: "JetBrains Mono, monospace",
        }}
      >
        {value}
      </span>
      <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{label}</span>
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 10,
        justifyContent: "center",
        marginTop: 12,
        padding: "12px 16px",
        background: "rgba(15,23,42,0.6)",
        borderRadius: 12,
        border: "1px solid rgba(148,163,184,0.08)",
      }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span
          style={{
            fontSize: 10,
            color: "#f97316",
            fontWeight: 700,
            background: "rgba(249,115,22,0.12)",
            padding: "3px 10px",
            borderRadius: 999,
            border: "1px solid rgba(249,115,22,0.2)",
          }}
        >
          NAIVE
        </span>
        <Pill label="Emergency Cuts" value={`${naiveEmergency} zones`} positive={false} />
        <Pill
          label="Avg Fulfillment"
          value={`${(naiveAvgFulfillment * 100).toFixed(1)}%`}
          positive={naiveAvgFulfillment > 0.75}
        />
      </div>

      <span style={{ color: "#334155", fontSize: 20, alignSelf: "center" }}>→</span>

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <span
          style={{
            fontSize: 10,
            color: "#22d3ee",
            fontWeight: 700,
            background: "rgba(34,211,238,0.12)",
            padding: "3px 10px",
            borderRadius: 999,
            border: "1px solid rgba(34,211,238,0.2)",
          }}
        >
          AQUAFAIR
        </span>
        <Pill
          label="Emergency Cuts"
          value={`${optEmergency} zones`}
          positive={optEmergency <= naiveEmergency}
        />
        <Pill
          label="Avg Fulfillment"
          value={`${(optAvgFulfillment * 100).toFixed(1)}%`}
          positive={optAvgFulfillment >= naiveAvgFulfillment}
        />
      </div>
    </div>
  );
}

/* ─── Main Component ────────────────────────────────────────── */
export default function AnalyticsCharts({ allocationResults, systemMetrics }: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>("optimized");

  const chartData = useMemo(() => {
    const naiveResults = computeNaive(allocationResults);
    return allocationResults.map((z, i) => ({
      name: z.name.length > 10 ? z.name.slice(0, 10) + "…" : z.name,
      fullName: z.name,
      expected_demand: Math.round(z.expected_demand),
      allocated: Math.round(z.allocated_amount),
      naive_allocated: Math.round(naiveResults[i].allocated_amount),
      essential: Math.round(z.minimum_essential),
    }));
  }, [allocationResults]);

  const naiveResults = useMemo(() => computeNaive(allocationResults), [allocationResults]);

  const jainsPct = (systemMetrics?.jains_fairness_index ?? 0) * 100;

  const essentialProtectedPct = useMemo(() => {
    if (!allocationResults.length) return 0;
    const protectedZones = allocationResults.filter(
      (z) => z.allocated_amount >= z.minimum_essential
    ).length;
    return (protectedZones / allocationResults.length) * 100;
  }, [allocationResults]);

  const wastagePreventionPct = useMemo(() => {
    const totalDemand = systemMetrics?.total_demand ?? 0;
    const totalAllocated = systemMetrics?.total_allocated ?? 0;
    if (totalDemand <= 0) return 100;
    return Math.min(100, (totalAllocated / totalDemand) * 100);
  }, [systemMetrics]);

  if (!allocationResults.length) return null;

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Section header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h2
            style={{
              fontSize: 13,
              fontWeight: 800,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "#cbd5e1",
              marginBottom: 2,
            }}
          >
            📊 Analytics &amp; Insights
          </h2>
          <p style={{ fontSize: 11, color: "#64748b" }}>
            Deep-dive into allocation efficiency, equity, and algorithm impact
          </p>
        </div>

        {/* Before/After Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(148,163,184,0.15)",
            borderRadius: 10,
            padding: 3,
          }}
        >
          {(
            [
              { key: "naive", label: "⚖️ Equal / Naive Split", color: "#f97316" },
              { key: "optimized", label: "⚡ AquaFair Optimized", color: "#22d3ee" },
            ] as const
          ).map(({ key, label, color }) => (
            <button
              key={key}
              onClick={() => setViewMode(key)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
                transition: "all 0.2s",
                background: viewMode === key ? color + "22" : "transparent",
                color: viewMode === key ? color : "#64748b",
                outline: viewMode === key ? `1px solid ${color}44` : "none",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 2-col chart grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 520px), 1fr))",
          gap: 20,
        }}
      >
        {/* Chart 1: Allocation vs Demand vs Essential */}
        <div
          className="glass-card"
          style={{ padding: "20px 16px 12px", display: "flex", flexDirection: "column", gap: 12 }}
        >
          <div>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: "#f1f5f9", marginBottom: 2 }}>
              Zone-by-Zone: Allocation vs. Demand vs. Essential
            </h3>
            <p style={{ fontSize: 10, color: "#64748b" }}>
              {viewMode === "naive"
                ? "Showing equal/naive proportional split — ignores priority & essentials"
                : "AquaFair optimized allocation respecting priority & essential floors"}
            </p>
          </div>

          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 8, bottom: 20, left: 0 }}
              barCategoryGap="18%"
              barGap={2}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: C.text, fontSize: 10, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                angle={-30}
                textAnchor="end"
                dy={6}
              />
              <YAxis
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
                tick={{ fill: C.text, fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                width={38}
              />
              <Tooltip content={<AllocationTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: C.text, paddingTop: 8 }} />

              {/* Expected Demand bar */}
              <Bar
                dataKey="expected_demand"
                name="Expected Demand"
                fill={C.demand}
                fillOpacity={0.6}
                radius={[3, 3, 0, 0]}
                isAnimationActive={true}
                animationDuration={1500}
                animationEasing="ease-in-out"
              />

              {/* Allocated / Naive bar */}
              {viewMode === "optimized" ? (
                <Bar
                  dataKey="allocated"
                  name="Allocated"
                  fill={C.alloc}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={true}
                  animationDuration={1500}
                  animationEasing="ease-in-out"
                />
              ) : (
                <Bar
                  dataKey="naive_allocated"
                  name="Naive Allocated"
                  fill={C.naive}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={true}
                  animationDuration={1500}
                  animationEasing="ease-in-out"
                />
              )}

              {/* Essential floor line */}
              <Line
                dataKey="essential"
                name="Essential Floor"
                stroke={C.essential}
                strokeDasharray="6 3"
                strokeWidth={2}
                dot={{ fill: C.essential, r: 3, strokeWidth: 0 }}
                type="monotone"
                isAnimationActive={true}
                animationDuration={1500}
                animationEasing="ease-in-out"
              />
            </ComposedChart>
          </ResponsiveContainer>

          <div
            style={{
              display: "flex",
              gap: 16,
              flexWrap: "wrap",
              fontSize: 10,
              color: "#64748b",
              paddingTop: 4,
              borderTop: "1px solid rgba(148,163,184,0.08)",
            }}
          >
            <span style={{ color: C.demand }}>■ Demand (D_i)</span>
            <span style={{ color: viewMode === "optimized" ? C.alloc : C.naive }}>
              ■ {viewMode === "optimized" ? "Allocated (A_i)" : "Naive (Equal)"}
            </span>
            <span style={{ color: C.essential }}>- - Essential (M_i)</span>
          </div>
        </div>

        {/* Chart 2: Equity & Fairness Breakdown */}
        <div
          className="glass-card"
          style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: "#f1f5f9", marginBottom: 2 }}>
              Equity &amp; Fairness Breakdown
            </h3>
            <p style={{ fontSize: 10, color: "#64748b" }}>
              Measuring how fairly water is distributed across all zones
            </p>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-around",
              flexWrap: "wrap",
              gap: 12,
              flex: 1,
              alignItems: "center",
            }}
          >
            <EquityGauge
              value={jainsPct}
              label="Jain's Fairness Index"
              color={C.fairness}
              icon="⚖️"
            />
            <EquityGauge
              value={essentialProtectedPct}
              label="Zones with Essential Needs Protected"
              color={C.protected}
              icon="🛡️"
            />
            <EquityGauge
              value={wastagePreventionPct}
              label="Supply Utilisation Rate"
              color={C.wastage}
              icon="♻️"
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 10,
              marginTop: 4,
            }}
          >
            {[
              {
                label: "Total Supply",
                value: `${((systemMetrics?.total_supply ?? 0) / 1000).toFixed(1)}k L`,
                color: "#67e8f9",
              },
              {
                label: "Total Demand",
                value: `${((systemMetrics?.total_demand ?? 0) / 1000).toFixed(1)}k L`,
                color: "#94a3b8",
              },
              {
                label: "Total Allocated",
                value: `${((systemMetrics?.total_allocated ?? 0) / 1000).toFixed(1)}k L`,
                color: "#22d3ee",
              },
              {
                label: "Total Shortage",
                value: `${((systemMetrics?.total_shortage ?? 0) / 1000).toFixed(1)}k L`,
                color: (systemMetrics?.total_shortage ?? 0) > 0 ? "#ef4444" : "#10b981",
              },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                style={{
                  background: "rgba(15,23,42,0.5)",
                  border: "1px solid rgba(148,163,184,0.08)",
                  borderRadius: 8,
                  padding: "8px 12px",
                }}
              >
                <div style={{ fontSize: 9, color: "#64748b", fontWeight: 600, marginBottom: 2 }}>
                  {label}
                </div>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    color,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Algorithm impact comparison strip */}
      <div className="glass-card" style={{ padding: "16px 20px" }}>
        <div style={{ marginBottom: 10 }}>
          <h3 style={{ fontSize: 12, fontWeight: 700, color: "#f1f5f9", marginBottom: 2 }}>
            Algorithm Impact: Naive Equal Split → AquaFair Optimized
          </h3>
          <p style={{ fontSize: 10, color: "#64748b" }}>
            Demonstrating how priority-aware constrained optimization eliminates severe deficits in
            high-priority zones
          </p>
        </div>
        <DiffLegendStrip optimized={allocationResults} naive={naiveResults} />
      </div>
    </section>
  );
}
