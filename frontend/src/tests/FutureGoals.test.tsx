// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { GoalsPage } from "../pages/GoalsPage";
import { HouseholdPage } from "../pages/HouseholdPage";
import { getGoal, getSavings, saveGoal } from "../services/goalSavingsApi";
import {
  getHousehold,
  getMonthlyProfile,
  saveHousehold,
  saveMonthlyProfile,
} from "../services/householdApi";
import type { GoalReport } from "../services/goalSavingsApi";
import type { HouseholdProfile, MonthlyProfile } from "../services/householdApi";
import { isCalendarMonth, isAllowedMonth } from "../utils/period";

vi.mock("../services/goalSavingsApi", () => ({
  getGoal: vi.fn(),
  getSavings: vi.fn(),
  saveGoal: vi.fn(),
}));
vi.mock("../services/householdApi", () => ({
  getHousehold: vi.fn(),
  getMonthlyProfile: vi.fn(),
  saveHousehold: vi.fn(),
  saveMonthlyProfile: vi.fn(),
}));

const future = "2099-01";
const profile: HouseholdProfile = {
  id: "1",
  profileCompleted: true,
  members: 3,
  hasGas: true,
  heatingType: "NATURAL_GAS",
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};
const monthly: MonthlyProfile = {
  id: "2",
  month: future,
  members: 3,
  hasGas: true,
  heatingType: "NATURAL_GAS",
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};
const goal: GoalReport = {
  month: future,
  targetKgCo2e: null,
  currentEstimatedEmissions: null,
  status: "NO_GOAL",
  periodStatus: "FUTURE",
  consumptionCompleteness: "MISSING_CONTEXT",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getHousehold).mockResolvedValue(profile);
  vi.mocked(getMonthlyProfile).mockResolvedValue(null);
  vi.mocked(saveHousehold).mockResolvedValue(profile);
  vi.mocked(saveMonthlyProfile).mockResolvedValue(monthly);
  vi.mocked(getGoal).mockResolvedValue(goal);
});
afterEach(cleanup);

function renderFlow(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/household" element={<HouseholdPage />} />
      </Routes>
    </MemoryRouter>,
  );
}
describe("Future goal planning", () => {
  it("separates calendar validity from observed month restrictions", () => {
    expect(isCalendarMonth(future)).toBe(true);
    expect(isAllowedMonth(future, "2026-12")).toBe(false);
    expect(isCalendarMonth("0000-01")).toBe(false);
    expect(isCalendarMonth("2026-13")).toBe(false);
    expect(isCalendarMonth("2026-1")).toBe(false);
  });
  it("honors a future deep link and never fetches future savings", async () => {
    renderFlow("/goals?month=" + future);
    expect((screen.getByLabelText("Ay seçin") as HTMLInputElement).value).toBe(future);
    expect(await screen.findByRole("link", { name: "Aylık hane profilini oluştur" })).toBeTruthy();
    expect(getGoal).toHaveBeenCalledWith(future);
    expect(getSavings).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Hedefi kaydet" })).toBeNull();
  });
  it("confirms the planned household profile and returns to the future goal", async () => {
    renderFlow("/goals?month=" + future);
    fireEvent.click(await screen.findByRole("link", { name: "Aylık hane profilini oluştur" }));
    const form = await screen.findByRole("form", { name: "Aylık hane profili" });
    expect((screen.getByLabelText("Ay seçin") as HTMLInputElement).value).toBe(future);
    expect(getMonthlyProfile).toHaveBeenCalledWith(future);
    expect(screen.queryByRole("link", { name: "Bu ayın tüketim kayıtlarına git" })).toBeNull();
    fireEvent.click(within(form).getByRole("button", { name: "Kaydet" }));
    const back = await screen.findByRole("link", { name: "Bu ayın karbon hedefini belirle" });
    expect(saveMonthlyProfile).toHaveBeenCalledWith(
      future,
      expect.objectContaining({ members: 3 }),
    );
    vi.mocked(getGoal).mockResolvedValue({ ...goal, consumptionCompleteness: "INCOMPLETE" });
    fireEvent.click(back);
    expect(await screen.findByLabelText("Hedef (kg CO₂e / ay)")).toBeTruthy();
    expect(getSavings).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Tüketim kayıtlarını tamamla" })).toBeNull();
  });
  it("saves and updates a positive future target, keeping the status pending", async () => {
    vi.mocked(getGoal).mockResolvedValue({ ...goal, consumptionCompleteness: "INCOMPLETE" });
    vi.mocked(saveGoal)
      .mockResolvedValueOnce({
        ...goal,
        consumptionCompleteness: "INCOMPLETE",
        targetKgCo2e: "400",
        status: "PENDING",
      })
      .mockResolvedValueOnce({
        ...goal,
        consumptionCompleteness: "INCOMPLETE",
        targetKgCo2e: "350",
        status: "PENDING",
      });
    renderFlow("/goals?month=" + future);
    const input = await screen.findByLabelText("Hedef (kg CO₂e / ay)");
    fireEvent.change(input, { target: { value: "400" } });
    fireEvent.click(screen.getByRole("button", { name: "Hedefi kaydet" }));
    expect(await screen.findByText("Aylık karbon hedefi kaydedildi.")).toBeTruthy();
    expect(saveGoal).toHaveBeenCalledWith(future, "400");
    expect(screen.getByText("Değerlendirme bekliyor")).toBeTruthy();
    fireEvent.change(input, { target: { value: "350" } });
    fireEvent.click(screen.getByRole("button", { name: "Hedefi kaydet" }));
    expect(await screen.findByText("Aylık karbon hedefi kaydedildi.")).toBeTruthy();
    expect(saveGoal).toHaveBeenLastCalledWith(future, "350");
    expect(getSavings).not.toHaveBeenCalled();
    expect(screen.queryByText("Tüketim kayıtlarını tamamla")).toBeNull();
  });
});
