"use client";
import { useCallback, useEffect, useRef, useState } from "react";
export function useData<T>(fn: () => Promise<T>, deps: any[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const ref = useRef(fn); ref.current = fn;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => { try { setData(await ref.current()); } catch (e) { console.error(e); } setLoading(false); }, deps);
  useEffect(() => { load(); const h = () => load(); window.addEventListener("finora:refresh", h); return () => window.removeEventListener("finora:refresh", h); }, [load]);
  return { data, loading, reload: load };
}
