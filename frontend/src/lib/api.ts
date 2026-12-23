import { useCallback, useEffect, useRef, useState } from "react";
export const REFRESH_EVENT = "app:refresh";
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const ADMIN_TOKEN = import.meta.env.VITE_ADMIN_TOKEN;
if (!ADMIN_TOKEN) console.warn("VITE_ADMIN_TOKEN não definido no .env");



export function refreshAll() {
  window.dispatchEvent(new Event(REFRESH_EVENT));
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${ADMIN_TOKEN}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? err.message ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  const raw = await res.json();
  return (raw && typeof raw === "object" && "data" in raw ? raw.data : raw) as T;
}



export type Robot = {
  id: string | number;
  name: string;
  externalId: string;
  status: string;
  configuredVolume: number | string;
};

export type DashboardSummary = {
  robots: { total: number; on: number; off: number };
  signals: { total: number; pending: number };
  positions: { open: number };
};

export type Account = {
  id: string;
  broker: string;
  active: boolean;
  freeMargin: number;
  reservedMargin: number;
  usableMargin: number;
};

export function useApi<T>(path: string, intervalMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const ctrl = useRef<AbortController | null>(null);

  const refetch = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);

    try {
      const json = await request<T>(path, { signal: c.signal });
      setData(json);
      setError(null);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(e as Error);
    } finally {
      if (!c.signal.aborted) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    refetch();
    const timer = intervalMs > 0 ? setInterval(refetch, intervalMs) : undefined;
    window.addEventListener(REFRESH_EVENT, refetch);

    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener(REFRESH_EVENT, refetch);
      ctrl.current?.abort();
    };
  }, [refetch, intervalMs]);


  return { data, error, loading, refetch };
}
