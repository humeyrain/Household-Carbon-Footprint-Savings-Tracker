import { describe, it, expect } from "vitest";

import { goalProgress, evaluateGoal } from "../../src/modules/goals/goal.service";

describe("Monthly goal evaluation", () => {
  it("marks a completed goal as MET", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: "200",
        totalKgCo2e: "192.37",
        isComplete: true,
        isClosedMonth: true,
      }),
    ).toBe("MET");
  });

  it("marks an exceeded goal", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: "200",
        totalKgCo2e: "250",
        isComplete: true,
        isClosedMonth: true,
      }),
    ).toBe("EXCEEDED");
  });

  it("accepts emissions exactly equal to target", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: "200",
        totalKgCo2e: "200",
        isComplete: true,
        isClosedMonth: true,
      }),
    ).toBe("MET");
  });

  it("keeps an open month pending", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: "200",
        totalKgCo2e: "100",
        isComplete: true,
        isClosedMonth: false,
      }),
    ).toBe("PENDING");
  });

  it("keeps incomplete consumption pending", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: "200",
        totalKgCo2e: null,
        isComplete: false,
        isClosedMonth: true,
      }),
    ).toBe("PENDING");
  });

  it("returns NO_GOAL when no target exists", () => {
    expect(
      evaluateGoal({
        targetKgCo2e: null,
        totalKgCo2e: "150",
        isComplete: true,
        isClosedMonth: true,
      }),
    ).toBe("NO_GOAL");
  });

  it("rejects invalid zero targets", () => {
    expect(() =>
      evaluateGoal({
        targetKgCo2e: "0",
        totalKgCo2e: "100",
        isComplete: true,
        isClosedMonth: true,
      }),
    ).toThrow("INVALID_GOAL");
  });
});
describe("goal progress", () => {
  it("uses the full household total", () => {
    expect(goalProgress("350", "258.983691")).toEqual({
      percent: "74",
      difference: "91.02",
      direction: "UNDER",
    });
  });
  it("distinguishes values with the same rounded display", () => {
    expect(goalProgress("1", "1.001")?.direction).toBe("OVER");
    expect(goalProgress("1", "0.999")?.direction).toBe("UNDER");
    expect(goalProgress("1", "1")?.direction).toBe("AT_LIMIT");
  });
  it("distinguishes missing readings and zero", () => {
    expect(goalProgress(null, "0")).toBeNull();
    expect(goalProgress("1", null)).toBeNull();
    expect(goalProgress("1", "0")?.percent).toBe("0");
    expect(() => goalProgress("0", "1")).toThrow("INVALID_GOAL");
  });
});
