"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  Save,
  Sliders,
  MapPin,
  HelpCircle,
  AlertCircle,
} from "lucide-react";
import type { WaterSupply, Area } from "@/app/types";

interface CustomInputModalProps {
  initialSupply: WaterSupply;
  initialAreas: Area[];
  isOpen: boolean;
  onClose: () => void;
  onSaveAndRun: (payload: { water_supply: WaterSupply; areas: Area[] }) => void;
}

export default function CustomInputModal({
  initialSupply,
  initialAreas,
  isOpen,
  onClose,
  onSaveAndRun,
}: CustomInputModalProps) {
  const [activeTab, setActiveTab] = useState<"supply" | "areas">("supply");
  const [supply, setSupply] = useState<WaterSupply>(initialSupply);
  const [areas, setAreas] = useState<Area[]>(initialAreas);
  const [error, setError] = useState<string | null>(null);

  // Sync with props when opened
  useEffect(() => {
    if (isOpen) {
      setSupply(initialSupply);
      setAreas(initialAreas);
      setError(null);
    }
  }, [isOpen, initialSupply, initialAreas]);

  if (!isOpen) return null;

  /* ── Supply Handlers ─────────────────────────────────────── */

  const handleSupplyChange = (
    field: keyof WaterSupply,
    value: string | number
  ) => {
    setSupply((prev) => ({
      ...prev,
      [field]: typeof value === "string" && field !== "distribution_schedule"
        ? Number(value) || 0
        : value,
    }));
  };

  /* ── Area Handlers ───────────────────────────────────────── */

  const handleAreaChange = (
    index: number,
    field: keyof Area,
    value: unknown
  ) => {
    setAreas((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        [field]: value,
      };
      return copy;
    });
  };

  const handleAddArea = () => {
    const newId = `custom_${Date.now().toString().slice(-4)}`;
    const newArea: Area = {
      area_id: newId,
      name: `Custom Zone ${areas.length + 1}`,
      number_of_households: 1000,
      population: 4500,
      priority_level: 3,
      minimum_required_quantity: 15000,
      previous_consumption: 22000,
      average_consumption: 25000,
      seasonal_demand: 1.1,
      lat: 11.002 + (Math.random() - 0.5) * 0.04,
      lng: 77.567 + (Math.random() - 0.5) * 0.04,
    };
    setAreas((prev) => [...prev, newArea]);
  };

  const handleDeleteArea = (index: number) => {
    if (areas.length <= 1) {
      setError("You must have at least one zone.");
      return;
    }
    setAreas((prev) => prev.filter((_, i) => i !== index));
  };

  /* ── Submit Handler ──────────────────────────────────────── */

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (areas.length === 0) {
      setError("Please configure at least one zone.");
      return;
    }
    if (supply.daily_available_supply <= 0) {
      setError("Daily available supply must be greater than 0.");
      return;
    }
    if (supply.current_tank_level > supply.tank_capacity) {
      setError("Current tank level cannot exceed total tank capacity.");
      return;
    }

    onSaveAndRun({
      water_supply: supply,
      areas: areas,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content p-0 max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ─────────────────────────────────────────── */}
        <div className="px-6 py-4 border-b border-slate-700/60 bg-slate-900/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Custom Input & Scenario Management
              </h2>
              <p className="text-xs text-slate-400">
                Configure water supply infrastructure & distribution zones
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Tabs ───────────────────────────────────────────── */}
        <div className="flex border-b border-slate-800 bg-slate-900/40 px-6 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab("supply")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wide rounded-t-lg transition-all border-b-2 ${
              activeTab === "supply"
                ? "border-cyan-400 text-cyan-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Water Supply Configuration
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("areas")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wide rounded-t-lg transition-all border-b-2 ${
              activeTab === "areas"
                ? "border-cyan-400 text-cyan-400 bg-slate-800/60"
                : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Area Management ({areas.length} Zones)
          </button>
        </div>

        {/* ── Error Banner ───────────────────────────────────── */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ── Body ───────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === "supply" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Tank Capacity */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    Tank Capacity (Liters)
                    <span className="text-[10px] text-slate-500 font-normal">
                      Max storage
                    </span>
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    value={supply.tank_capacity}
                    onChange={(e) =>
                      handleSupplyChange("tank_capacity", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/60 text-slate-100 text-sm font-mono focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Current Tank Level */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    Current Tank Level (Liters)
                    <span className="text-[10px] text-slate-500 font-normal">
                      Storage currently held
                    </span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={supply.current_tank_level}
                    onChange={(e) =>
                      handleSupplyChange("current_tank_level", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/60 text-slate-100 text-sm font-mono focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Daily Available Supply */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    Daily Available Supply (Liters)
                    <span className="text-[10px] text-cyan-400 font-normal">
                      Water for today&apos;s run
                    </span>
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={5000}
                    value={supply.daily_available_supply}
                    onChange={(e) =>
                      handleSupplyChange("daily_available_supply", e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-cyan-500/40 text-cyan-300 text-sm font-mono font-bold focus:border-cyan-400 focus:outline-none shadow-[0_0_12px_rgba(34,211,238,0.1)]"
                  />
                </div>

                {/* Distribution Schedule */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    Distribution Schedule (Text)
                    <span className="text-[10px] text-slate-500 font-normal">
                      Operating hours
                    </span>
                  </label>
                  <input
                    type="text"
                    value={
                      supply.distribution_schedule ??
                      "Daily 05:30 - 09:30 & 16:30 - 18:30"
                    }
                    onChange={(e) =>
                      handleSupplyChange("distribution_schedule", e.target.value)
                    }
                    placeholder="e.g. Daily 06:00 - 10:00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/60 text-slate-100 text-sm focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Tank Level Progress Visualization */}
              <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>Tank Fill Status</span>
                  <span>
                    {(
                      (supply.current_tank_level / (supply.tank_capacity || 1)) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all"
                    style={{
                      width: `${Math.min(
                        (supply.current_tank_level /
                          (supply.tank_capacity || 1)) *
                          100,
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "areas" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-slate-400">
                  Configure demographic, consumption, priority, and geospatial
                  parameters for each zone.
                </p>
                <button
                  type="button"
                  onClick={handleAddArea}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25 text-xs font-semibold transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Custom Zone
                </button>
              </div>

              {/* Zones List */}
              <div className="space-y-3">
                {areas.map((area, idx) => (
                  <div
                    key={area.area_id || idx}
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-3 relative group hover:border-slate-600 transition-all"
                  >
                    {/* Top Row: ID, Name, Priority, Delete */}
                    <div className="flex flex-wrap items-center gap-3 justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                        <input
                          type="text"
                          value={area.area_id}
                          onChange={(e) =>
                            handleAreaChange(idx, "area_id", e.target.value)
                          }
                          placeholder="ID"
                          className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs font-mono text-cyan-400 font-bold focus:border-cyan-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={area.name}
                          onChange={(e) =>
                            handleAreaChange(idx, "name", e.target.value)
                          }
                          placeholder="Zone Name"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs font-bold text-slate-100 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Priority dropdown */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">
                            Priority:
                          </span>
                          <select
                            value={area.priority_level}
                            onChange={(e) =>
                              handleAreaChange(
                                idx,
                                "priority_level",
                                Number(e.target.value)
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 focus:border-cyan-400 focus:outline-none cursor-pointer"
                          >
                            <option value={1}>P1 — Low</option>
                            <option value={2}>P2 — Standard</option>
                            <option value={3}>P3 — Medium</option>
                            <option value={4}>P4 — High</option>
                            <option value={5}>P5 — Critical (Hospital)</option>
                          </select>
                        </div>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDeleteArea(idx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Delete Zone"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Numerical Data Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                      {/* Households */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-medium">
                          Households
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={area.number_of_households}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "number_of_households",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-200 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Population */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-medium">
                          Population
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={area.population}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "population",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-200 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Minimum Required Qty */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-amber-400 font-medium">
                          Min Required (L)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={area.minimum_required_quantity}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "minimum_required_quantity",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-amber-500/40 font-mono text-amber-300 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Average Consumption */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-cyan-400 font-medium">
                          Avg Consumption (L)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={area.average_consumption}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "average_consumption",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-cyan-500/40 font-mono text-cyan-300 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Previous Consumption & Missing Checkbox */}
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] text-slate-400 font-medium">
                            Prev Cons (L)
                          </label>
                          <label className="flex items-center gap-1 text-[9px] text-slate-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={area.previous_consumption === null}
                              onChange={(e) =>
                                handleAreaChange(
                                  idx,
                                  "previous_consumption",
                                  e.target.checked ? null : 20000
                                )
                              }
                              className="w-3 h-3 rounded bg-slate-800 border-slate-700"
                            />
                            Missing
                          </label>
                        </div>
                        <input
                          type="number"
                          disabled={area.previous_consumption === null}
                          value={
                            area.previous_consumption === null
                              ? ""
                              : area.previous_consumption
                          }
                          placeholder={
                            area.previous_consumption === null ? "Missing" : ""
                          }
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "previous_consumption",
                              e.target.value === ""
                                ? null
                                : Number(e.target.value)
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-200 focus:border-cyan-400 focus:outline-none disabled:opacity-40"
                        />
                      </div>

                      {/* Seasonal Demand Multiplier */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-medium">
                          Seasonal Factor
                        </label>
                        <input
                          type="number"
                          min={0.1}
                          max={3.0}
                          step={0.05}
                          value={area.seasonal_demand}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "seasonal_demand",
                              Number(e.target.value) || 1.0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-200 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Latitude */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-medium">
                          Latitude
                        </label>
                        <input
                          type="number"
                          step={0.0001}
                          value={area.lat}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "lat",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-300 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      {/* Longitude */}
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-400 font-medium">
                          Longitude
                        </label>
                        <input
                          type="number"
                          step={0.0001}
                          value={area.lng}
                          onChange={(e) =>
                            handleAreaChange(
                              idx,
                              "lng",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 font-mono text-slate-300 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ─────────────────────────────────────────── */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <HelpCircle className="w-4 h-4" />
            <span>Changes will immediately update the map, KPIs & algorithm</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold tracking-wide shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save & Run Allocation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
