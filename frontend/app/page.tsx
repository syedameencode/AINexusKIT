"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, useSpring, useTransform } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Droplets,
  Gauge,
  Radio,
  ShieldCheck,
  Sliders,
  Waves,
} from "lucide-react";

import LiquidTank from "@/components/LiquidTank";
import ExplainModal from "@/components/ExplainModal";
import { fetchAllocation, fetchExplanation, fetchZones } from "@/lib/api";
import type { AllocationResponse, ExplainResponse, Zone, ZoneAllocationResult } from "@/lib/types";

// react-leaflet touches `window` at import time — must be client-only.
const LiveZoneMap = dynamic(() => import("@/components/LiveZoneMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm font-mono text-slate-500">
      Loading live zone map…
    </div>
  ),
});

// ---------------------------------------------------------------------------
// Small shared UI primitives
// ---------------------------------------------------------------------------

function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const spring = useSpring(value, { stiffness: 90, damping: 20, mass: 1 });
  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  const display = useTransform(spring, (v) =>
    decimals > 0 ? v.toFixed(decimals) + suffix : Math.round(v).toLocaleString("en-IN") + suffix
  );

  return <motion.span>{display}</motion.span>;
}

const sectionVariants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" as const } },
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};

function KpiCard({
  icon,
  label,
  value,
  decimals = 0,
  suffix = "",
  accentClass = "text-white",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  accentClass?: string;
}) {
  return (
    <motion.div variants={sectionVariants} className="instrument-panel rounded-lg p-4">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
        {icon}
        {label}
      </div>
      <div className={`mt-2 font-display text-[26px] font-semibold leading-none ${accentClass}`}>
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
      </div>
    </motion.div>
  );
}

function fairnessAccent(jfi: number) {
  if (jfi >= 0.9) return "text-aqua-bright";
  if (jfi >= 0.75) return "text-amberSignal";
  return "text-criticalSignal";
}

function CustomBarTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const zoneName = payload[0]?.payload?.fullName ?? label;
  return (
    <div className="rounded-md border border-white/10 bg-[#0d1826] px-3 py-2 font-mono text-xs text-slate-200 shadow-xl">
      <div className="mb-1 font-semibold text-white">{zoneName}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: p.fill }} />
          {p.name}: {Math.round(p.value).toLocaleString("en-IN")} L
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Page() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [totalSupply, setTotalSupply] = useState<number>(1_000_000);
  const [allocation, setAllocation] = useState<AllocationResponse | null>(null);
  const [loadingAllocation, setLoadingAllocation] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasInitializedSlider, setHasInitializedSlider] = useState(false);

  const [selectedZone, setSelectedZone] = useState<ZoneAllocationResult | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationSource, setExplanationSource] = useState<ExplainResponse["source"] | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Load the Kangeyam zone dataset once, to size the supply slider sensibly.
  useEffect(() => {
    fetchZones()
      .then((z) => {
        setZones(z);
        if (!hasInitializedSlider) {
          const totalSeasonal = z.reduce((s, zone) => s + zone.seasonal_demand, 0);
          const totalEssential = z.reduce((s, zone) => s + zone.minimum_required_liters, 0);
          // Default: comfortably between essential baseline and full demand, so
          // the dashboard opens in "Optimized Distribution" mode with visible trade-offs.
          setTotalSupply(Math.round((totalEssential + totalSeasonal) / 2 / 1000) * 1000);
          setHasInitializedSlider(true);
        }
      })
      .catch(() => setError("Could not reach the AquaFair backend. Is the API running on :8000?"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced allocation fetch whenever the supply slider moves.
  useEffect(() => {
    if (!hasInitializedSlider) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLoadingAllocation(true);

    debounceRef.current = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      fetchAllocation(totalSupply, controller.signal)
        .then((res) => {
          setAllocation(res);
          setError(null);
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setError("Allocation request failed. Retrying will happen on next slider move.");
          }
        })
        .finally(() => setLoadingAllocation(false));
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [totalSupply, hasInitializedSlider]);

  const totalEssentialDemand = useMemo(
    () => zones.reduce((s, z) => s + z.minimum_required_liters, 0),
    [zones]
  );
  const totalSeasonalDemand = useMemo(
    () => zones.reduce((s, z) => s + z.seasonal_demand, 0),
    [zones]
  );
  const sliderMax = useMemo(
    () => Math.max(Math.ceil((totalSeasonalDemand * 1.3) / 10000) * 10000, 100000),
    [totalSeasonalDemand]
  );
  const sliderFillPct = sliderMax > 0 ? (totalSupply / sliderMax) * 100 : 0;

  const chartData = useMemo(
    () =>
      (allocation?.zones ?? []).map((z) => ({
        name: z.area_id,
        fullName: z.name,
        Demand: z.seasonal_demand,
        Allocated: z.allocated_liters,
      })),
    [allocation]
  );

  const handleZoneClick = useCallback(
    async (zone: ZoneAllocationResult) => {
      setSelectedZone(zone);
      setModalOpen(true);
      setExplanation(null);
      setExplanationSource(null);
      setExplanationLoading(true);
      try {
        const res = await fetchExplanation({
          area_id: zone.area_id,
          name: zone.name,
          priority_level: zone.priority_level,
          population: zone.population,
          minimum_required_liters: zone.minimum_required_liters,
          seasonal_demand: zone.seasonal_demand,
          allocated_liters: zone.allocated_liters,
          fulfillment_ratio: zone.fulfillment_ratio,
          status: zone.status,
          mode: allocation?.mode ?? "optimized",
          total_supply: allocation?.total_supply ?? totalSupply,
          total_seasonal_demand: allocation?.total_seasonal_demand ?? totalSeasonalDemand,
          jains_fairness_index: allocation?.jains_fairness_index ?? 1,
        });
        setExplanation(res.explanation);
        setExplanationSource(res.source);
      } catch {
        setExplanation(
          `${zone.name} received ${zone.allocated_liters.toLocaleString()} L (${Math.round(
            zone.fulfillment_ratio * 100
          )}% of demand) based on its priority level and the current supply mode. The explainability service is temporarily unreachable.`
        );
        setExplanationSource("fallback");
      } finally {
        setExplanationLoading(false);
      }
    },
    [allocation, totalSupply, totalSeasonalDemand]
  );

  const isEmergency = allocation?.mode === "emergency_shortage";

  return (
    <main className="min-h-screen px-4 py-6 md:px-8 md:py-8">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="mx-auto flex max-w-7xl flex-col gap-6"
      >
        {/* ---------------------------------------------------------------- */}
        {/* Header / system status                                          */}
        {/* ---------------------------------------------------------------- */}
        <motion.header variants={sectionVariants} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] text-aqua">
                <Waves size={14} />
                AquaFair Command Center
              </div>
              <h1 className="mt-1 font-display text-2xl font-semibold text-white md:text-3xl">
                Kangeyam Smart Water Grid
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-abyss-panel px-3 py-1.5 font-mono text-[11px] text-slate-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aqua opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-aqua" />
                </span>
                LIVE
                <Radio size={12} className="text-slate-500" />
              </div>
              {allocation && (
                <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-abyss-panel px-3 py-1.5 font-mono text-[11px] text-slate-400 md:flex">
                  Updated {new Date(allocation.generated_at).toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>

          {/* Alert banner */}
          <motion.div
            key={isEmergency ? "emergency" : "optimized"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 font-mono text-sm ${
              isEmergency
                ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            {isEmergency ? (
              <motion.span
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                <AlertTriangle size={18} />
              </motion.span>
            ) : (
              <ShieldCheck size={18} />
            )}
            <span>
              {isEmergency
                ? "EMERGENCY SHORTAGE MODE — Supply is below citywide essential demand. Distribution is proportional to priority × population."
                : "OPTIMIZED DISTRIBUTION — Essential baselines are covered; remaining supply is allocated by weighted-priority optimization."}
            </span>
          </motion.div>

          {error && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 font-mono text-xs text-amber-200">
              {error}
            </div>
          )}
        </motion.header>

        {/* ---------------------------------------------------------------- */}
        {/* Main grid: supply control + tank | KPIs + chart                  */}
        {/* ---------------------------------------------------------------- */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left column — supply slider + liquid tank */}
          <motion.section
            variants={sectionVariants}
            className="instrument-panel col-span-12 flex flex-col items-center gap-6 rounded-xl p-5 lg:col-span-4"
          >
            <div className="flex w-full items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <Sliders size={13} className="text-aqua" />
              Daily Available Supply
            </div>

            <div className="flex w-full flex-col gap-3">
              <div className="flex items-baseline justify-between font-mono">
                <span className="text-2xl font-semibold text-white">
                  <AnimatedNumber value={totalSupply} suffix=" L" />
                </span>
                <span className="text-[11px] text-slate-500">max {sliderMax.toLocaleString()} L</span>
              </div>
              <input
                type="range"
                min={0}
                max={sliderMax}
                step={1000}
                value={totalSupply}
                onChange={(e) => setTotalSupply(Number(e.target.value))}
                className="aqua-slider w-full"
                style={{ ["--fill" as any]: `${sliderFillPct}%` }}
                aria-label="Daily available supply in liters"
              />
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>0 L</span>
                <span className="text-amberSignal">
                  Essential {Math.round(totalEssentialDemand).toLocaleString()} L
                </span>
                <span className="text-aqua-bright">
                  Full demand {Math.round(totalSeasonalDemand).toLocaleString()} L
                </span>
              </div>
            </div>

            <LiquidTank
              capacity={Math.max(totalSeasonalDemand, totalSupply, 1)}
              currentLevel={totalSupply}
              label="Reservoir vs. Full Demand"
            />
          </motion.section>

          {/* Middle column — KPI odometers + demand vs allocated chart */}
          <motion.section variants={sectionVariants} className="col-span-12 flex flex-col gap-6 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <KpiCard
                icon={<Droplets size={13} className="text-aqua" />}
                label="Total Supply"
                value={allocation?.total_supply ?? totalSupply}
                suffix=" L"
              />
              <KpiCard
                icon={<Gauge size={13} className="text-amberSignal" />}
                label="Total Demand"
                value={allocation?.total_seasonal_demand ?? totalSeasonalDemand}
                suffix=" L"
              />
              <KpiCard
                icon={<Activity size={13} className={fairnessAccent(allocation?.jains_fairness_index ?? 1)} />}
                label="Jain's Fairness Index"
                value={allocation?.jains_fairness_index ?? 1}
                decimals={3}
                accentClass={fairnessAccent(allocation?.jains_fairness_index ?? 1)}
              />
            </div>

            <div className="instrument-panel rounded-xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Demand vs. Allocated by Zone
                </div>
                {loadingAllocation && (
                  <span className="font-mono text-[10px] text-aqua animate-pulse">recalculating…</span>
                )}
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2f42" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#7c93ac", fontSize: 11 }} axisLine={{ stroke: "#1e2f42" }} tickLine={false} />
                  <YAxis
                    tick={{ fill: "#7c93ac", fontSize: 11 }}
                    axisLine={{ stroke: "#1e2f42" }}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <RechartsTooltip content={<CustomBarTooltip />} cursor={{ fill: "rgba(47,211,192,0.06)" }} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "#7c93ac" }} />
                  <Bar dataKey="Demand" fill="#3e5771" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Allocated" fill="#2fd3c0" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.section>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Bottom — live zone map                                           */}
        {/* ---------------------------------------------------------------- */}
        <motion.section variants={sectionVariants} className="instrument-panel rounded-xl p-3">
          <div className="mb-3 flex items-center gap-2 px-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <Radio size={13} className="text-aqua" />
            Live Zone Map — click a zone for its AI explanation
          </div>
          <div className="h-[440px] w-full">
            <LiveZoneMap
              zones={allocation?.zones ?? []}
              onZoneClick={handleZoneClick}
              selectedAreaId={selectedZone?.area_id}
            />
          </div>
        </motion.section>
      </motion.div>

      <ExplainModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        zone={selectedZone}
        explanation={explanation}
        isLoading={explanationLoading}
        source={explanationSource}
      />
    </main>
  );
}
