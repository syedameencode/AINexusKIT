/* ──────────────────────────────────────────────────────────────
   API Client — typed fetch wrappers for the FastAPI backend
   Production-hardened with 3-second timeout on every call.
   ────────────────────────────────────────────────────────────── */

import type {
  Area,
  WaterSupply,
  AllocatePayload,
  AllocateResponse,
  PresetResponse,
  ExplainResponse,
  HistoryRecord,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/** Hard timeout for all API calls (ms) */
const API_TIMEOUT_MS = 3_000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...init,
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`API ${res.status}: ${body}`);
    }
    return res.json() as Promise<T>;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(`API timeout: ${path} did not respond within ${API_TIMEOUT_MS / 1000}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  /** GET /api/zones */
  getZones: () => request<Area[]>("/api/zones"),

  /** GET /api/supply */
  getSupply: () => request<WaterSupply>("/api/supply"),

  /** GET /api/presets/kangeyam */
  getKangeyamPreset: () => request<PresetResponse>("/api/presets/kangeyam"),

  /** POST /api/allocate — supports either a simple dailySupply number or a full AllocatePayload */
  allocate: (
    supplyOrPayload: number | AllocatePayload,
    overrides?: Record<string, unknown>
  ) => {
    let body: AllocatePayload;
    if (typeof supplyOrPayload === "number") {
      body = {
        daily_available_supply: supplyOrPayload,
        custom_overrides: overrides ?? null,
      };
    } else {
      body = supplyOrPayload;
      if (overrides) {
        body.custom_overrides = overrides;
      }
    }
    return request<AllocateResponse>("/api/allocate", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  /** POST /api/explain — with built-in catch so unhandled rejections never propagate */
  explain: async (
    areaId: string,
    allocationData: Record<string, unknown>
  ): Promise<ExplainResponse> => {
    try {
      return await request<ExplainResponse>("/api/explain", {
        method: "POST",
        body: JSON.stringify({
          area_id: areaId,
          allocation_data: allocationData,
        }),
      });
    } catch {
      // Deterministic fallback — matches backend constant
      return {
        area_id: areaId,
        explanation:
          "Allocation reduced to protect essential drinking and medical baselines for priority zones during municipal deficit.",
        source: "fallback",
      };
    }
  },

  /** GET /api/history — returns the distribution runs log */
  getHistory: () => request<HistoryRecord[]>("/api/history"),

  /** POST /api/history/clear — resets historical runs for demo resets */
  clearHistory: () =>
    request<{ status: string; message: string }>("/api/history/clear", {
      method: "POST",
    }),
};

