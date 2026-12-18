import Decimal from "decimal.js";

import type {
  ResourceType,
  ConsumptionInput,
  MonthlyFootprintInput,
  MonthlyFootprintResult,
} from "./calculation.types";

const PreciseDecimal = Decimal.clone({
  precision: 50,
  rounding: Decimal.ROUND_HALF_UP,
});

function parseQuantity(value: string): Decimal {
  if (!/^\d{1,15}(\.\d{1,3})?$/.test(value)) {
    throw new Error("INVALID_QUANTITY");
  }

  return new PreciseDecimal(value);
}

function parseFactor(value: string): Decimal {
  if (!/^\d{1,12}(\.\d{1,12})?$/.test(value)) {
    throw new Error("INVALID_EMISSION_FACTOR");
  }

  const factor = new PreciseDecimal(value);

  if (!factor.isFinite() || factor.lte(0)) {
    throw new Error("INVALID_EMISSION_FACTOR");
  }

  return factor;
}

export function calculateResourceEmission(
  input: ConsumptionInput
): Decimal {
  const quantity =
    parseQuantity(input.quantity);

  const factor =
    parseFactor(input.factor);

  return quantity.mul(factor);
}

export function calculateMonthlyFootprint(
  input: MonthlyFootprintInput
): MonthlyFootprintResult {
  if (
    !Number.isInteger(input.members) ||
    input.members < 1 ||
    input.members > 30
  ) {
    throw new Error("INVALID_MEMBER_COUNT");
  }

  const emissions =
    new Map<ResourceType, Decimal>();

  for (const record of input.records) {
    if (
      ![
        "ELECTRICITY",
        "NATURAL_GAS",
        "WATER",
      ].includes(record.resourceType)
    ) {
      throw new Error("INVALID_RESOURCE_TYPE");
    }

    if (emissions.has(record.resourceType)) {
      throw new Error("DUPLICATE_RESOURCE");
    }

    if (
      record.resourceType === "NATURAL_GAS" &&
      !input.hasGas
    ) {
      throw new Error("GAS_NOT_APPLICABLE");
    }

    emissions.set(
      record.resourceType,
      calculateResourceEmission(record)
    );
  }

  const requiredResources: ResourceType[] = [
    "ELECTRICITY",
    "WATER",
  ];

  if (input.hasGas) {
    requiredResources.push("NATURAL_GAS");
  }

  const missingResources =
    requiredResources.filter(
      (resource) => !emissions.has(resource)
    );

  const isComplete =
    missingResources.length === 0;

  const electricity =
    emissions.get("ELECTRICITY");

  const naturalGas = input.hasGas
    ? emissions.get("NATURAL_GAS")
    : new PreciseDecimal(0);

  const water =
    emissions.get("WATER");

  let subtotal = new PreciseDecimal(0);

  for (const emission of emissions.values()) {
    subtotal = subtotal.plus(emission);
  }

  return {
    electricityKgCo2e:
      electricity?.toFixed() ?? null,

    naturalGasKgCo2e:
      naturalGas?.toFixed() ?? null,

    waterKgCo2e:
      water?.toFixed() ?? null,

    availableSubtotalKgCo2e:
      subtotal.toFixed(),

    totalKgCo2e:
      isComplete
        ? subtotal.toFixed()
        : null,

    perPersonKgCo2e:
      isComplete
        ? subtotal.div(input.members).toFixed()
        : null,

    isComplete,
    missingResources,
  };
}

export function formatEmission(
  value: string | null
): string | null {
  if (value === null) {
    return null;
  }

  return new PreciseDecimal(value)
    .toFixed(2);
}