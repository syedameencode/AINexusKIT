/* ──────────────────────────────────────────────────────────────
   AlertsAndHistory.tsx
   Requirement 6 (Generate Alerts) & Requirement 7 (Distribution History)
   Sliding Drawer & Tabbed Panel for Municipal Operations & Compliance
   ─────────────────────────────────────────────────────────────── */
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  History,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Trash2,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Clock,
  CheckCircle2,
  X,
  ExternalLink,
  Layers,
  Sparkles,
} from "lucide-react";

import { api } from "@/app/api-client";
import { motion, AnimatePresence } from "framer-motion";
import type {
  StructuredAlert,
  HistoryRecord,
  SystemMetrics,
  AllocationResult,
} from "@/app/types";

interface AlertsAndHistoryProps {
  systemMetrics: SystemMetrics | null;
  allocations: AllocationResult[];
  isOpen?: boolean;
  onClose?: () => void;
  onSelectHistoricalRun?: (record: HistoryRecord) => void;
}

export default function AlertsAndHistory({
  systemMetrics,
  allocations,
  isOpen = false,
  onClose,
  onSelectHistoricalRun,
}: AlertsAndHistoryProps) {
  const [activeTab, setActiveTab] = useState<"alerts" | "history">("alerts");
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Filter state for alerts
  const [alertSeverityFilter, setAlertSeverityFilter] = useState<
    "ALL" | "CRITICAL" | "WARNING" | "INFO"
  >("ALL");
  const [expandedAlerts, setExpandedAlerts] = useState<Set<string>>(new Set());
  const [expandedRuns, setExpandedRuns] = useState<Set<string>>(new Set());
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  // Fetch history from backend
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const records = await api.getHistory();
      setHistoryRecords(records);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load distribution history"
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, systemMetrics]);

  // Derive active structured alerts (from backend systemMetrics or synthesized fallback)
  const structuredAlerts: StructuredAlert[] = useMemo(() => {
    if (systemMetrics?.structured_alerts && systemMetrics.structured_alerts.length > 0) {
      return systemMetrics.structured_alerts;
    }

    // Synthesize structured alerts if only string alerts exist
    const list: StructuredAlert[] = [];
    const now = new Date().toISOString();

    if (systemMetrics?.mode === "EMERGENCY_SHORTAGE") {
      list.push({
        id: "alert-emerg-shortage",
        severity: "CRITICAL",
        title: "Emergency Shortage Mode Active",
        message: `Total supply (${systemMetrics.total_supply.toLocaleString()} L) is insufficient to meet aggregate essential needs (${systemMetrics.total_essential.toLocaleString()} L). Priority-weighted emergency rationing is enforced.`,
        zone_name: null,
        timestamp: now,
        recommended_action:
          "Activate municipal emergency tanker dispatch. Contact regional reservoir authority for immediate pipeline diversion.",
      });
    }

    allocations.forEach((z) => {
      const ratio = z.fulfillment_ratio;
      if (ratio < 0.7) {
        list.push({
          id: `alert-low-${z.area_id}`,
          severity: "WARNING",
          title: `Low Fulfillment: ${z.name}`,
          message: `Zone ${z.name} (Priority P${z.priority_level}) is receiving only ${(ratio * 100).toFixed(1)}% of forecasted demand (${z.allocated_amount.toLocaleString()} L of ${z.expected_demand.toLocaleString()} L).`,
          zone_name: z.name,
          timestamp: now,
          recommended_action: `Deploy supplementary mobile water tankers to ${z.name}. Review if priority level P${z.priority_level} should be elevated.`,
        });
      }
      if (z.allocated_amount < z.minimum_essential) {
        list.push({
          id: `alert-cut-${z.area_id}`,
          severity: "CRITICAL",
          title: `Emergency Cut Below Essential: ${z.name}`,
          message: `Zone ${z.name} allocation (${z.allocated_amount.toLocaleString()} L) is below the minimum essential survival floor of ${z.minimum_essential.toLocaleString()} L.`,
          zone_name: z.name,
          timestamp: now,
          recommended_action: `Immediate priority dispatch required. Divert emergency reserves to safeguard basic drinking/sanitation needs in ${z.name}.`,
        });
      }
    });

    return list;
  }, [systemMetrics, allocations]);

  // Counts
  const criticalCount = structuredAlerts.filter(
    (a) => a.severity === "CRITICAL" && !dismissedAlerts.has(a.id)
  ).length;
  const warningCount = structuredAlerts.filter(
    (a) => a.severity === "WARNING" && !dismissedAlerts.has(a.id)
  ).length;
  const infoCount = structuredAlerts.filter(
    (a) => a.severity === "INFO" && !dismissedAlerts.has(a.id)
  ).length;
  const totalActiveAlerts = structuredAlerts.filter(
    (a) => !dismissedAlerts.has(a.id)
  ).length;

  const filteredAlerts = structuredAlerts.filter((a) => {
    if (dismissedAlerts.has(a.id)) return false;
    if (alertSeverityFilter === "ALL") return true;
    return a.severity === alertSeverityFilter;
  });

  // Toggle alert card expand
  const toggleAlertExpand = (id: string) => {
    setExpandedAlerts((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Toggle history run expand
  const toggleRunExpand = (runId: string) => {
    setExpandedRuns((prev) => {
      const next = new Set(prev);
      if (next.has(runId)) next.delete(runId);
      else next.add(runId);
      return next;
    });
  };

  // Clear history handler
  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to reset all historical simulation logs?")) {
      return;
    }
    try {
      await api.clearHistory();
      setHistoryRecords([]);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to clear history");
    }
  };

  // Export CSV handler
  const handleExportCSV = () => {
    if (!historyRecords.length) {
      alert("No history records to export.");
      return;
    }

    const headers = [
      "Run ID",
      "Timestamp (UTC)",
      "Scenario Name",
      "Operating Mode",
      "Total Supply (L)",
      "Total Demand (L)",
      "Total Allocated (L)",
      "Total Essential (L)",
      "Jain's Fairness Index (%)",
      "Alerts Count",
    ];

    const rows = historyRecords.map((r) => [
      r.run_id,
      r.timestamp,
      `"${r.scenario_name}"`,
      r.mode,
      r.total_supply,
      r.total_demand,
      r.total_allocated,
      r.total_essential,
      r.jains_fairness_index.toFixed(2),
      r.alerts_count,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `aquafair_distribution_ledger_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export JSON handler
  const handleExportJSON = () => {
    if (!historyRecords.length) {
      alert("No history records to export.");
      return;
    }

    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(historyRecords, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute(
      "download",
      `aquafair_audit_log_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="glass-card overflow-hidden border border-slate-700/60 shadow-xl">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="border-b border-slate-800/80 bg-slate-900/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 via-cyan-500/15 to-purple-500/20 border border-slate-700/50">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold tracking-tight text-slate-200">
                Municipal Operations &amp; Compliance Center
              </h2>
              {criticalCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse">
                  {criticalCount} CRITICAL
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Requirement 6 (Active Alerts) &amp; Requirement 7 (Distribution History Ledger)
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/60 border border-slate-800">
          <button
            onClick={() => setActiveTab("alerts")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "alerts"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Active Alerts
            {totalActiveAlerts > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  criticalCount > 0
                    ? "bg-red-500 text-white"
                    : "bg-amber-500/30 text-amber-300"
                }`}
              >
                {totalActiveAlerts}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "history"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow-[0_0_12px_rgba(34,211,238,0.15)]"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Distribution Ledger
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-800 text-cyan-400">
              {historyRecords.length}
            </span>
          </button>
        </div>
      </div>

      {/* ── Tab Content ────────────────────────────────────────── */}
      <div className="p-5">
        {activeTab === "alerts" ? (
          /* ── TAB 1: ACTIVE SYSTEM ALERTS ──────────────────────── */
          <div className="space-y-4">
            {/* Filter bar & Quick Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">Filter:</span>
                {(
                  [
                    { key: "ALL", label: `All (${totalActiveAlerts})` },
                    { key: "CRITICAL", label: `🔴 Critical (${criticalCount})` },
                    { key: "WARNING", label: `🟡 Warning (${warningCount})` },
                    { key: "INFO", label: `ℹ️ Info (${infoCount})` },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setAlertSeverityFilter(key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                      alertSeverityFilter === key
                        ? "bg-slate-700 text-white border-slate-600 shadow-sm"
                        : "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {dismissedAlerts.size > 0 && (
                <button
                  onClick={() => setDismissedAlerts(new Set())}
                  className="text-xs text-slate-400 hover:text-cyan-300 underline cursor-pointer"
                >
                  Restore dismissed ({dismissedAlerts.size})
                </button>
              )}
            </div>

            {/* Alert Cards List */}
            {filteredAlerts.length === 0 ? (
              <div className="py-10 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-70" />
                <p className="text-xs font-semibold text-slate-400">
                  No active system alerts for the selected criteria.
                </p>
                <p className="text-[11px] text-slate-500">
                  Water distribution is operating smoothly without emergency cuts or deficits.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence initial={false} mode="popLayout">
                  {filteredAlerts.map((alert) => {
                    const isExpanded = expandedAlerts.has(alert.id);
                    const isCrit = alert.severity === "CRITICAL";
                    const isWarn = alert.severity === "WARNING";

                    const badgeColor = isCrit
                      ? "bg-red-500/15 text-red-400 border-red-500/30"
                      : isWarn
                      ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      : "bg-cyan-500/15 text-cyan-400 border-cyan-500/30";

                    const cardBorder = isCrit
                      ? "border-red-500/30 hover:border-red-500/50 bg-red-950/10"
                      : isWarn
                      ? "border-amber-500/30 hover:border-amber-500/50 bg-amber-950/10"
                      : "border-cyan-500/20 hover:border-cyan-500/40 bg-cyan-950/10";

                    return (
                      <motion.div
                        layout
                        key={alert.id}
                        initial={{ opacity: 0, x: 40, scale: 0.96 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -35, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 350, damping: 25 }}
                        className={`rounded-xl border p-4 transition-all duration-200 ${cardBorder}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="mt-0.5 shrink-0">
                              {isCrit ? (
                                <AlertOctagon className="w-5 h-5 text-red-400" />
                              ) : isWarn ? (
                                <AlertTriangle className="w-5 h-5 text-amber-400" />
                              ) : (
                                <Info className="w-5 h-5 text-cyan-400" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${badgeColor}`}
                                >
                                  {alert.severity}
                                </span>
                                <h3 className="text-xs font-bold text-slate-200">
                                  {alert.title}
                                </h3>
                                {alert.zone_name && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                                    📍 {alert.zone_name}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-slate-300 leading-relaxed">
                                {alert.message}
                              </p>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => toggleAlertExpand(alert.id)}
                              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                              title="Toggle Recommendation"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                setDismissedAlerts((prev) => new Set(prev).add(alert.id))
                              }
                              className="p-1 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                              title="Dismiss Alert"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Recommended Municipal Action Callout */}
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-3.5 pt-3 border-t border-slate-800/80 space-y-2"
                          >
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              <span>Recommended Municipal Engineering Action:</span>
                            </div>
                            <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-800 text-xs text-slate-300 font-mono leading-relaxed">
                              {alert.recommended_action}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                              <span>Alert ID: {alert.id}</span>
                              <span>Timestamp: {new Date(alert.timestamp).toLocaleTimeString()}</span>
                            </div>
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        ) : (
          /* ── TAB 2: DISTRIBUTION HISTORY LEDGER ────────────────── */
          <div className="space-y-4">
            {/* Action Bar: Export & Reset */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/60">
              <div>
                <h3 className="text-xs font-bold text-slate-200">
                  Historical Distribution Audit Ledger
                </h3>
                <p className="text-[10px] text-slate-400">
                  Every optimization run is immutably timestamped for regulatory compliance
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Refresh */}
                <button
                  onClick={fetchHistory}
                  disabled={loadingHistory}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 font-semibold transition-all cursor-pointer"
                  title="Refresh Logs"
                >
                  <RotateCcw
                    className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>

                {/* Export CSV */}
                <button
                  onClick={handleExportCSV}
                  disabled={historyRecords.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs text-emerald-300 font-bold transition-all cursor-pointer disabled:opacity-50"
                  title="Export CSV for municipal reporting"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Export CSV
                </button>

                {/* Export JSON */}
                <button
                  onClick={handleExportJSON}
                  disabled={historyRecords.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs text-cyan-300 font-bold transition-all cursor-pointer disabled:opacity-50"
                  title="Export full JSON audit trail"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export JSON
                </button>

                {/* Reset History */}
                <button
                  onClick={handleClearHistory}
                  disabled={historyRecords.length === 0}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-xs text-red-400 font-semibold transition-all cursor-pointer disabled:opacity-50"
                  title="Clear Historical Logs for Demo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>

            {/* Error or Loading */}
            {historyError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                {historyError}
              </div>
            )}

            {historyRecords.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <History className="w-8 h-8 text-cyan-400 mx-auto opacity-50" />
                <p className="text-xs font-semibold text-slate-300">
                  No distribution runs recorded yet.
                </p>
                <p className="text-[11px] text-slate-500">
                  Adjust the supply slider or run a scenario to create historical snapshots.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {historyRecords
                  .slice()
                  .reverse()
                  .map((record, index) => {
                    const isExpanded = expandedRuns.has(record.run_id);
                    const date = new Date(record.timestamp);
                    const formattedTime = date.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    });
                    const formattedDate = date.toLocaleDateString();
                    const isEmergency = record.mode === "EMERGENCY_SHORTAGE";

                    const fairnessScore = record.jains_fairness_index;
                    const fairnessColor =
                      fairnessScore >= 90
                        ? "text-emerald-400"
                        : fairnessScore >= 75
                        ? "text-cyan-400"
                        : "text-amber-400";

                    return (
                      <div
                        key={record.run_id}
                        className="rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900/90 transition-all p-4 space-y-3"
                      >
                        {/* Run summary line */}
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-mono font-bold">
                              #{historyRecords.length - index}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-200 truncate">
                                  {record.scenario_name || "Standard Run"}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase border ${
                                    isEmergency
                                      ? "bg-red-500/15 text-red-400 border-red-500/30"
                                      : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                  }`}
                                >
                                  {record.mode}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                                <Clock className="w-3 h-3 text-slate-600" />
                                <span>
                                  {formattedDate} {formattedTime}
                                </span>
                                <span>• ID: {record.run_id}</span>
                              </div>
                            </div>
                          </div>

                          {/* Key Run Metrics */}
                          <div className="flex items-center gap-4 text-xs font-mono">
                            <div>
                              <span className="text-[10px] text-slate-500 block">Supply</span>
                              <span className="font-bold text-cyan-400">
                                {(record.total_supply / 1000).toFixed(0)}k L
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-slate-500 block">Allocated</span>
                              <span className="font-bold text-slate-200">
                                {(record.total_allocated / 1000).toFixed(0)}k L
                              </span>
                            </div>

                            <div>
                              <span className="text-[10px] text-slate-500 block">Jain&apos;s Fairness</span>
                              <span className={`font-extrabold ${fairnessColor}`}>
                                {fairnessScore.toFixed(1)}%
                              </span>
                            </div>

                            <button
                              onClick={() => toggleRunExpand(record.run_id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 font-semibold transition-colors cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide Zones" : "Zone Snapshot"}</span>
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Per-Zone Allocation Snapshot */}
                        {isExpanded && record.allocations_snapshot && (
                          <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                              <span>Per-Zone Allocation Snapshot ({record.allocations_snapshot.length} Zones):</span>
                              {record.structured_alerts && record.structured_alerts.length > 0 && (
                                <span className="text-amber-400 font-mono text-[10px]">
                                  ⚠ {record.structured_alerts.length} alerts logged during run
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
                              {record.allocations_snapshot.map((z) => {
                                const isCut = z.allocated_amount < z.minimum_essential;
                                const fulfillPct = (z.fulfillment_ratio * 100).toFixed(0);

                                return (
                                  <div
                                    key={z.area_id}
                                    className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                      isCut
                                        ? "bg-red-950/20 border-red-500/30"
                                        : "bg-slate-950/40 border-slate-800"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-slate-200 truncate text-[11px]">
                                        {z.name}
                                      </span>
                                      <span className="text-[9px] font-mono text-cyan-400">
                                        P{z.priority_level}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                                      <span>Alloc:</span>
                                      <span className="text-slate-200 font-bold">
                                        {Math.round(z.allocated_amount).toLocaleString()} L
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                                      <span>Demand:</span>
                                      <span>{Math.round(z.expected_demand).toLocaleString()} L</span>
                                    </div>

                                    <div className="flex items-center justify-between text-[10px] font-semibold pt-1 border-t border-slate-800/60">
                                      <span className="text-slate-400">Fulfillment:</span>
                                      <span
                                        className={
                                          Number(fulfillPct) >= 100
                                            ? "text-emerald-400 font-mono"
                                            : Number(fulfillPct) >= 70
                                            ? "text-cyan-400 font-mono"
                                            : "text-red-400 font-mono"
                                        }
                                      >
                                        {fulfillPct}%
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
