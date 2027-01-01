import { expect, it } from "vitest";
import { readArchive, savedArchive } from "../../src/modules/weather/archive-preview";
import { archiveCopy } from "../../src/modules/weather/archive-copy";
it("validates all December dates and sums daily HDD", () => {
  expect(savedArchive("2026-12")).toMatchObject({
    totalHdd: "713.10",
    totalPrecipitationMm: "61.200",
    isComplete: true,
    availableDays: 31,
  });
  expect(savedArchive("2027-01")).toBeNull();
});
it("rejects missing readings, a different month and duplicate days", () => {
  const raw = structuredClone(archiveCopy.body);
  const run = () => readArchive("2026-12", raw, "", false);
  expect(() => readArchive("2027-01", raw, "", false)).toThrow();
  raw.daily.time[0] = raw.daily.time[1];
  expect(run).toThrow();
  raw.daily.time[0] = archiveCopy.body.daily.time[0];
  Object.assign(raw.daily.temperature_2m_mean, { 0: null });
  expect(run).toThrow();
});
