"use client";

import { useEffect, useMemo, useState } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { AlertTriangle, Droplets } from "lucide-react";

interface LiquidTankProps {
  /** Maximum liters the tank represents at a 100% fill line (e.g. total demand). */
  capacity: number;
  /** Current liters being visualized (e.g. total available supply). */
  currentLevel: number;
  label?: string;
  width?: number;
  height?: number;
}

const LOW_LEVEL_THRESHOLD = 30; // percent

/** Builds a repeating scalloped wave path, tiled so it can be translated seamlessly. */
function buildWavePath(segmentWidth: number, amplitude: number, baseY: number, tileCount: number) {
  let d = `M0,${baseY}`;
  let x = 0;
  let up = true;
  for (let i = 0; i < tileCount; i++) {
    const cpX = x + segmentWidth / 4;
    const midX = x + segmentWidth / 2;
    const y = up ? baseY - amplitude : baseY + amplitude;
    d += ` Q${cpX},${y} ${midX},${baseY}`;
    const cpX2 = midX + segmentWidth / 4;
    const endX = x + segmentWidth;
    const y2 = up ? baseY + amplitude : baseY - amplitude;
    d += ` Q${cpX2},${y2} ${endX},${baseY}`;
    x = endX;
    up = !up;
  }
  return d;
}

export default function LiquidTank({
  capacity,
  currentLevel,
  label = "Citywide Reservoir",
  width = 240,
  height = 340,
}: LiquidTankProps) {
  const [showLiters, setShowLiters] = useState(false);

  const safeCapacity = capacity > 0 ? capacity : 1;
  const percent = Math.max(0, Math.min(100, (currentLevel / safeCapacity) * 100));

  // Spring-animated fill percentage drives every visual element below.
  const fillPercent = useSpring(0, { stiffness: 55, damping: 15, mass: 1 });
  useEffect(() => {
    fillPercent.set(percent);
  }, [percent, fillPercent]);

  const TOP_MARGIN = 22;
  const BOTTOM_MARGIN = 14;
  const usableHeight = height - TOP_MARGIN - BOTTOM_MARGIN;

  const waterY = useTransform(fillPercent, (p) => TOP_MARGIN + usableHeight * (1 - p / 100));

  const isLow = percent < LOW_LEVEL_THRESHOLD;

  // Continuous horizontal ripple loop, independent of fill level.
  const rippleX = useMotionValue(0);
  const segmentWidth = 60;
  useEffect(() => {
    const controls = animate(rippleX, [-segmentWidth, 0], {
      duration: 3.2,
      ease: "linear",
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [rippleX]);

  const wavePathFront = useMemo(
    () => buildWavePath(segmentWidth, 6, 10, Math.ceil((width * 2) / segmentWidth) + 2),
    [width]
  );
  const wavePathBack = useMemo(
    () => buildWavePath(segmentWidth, 5, 12, Math.ceil((width * 2) / segmentWidth) + 2),
    [width]
  );

  const displayValue = useTransform(fillPercent, (p) =>
    showLiters ? `${Math.round((p / 100) * safeCapacity).toLocaleString()} L` : `${p.toFixed(1)}%`
  );

  const liquidTop = isLow ? "#fb7185" : "#22d3ee";
  const liquidBottom = isLow ? "#9f1239" : "#0e7490";

  const clipId = useMemo(() => `tank-clip-${Math.random().toString(36).slice(2, 9)}`, []);
  const gradId = useMemo(() => `liquid-grad-${Math.random().toString(36).slice(2, 9)}`, []);

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-slate-400">
        <Droplets size={13} className="text-cyan-400" />
        {label}
      </div>

      <div
        className="relative cursor-pointer"
        style={{ width, height }}
        onClick={() => setShowLiters((v) => !v)}
        role="button"
        aria-label="Toggle between percentage and liters"
        title="Click to toggle % / liters"
      >
        {/* Instrumentation corner brackets */}
        {["-top-1 -left-1 border-t border-l", "-top-1 -right-1 border-t border-r", "-bottom-1 -left-1 border-b border-l", "-bottom-1 -right-1 border-b border-r"].map(
          (pos, i) => (
            <span
              key={i}
              className={`absolute h-3 w-3 border-cyan-500/40 ${pos}`}
              style={{ pointerEvents: "none" }}
            />
          )
        )}

        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="overflow-visible">
          <defs>
            <clipPath id={clipId}>
              <rect x={4} y={4} width={width - 8} height={height - 8} rx={18} />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <motion.stop
                offset="0%"
                animate={{ stopColor: liquidTop }}
                transition={{ duration: 0.9, ease: "easeInOut" }}
              />
              <motion.stop
                offset="100%"
                animate={{ stopColor: liquidBottom }}
                transition={{ duration: 0.9, ease: "easeInOut" }}
              />
            </linearGradient>
          </defs>

          {/* Glass housing */}
          <rect
            x={2}
            y={2}
            width={width - 4}
            height={height - 4}
            rx={20}
            fill="#0b1520"
            stroke="#22384f"
            strokeWidth={2}
          />

          {/* Gridlines evoking an engineering gauge */}
          {[0.25, 0.5, 0.75].map((frac) => (
            <line
              key={frac}
              x1={10}
              x2={width - 10}
              y1={TOP_MARGIN + usableHeight * frac}
              y2={TOP_MARGIN + usableHeight * frac}
              stroke="#1e2f42"
              strokeDasharray="2 4"
              strokeWidth={1}
            />
          ))}

          {/* Liquid, clipped to the tank housing */}
          <g clipPath={`url(#${clipId})`}>
            <motion.rect
              x={0}
              width={width}
              y={waterY}
              height={height}
              fill={`url(#${gradId})`}
            />
            <motion.g style={{ x: rippleX }}>
              <motion.path
                d={wavePathBack}
                style={{ y: useTransform(waterY, (y) => y - 12) }}
                fill="none"
                stroke={isLow ? "#fda4af" : "#67e8f9"}
                strokeOpacity={0.35}
                strokeWidth={2}
              />
              <motion.path
                d={wavePathFront}
                style={{ y: useTransform(waterY, (y) => y - 6) }}
                fill="none"
                stroke={isLow ? "#fecdd3" : "#a5f3fc"}
                strokeOpacity={0.55}
                strokeWidth={2}
              />
            </motion.g>
          </g>

          {/* Outer housing stroke on top for a clean edge */}
          <rect
            x={2}
            y={2}
            width={width - 4}
            height={height - 4}
            rx={20}
            fill="none"
            stroke="#334862"
            strokeWidth={1.5}
          />
        </svg>

        {/* Numeric readout overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
          <motion.span className="font-mono text-3xl font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            {displayValue}
          </motion.span>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-300/80">
            {showLiters ? "of " + safeCapacity.toLocaleString() + " L capacity" : "tap for liters"}
          </span>
        </div>

        {isLow && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ repeat: Infinity, repeatType: "reverse", duration: 1 }}
            className="pointer-events-none absolute top-3 right-3 flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-1 text-[10px] font-mono uppercase tracking-wide text-rose-300 ring-1 ring-rose-500/40"
          >
            <AlertTriangle size={11} />
            Low
          </motion.div>
        )}
      </div>
    </div>
  );
}
