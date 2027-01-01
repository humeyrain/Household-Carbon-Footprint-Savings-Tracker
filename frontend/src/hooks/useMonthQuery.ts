import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { isCalendarMonth } from "../utils/period";

export function useMonthQuery(current: string, allowFuture = false) {
  const [params, setParams] = useSearchParams();
  const value = params.get("month") ?? current;
  const month =
    value === "" || (isCalendarMonth(value) && (allowFuture || value <= current)) ? value : current;
  useEffect(() => {
    if (month !== value) {
      const query = new URLSearchParams(params);
      query.set("month", month);
      setParams(query, { replace: true, preventScrollReset: true });
    }
  }, [month, value, params, setParams]);
  function setMonth(next: string) {
    const query = new URLSearchParams(params);
    query.set("month", next);
    setParams(query, { replace: true, preventScrollReset: true });
  }
  return [month, setMonth] as const;
}
