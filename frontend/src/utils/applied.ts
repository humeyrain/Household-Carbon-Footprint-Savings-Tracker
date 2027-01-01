import type { Recommendation } from "../services/weatherAdviceApi";

function prefix(id: string) {
  return "carbon-tracker:applied:" + encodeURIComponent(id) + ":";
}
export function appliedKey(id: string, item: Recommendation) {
  return (
    prefix(id) +
    JSON.stringify([
      item.relevantPeriod,
      item.recommendationGroup,
      item.ruleSetVersion,
      item.recommendationId,
    ])
  );
}
export function readApplied(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
export function clearApplied(id: string) {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(prefix(id))) localStorage.removeItem(key);
    }
  } catch {
    /* Storage can be disabled by the browser. */
  }
}
