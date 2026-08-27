"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import type { AllocationResult } from "@/app/types";

interface ExplainModalProps {
  isOpen: boolean;
  onClose: () => void;
  zone: AllocationResult | null;
  explanation: string | null;
  isLoading: boolean;
  source: "gemini" | "fallback" | null;
}

const TYPE_SPEED_MS = 14;

function statusColor(ratio: number) {
  if (ratio >= 0.85) return "text-emerald-400 bg-emerald-500/10 ring-emerald-500/30";
  if (ratio >= 0.7) return "text-amber-400 bg-amber-500/10 ring-amber-500/30";
  return "text-rose-400 bg-rose-500/10 ring-rose-500/30";
}

export default function ExplainModal({
  isOpen,
  onClose,
  zone,
  explanation,
  isLoading,
  source,
}: ExplainModalProps) {
  const [typedText, setTypedText] = useState("");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setTypedText("");

    if (!explanation || isLoading) return;

    let i = 0;
    intervalRef.current = setInterval(() => {
      i += 1;
      setTypedText(explanation.slice(0, i));
      if (i >= explanation.length && intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }, TYPE_SPEED_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [explanation, isLoading]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-cyan-500/30 bg-[#0d1826] shadow-[0_0_60px_-15px_rgba(34,211,238,0.4)]"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-white/10 px-5 py-4 bg-slate-900/60">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                  <Sparkles size={13} />
                  AI Explainability
                </div>
                <h2 className="mt-1 text-lg font-bold text-white">{zone?.name ?? "—"}</h2>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Zone Metadata Badges */}
            {zone && (
              <div className="flex flex-wrap gap-2 px-5 pt-4">
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-mono text-slate-300 ring-1 ring-white/10">
                  Priority P{zone.priority_level}/5
                </span>
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-mono text-slate-300 ring-1 ring-white/10">
                  Essential: {(zone.minimum_essential / 1000).toFixed(1)}k L
                </span>
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-mono text-cyan-300 ring-1 ring-cyan-500/30">
                  {Math.round(zone.allocated_amount).toLocaleString()} L allocated
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-mono ring-1 font-bold ${statusColor(
                    zone.fulfillment_ratio
                  )}`}
                >
                  {Math.round(zone.fulfillment_ratio * 100)}% fulfilled
                </span>
              </div>
            )}

            {/* Explanation Body */}
            <div className="px-5 py-5">
              <div className="min-h-[100px] rounded-xl border border-slate-700/60 bg-black/30 p-4 font-mono text-sm leading-relaxed text-slate-200">
                {isLoading ? (
                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-cyan-400"
                          animate={{ opacity: [0.2, 1, 0.2] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </span>
                    Analyzing algorithmic allocation rationale with Gemini...
                  </div>
                ) : (
                  <p>
                    {typedText}
                    {typedText.length < (explanation?.length ?? 0) && (
                      <span className="ml-0.5 inline-block h-4 w-[7px] translate-y-0.5 animate-pulse bg-cyan-400" />
                    )}
                  </p>
                )}
              </div>
              {!isLoading && source && (
                <p className="mt-2 text-right text-[10px] font-mono uppercase tracking-wider text-slate-500">
                  {source === "gemini" ? "✨ Generated by Google Gemini 2.5 Flash" : "Deterministic algorithmic rationale"}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
