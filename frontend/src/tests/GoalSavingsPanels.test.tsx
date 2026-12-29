// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { GoalPanel, SavingsPanel } from "../components/GoalSavingsPanels";
import { getGoal, getSavings, saveGoal } from "../services/goalSavingsApi";
import type { GoalReport, SavingsReport, SavingsItem } from "../services/goalSavingsApi";

vi.mock("../services/goalSavingsApi", () => ({
  getGoal: vi.fn(),
  getSavings: vi.fn(),
  saveGoal: vi.fn(),
}));
const goal: GoalReport = {
  month: "2026-12",
  targetKgCo2e: null,
  currentEstimatedEmissions: null,
  status: "NO_GOAL",
  periodStatus: "OPEN",
  consumptionCompleteness: "INCOMPLETE",
};
const resource: SavingsItem = {
  resourceType: "ELECTRICITY",
  unit: "kWh",
  status: "AVAILABLE",
  baselineType: "LIMITED_HISTORY",
  baselineMonths: ["2026-10"],
  comparisonMetric: "PER_PERSON",
  referenceValue: "20",
  currentValue: "25",
  observedReduction: "-5",
  householdObservedReduction: "-15",
  estimatedEmissionReduction: "-7.5",
  factorVersions: ["TEST_ONLY_V1"],
  limitations: [],
};
const savings: SavingsReport = {
  month: "2026-11",
  resources: [resource],
  combinedEstimatedEmissionReduction: null,
  emissionUnit: "kg CO2e",
  combinedBaselineMonths: [],
  limitations: ["COMPLETE_COMPARABLE_COMMON_BASELINE_REQUIRED"],
  explanation:
    "Gözlenen farklar önerilerin kanıtlanmış etkisi değildir. Farklı fiziksel birimler toplanmaz.",
};
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);
function showGoal(data: GoalReport) {
  vi.mocked(getGoal).mockResolvedValue(data);
  render(
    <MemoryRouter>
      <GoalPanel month={data.month} />
    </MemoryRouter>,
  );
}
describe("Goal and savings panels", () => {
  it("creates a goal in the open month and displays pending status", async () => {
    showGoal(goal);
    vi.mocked(saveGoal).mockResolvedValue({ ...goal, targetKgCo2e: "450.125", status: "PENDING" });
    const input = await screen.findByLabelText("Hedef (kg CO₂e / ay)");
    fireEvent.change(input, { target: { value: "450,125" } });
    fireEvent.click(screen.getByRole("button", { name: "Hedefi kaydet" }));
    expect(await screen.findByText("Aylık karbon hedefi kaydedildi.")).toBeTruthy();
    expect(saveGoal).toHaveBeenCalledWith("2026-12", "450.125");
    expect(screen.getByText("Değerlendirme bekliyor")).toBeTruthy();
  });
  it("rejects zero without sending a request", async () => {
    showGoal(goal);
    fireEvent.change(await screen.findByLabelText("Hedef (kg CO₂e / ay)"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hedefi kaydet" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(saveGoal).not.toHaveBeenCalled();
  });
  it("does not allow closed-month goal modification", async () => {
    showGoal({
      ...goal,
      month: "2026-11",
      periodStatus: "CLOSED",
      status: "MET",
      targetKgCo2e: "500",
      currentEstimatedEmissions: "400",
      consumptionCompleteness: "COMPLETE",
    });
    expect(await screen.findByText("Hedef karşılandı")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hedefi kaydet" })).toBeNull();
  });
  it("links to household setup when monthly context is missing", async () => {
    showGoal({ ...goal, consumptionCompleteness: "MISSING_CONTEXT" });
    const link = await screen.findByRole("link", { name: "Aylık hane profilini oluştur" });
    expect(link.getAttribute("href")).toBe("/household?month=2026-12");
    expect(screen.queryByRole("button", { name: "Hedefi kaydet" })).toBeNull();
  });
  it("displays incomplete month and a pending result despite a target", async () => {
    showGoal({ ...goal, targetKgCo2e: "450", status: "PENDING" });
    expect(await screen.findByText("Değerlendirme bekliyor")).toBeTruthy();
    expect(
      screen.getByText("Tüketim kayıtları eksik; eksik değerler sıfır kabul edilmez."),
    ).toBeTruthy();
  });
  it("shows increases as increases and warns about test factors", async () => {
    vi.mocked(getSavings).mockResolvedValue(savings);
    render(
      <MemoryRouter>
        <SavingsPanel month="2026-11" />
      </MemoryRouter>,
    );
    expect(await screen.findByText("5 kWh / kişi artış")).toBeTruthy();
    expect(screen.getByText("7,50 kg CO₂e artış")).toBeTruthy();
    expect(
      screen.getByText(
        "Test amaçlı emisyon katsayıları kullanılıyor. Bu sonuç gerçek emisyon raporu değildir.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Hesaplanamadı")).toBeTruthy();
  });
  it("shows only a server-approved combined emissions reduction", async () => {
    vi.mocked(getSavings).mockResolvedValue({
      ...savings,
      resources: [],
      combinedEstimatedEmissionReduction: "50.00",
      combinedBaselineMonths: ["2026-10"],
      limitations: [],
    });
    render(
      <MemoryRouter>
        <SavingsPanel month="2026-11" />
      </MemoryRouter>,
    );
    expect(await screen.findByText("50,00 kg CO₂e azalış")).toBeTruthy();
    expect(screen.getByText("Ortak referans: 2026-10")).toBeTruthy();
  });
});

it.each([
  ["OVER", "Sınır 0,01 kg CO₂e’den az aşıldı"],
  ["UNDER", "0,01 kg CO₂e’den az kaldı"],
  ["AT_LIMIT", "Sınıra ulaşıldı"],
] as const)("uses the server direction at a rounded 100 percent (%s)", async (direction, text) => {
  showGoal({
    ...goal,
    targetKgCo2e: "1",
    currentEstimatedEmissions: "1.00",
    status: "PENDING",
    consumptionCompleteness: "COMPLETE",
    progress: { direction, percent: "100", difference: "0.00" },
  });
  expect((await screen.findByRole("progressbar")).getAttribute("aria-valuetext")).toBe(text);
});
