import { aggregate, dayRange, parseDaily } from "./weather-data";
import { getDaysInMonth } from "../../utils/calendar";
import { archiveCopy } from "./archive-copy";

// A separate, whole-month data set for display only. Never merge with ERA5 rows.
export function readArchive(month: string, raw: unknown, calculatedAt: string, saved: boolean) {
  const days = dayRange(month + "-01", month + "-" + getDaysInMonth(month));
  const result = aggregate(month, parseDaily(raw, days));
  if (!result.isComplete) throw new Error("ARCHIVE_INCOMPLETE");
  return { ...result, sourceDataset: "Best Match", calculatedAt, saved };
}
export function savedArchive(month: string) {
  if (month !== archiveCopy.month) return null;
  try {
    return readArchive(month, archiveCopy.body, archiveCopy.retrievedAt, true);
  } catch {
    return null;
  }
}
