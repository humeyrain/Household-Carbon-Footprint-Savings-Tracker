import { useCallback, useEffect, useState } from "react";

type QueryState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

export function useReportQuery<T>(loader: () => Promise<T>) {
  const [result, setResult] = useState<QueryState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void loader()
      .then((data) => {
        if (active) setResult({ status: "ready", data });
      })
      .catch((cause: unknown) => {
        if (active)
          setResult({
            status: "error",
            message: cause instanceof Error ? cause.message : "Rapor alınamadı.",
          });
      });
    return () => {
      active = false;
    };
  }, [loader, attempt]);

  const retry = useCallback(() => {
    setResult({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);
  return { result, retry };
}

// Refresh only the open panel. Retry unavailable forecasts once a minute while visible.
export function useForecastQuery<T extends { expiresAt?: string | null }>(
  loader: () => Promise<T>,
) {
  const query = useReportQuery(loader);
  const { result, retry } = query;
  useEffect(() => {
    if (result.status !== "ready") return;
    const expiry = Date.parse(result.data.expiresAt ?? "");
    const now = Date.now();
    const due = expiry > now ? expiry : now + 60000;
    const refresh = () => {
      if (!document.hidden && Date.now() >= due) retry();
    };
    const timer = window.setTimeout(refresh, due - now + 100);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [result, retry]);
  return query;
}
