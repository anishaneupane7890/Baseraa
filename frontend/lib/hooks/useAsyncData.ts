"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PaginatedResult } from "@/lib/types";

export interface UseAsyncDataOptions<T> {
  fetcher: () => Promise<T>;
  enabled?: boolean;
  errorMessage?: string;
}

export interface UseAsyncDataState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useAsyncData<T>({
  fetcher,
  enabled = true,
  errorMessage = "Failed to load data.",
}: UseAsyncDataOptions<T>): UseAsyncDataState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const reqId = ++requestIdRef.current;
    try {
      const res = await fetcher();
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setData(res);
      setError(null);
    } catch (err) {
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : errorMessage);
    } finally {
      if (mountedRef.current && reqId === requestIdRef.current) {
        setLoaded(true);
      }
    }
  }, [enabled, fetcher, errorMessage]);

  useEffect(() => {
    if (!enabled) return;
    const reqId = ++requestIdRef.current;
    let active = true;
    fetcher()
      .then((res) => {
        if (!active || reqId !== requestIdRef.current) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active || reqId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : errorMessage);
      })
      .finally(() => {
        if (active && reqId === requestIdRef.current) {
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [enabled, fetcher, errorMessage]);

  return {
    data,
    loading: enabled && !loaded,
    error,
    reload,
    setData,
  };
}

export interface UsePaginatedDataOptions<T> {
  fetcher: (page: number) => Promise<PaginatedResult<T>>;
  filterKey?: string;
  enabled?: boolean;
  errorMessage?: string;
}

export interface UsePaginatedDataState<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  fetching: boolean;
  error: string | null;
  setPage: (nextPage: number) => void;
  reload: () => Promise<void>;
}

export function usePaginatedData<T>({
  fetcher,
  filterKey = "",
  enabled = true,
  errorMessage = "Failed to load data.",
}: UsePaginatedDataOptions<T>): UsePaginatedDataState<T> {
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedResult<T> | null>(null);
  const [loadedSig, setLoadedSig] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    if (page !== 1) setPage(1);
  }

  const effectivePage = prevFilterKey !== filterKey ? 1 : page;
  const sig = `${filterKey}:${effectivePage}`;

  const runFetch = useCallback(
    async (targetPage: number, targetSig: string) => {
      const reqId = ++requestIdRef.current;
      try {
        const res = await fetcher(targetPage);
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setData(res);
        setError(null);
        // Clamp page down if deletions reduced totalPages (including to 0) below current page.
        const maxPage = Math.max(1, res.totalPages);
        if (targetPage > maxPage) {
          setPage(maxPage);
        }
      } catch (err) {
        if (!mountedRef.current || reqId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : errorMessage);
      } finally {
        if (mountedRef.current && reqId === requestIdRef.current) {
          setLoadedSig(targetSig);
        }
      }
    },
    [fetcher, errorMessage],
  );

  useEffect(() => {
    if (!enabled) return;
    const reqId = ++requestIdRef.current;
    let active = true;
    fetcher(effectivePage)
      .then((res) => {
        if (!active || reqId !== requestIdRef.current) return;
        setData(res);
        setError(null);
        const maxPage = Math.max(1, res.totalPages);
        if (effectivePage > maxPage) {
          setPage(maxPage);
        }
      })
      .catch((err) => {
        if (!active || reqId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : errorMessage);
      })
      .finally(() => {
        if (active && reqId === requestIdRef.current) {
          setLoadedSig(sig);
        }
      });
    return () => {
      active = false;
    };
  }, [enabled, effectivePage, sig, fetcher, errorMessage]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    await runFetch(effectivePage, sig);
  }, [enabled, effectivePage, sig, runFetch]);

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: effectivePage,
    totalPages: data?.totalPages ?? 1,
    loading: enabled && loadedSig === "",
    fetching: enabled && loadedSig !== sig,
    error,
    setPage,
    reload,
  };
}
