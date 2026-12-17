import Decimal from "decimal.js";

export type GoalStatus =
  | "MET"
  | "EXCEEDED"
  | "PENDING"
  | "NO_GOAL";

export interface GoalEvaluationInput {
  targetKgCo2e: string | null;
  totalKgCo2e: string | null;

  isComplete: boolean;
  isClosedMonth: boolean;
}

export function evaluateGoal(
  input: GoalEvaluationInput
): GoalStatus {
  if (input.targetKgCo2e === null) {
    return "NO_GOAL";
  }

  const target =
    new Decimal(input.targetKgCo2e);

  if (!target.isFinite() || target.lte(0)) {
    throw new Error("INVALID_GOAL");
  }

  if (
    !input.isClosedMonth ||
    !input.isComplete ||
    input.totalKgCo2e === null
  ) {
    return "PENDING";
  }

  const total =
    new Decimal(input.totalKgCo2e);

  if (!total.isFinite() || total.lt(0)) {
    throw new Error("INVALID_TOTAL_EMISSION");
  }

  return total.lte(target)
    ? "MET"
    : "EXCEEDED";
}