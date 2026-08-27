"use client";

import React, { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

/**
 * Odometer-style rapid ticking number counter.
 * Uses framer-motion `animate()` with easeOutExpo for smooth rapid scrolling.
 * NO `key={value}` — avoids React remount flicker on every tick.
 */
export default function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.2,
  className = "",
}: AnimatedCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);
  const controlsRef = useRef<ReturnType<typeof animate> | null>(null);

  useEffect(() => {
    const from = prevValue.current;
    const to = value;
    prevValue.current = to;

    if (from === to) {
      setDisplayValue(to);
      return;
    }

    // Cancel any in-flight animation
    controlsRef.current?.stop();

    controlsRef.current = animate(from, to, {
      duration,
      ease: [0.16, 1, 0.3, 1], // easeOutExpo — fast initial tick, smooth settle
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    return () => {
      controlsRef.current?.stop();
    };
  }, [value, duration]);

  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString();

  return (
    <span className={`inline-block font-mono tabular-nums tracking-tight ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
