import { afterEach, describe, expect, it, vi } from "vitest";
import { getMonthlyProfile, saveHousehold } from "../services/householdApi";
import {
  createConsumption,
  deleteConsumption,
  getConsumption,
  updateConsumption,
} from "../services/consumptionApi";
import { currentErzurumMonth, isAllowedMonth, validQuantity } from "../utils/period";

afterEach(() => {
  vi.unstubAllGlobals();
});

const profile = {
  members: 3,
  hasGas: true,
  heatingType: "NATURAL_GAS" as const,
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};

function mockResponse(data: unknown, status = 200) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify({ success: true, data }), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Household and consumption API", () => {
  it("sends the complete general household profile", async () => {
    const fetchMock = mockResponse({ id: "1", profileCompleted: true, ...profile });
    await saveHousehold(profile);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/household");
    expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(profile);
  });
  it("treats an absent monthly profile as missing rather than zero", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ success: false, error: { code: "NOT_FOUND", message: "Missing" } }),
            { status: 404 },
          ),
        ),
    );
    expect(await getMonthlyProfile("2026-01")).toBeNull();
  });
  it("preserves decimal strings and explicit zero in creation", async () => {
    const fetchMock = mockResponse({ id: "1", quantity: "0" }, 201);
    await createConsumption("2026-01", "WATER", "0");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      month: "2026-01",
      resourceType: "WATER",
      quantity: "0",
    });
  });
  it("updates only the quantity", async () => {
    const fetchMock = mockResponse({ id: "1", quantity: "7.125" });
    await updateConsumption("1", "7.125");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/consumption/1");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ quantity: "7.125" });
  });
  it("accepts the empty successful DELETE response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await deleteConsumption("1")).toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/consumption/1");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });
  it("preserves completeness information returned by the backend", async () => {
    const data = {
      month: "2026-01",
      periodStatus: "CLOSED",
      records: [],
      completeness: { status: "MISSING_CONTEXT", missingResources: null },
    };
    mockResponse(data);
    expect(await getConsumption("2026-01")).toEqual(data);
  });
});

describe("Period and quantity validation", () => {
  it("uses Istanbul time at the month boundary", () => {
    expect(currentErzurumMonth(new Date("2026-01-31T21:00:00Z"))).toBe("2026-02");
  });
  it("rejects future and invalid months", () => {
    expect(isAllowedMonth("2026-01", "2026-02")).toBe(true);
    expect(isAllowedMonth("2026-03", "2026-02")).toBe(false);
    expect(isAllowedMonth("2026-13", "2026-02")).toBe(false);
    expect(isAllowedMonth("", "2026-02")).toBe(false);
  });
  it("distinguishes missing from explicit zero", () => {
    expect(validQuantity("")).toBe(false);
    expect(validQuantity("0")).toBe(true);
    expect(validQuantity("1.125")).toBe(true);
  });
  it("rejects negative and over-precision consumption", () => {
    expect(validQuantity("-1")).toBe(false);
    expect(validQuantity("1.1234")).toBe(false);
    expect(validQuantity("1234567890123456")).toBe(false);
  });
});
