import Decimal from "decimal.js";

export type GoalStatus = "MET" | "EXCEEDED" | "PENDING" | "NO_GOAL";

export interface GoalEvaluationInput {
  targetKgCo2e: string | null;
  totalKgCo2e: string | null;

  isComplete: boolean;
  isClosedMonth: boolean;
}

export function evaluateGoal(input: GoalEvaluationInput): GoalStatus {
  if (input.targetKgCo2e === null) {
    return "NO_GOAL";
  }

  const target = new Decimal(input.targetKgCo2e);

  if (!target.isFinite() || target.lte(0)) {
    throw new Error("INVALID_GOAL");
  }

  if (!input.isClosedMonth || !input.isComplete || input.totalKgCo2e === null) {
    return "PENDING";
  }

  const total = new Decimal(input.totalKgCo2e);

  if (!total.isFinite() || total.lt(0)) {
    throw new Error("INVALID_TOTAL_EMISSION");
  }

  return total.lte(target) ? "MET" : "EXCEEDED";
}

// Compare before rounding, using the same total as evaluateGoal.
export function goalProgress(target: string | null, actual: string | null) {
  if (target === null || actual === null) return null;
  const D = Decimal.clone({ precision: 50 });
  const goal = new D(target);
  const used = new D(actual);
  if (!goal.isFinite() || goal.lte(0)) throw new Error("INVALID_GOAL");
  if (!used.isFinite() || used.lt(0)) throw new Error("INVALID_TOTAL_EMISSION");
  const delta = goal.minus(used);
  return {
    percent: used.div(goal).times(100).toFixed(0),
    difference: delta.abs().toFixed(2),
    direction: delta.isZero() ? "AT_LIMIT" : delta.lt(0) ? "OVER" : "UNDER",
  };
}
