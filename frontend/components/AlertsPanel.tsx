"use client";

import React from "react";
import { AlertTriangle, X } from "lucide-react";

interface AlertsPanelProps {
  alerts: string[];
}

export default function AlertsPanel({ alerts }: AlertsPanelProps) {
  const [dismissed, setDismissed] = React.useState<Set<number>>(new Set());

  if (!alerts.length) return null;

  const visible = alerts.filter((_, i) => !dismissed.has(i));
  if (!visible.length) return null;

  return (
    <div className="glass-card p-4 border-amber-500/20">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-amber-400" />
        <h2 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
          Active Alerts ({visible.length})
        </h2>
      </div>
      <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
        {alerts.map((alert, i) => {
          if (dismissed.has(i)) return null;
          return (
            <div
              key={i}
              className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-800/50 border border-slate-700/30 text-xs text-slate-300 leading-relaxed"
            >
              <span className="flex-1">{alert}</span>
              <button
                onClick={() => setDismissed((prev) => new Set(prev).add(i))}
                className="shrink-0 p-0.5 rounded hover:bg-slate-700/50 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3 text-slate-500" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
