import { useEffect, useState } from "react";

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

  function retry() {
    setResult({ status: "loading" });
    setAttempt((value) => value + 1);
  }
  return { result, retry };
}
