import { z } from "zod";

export const heatingTypeSchema = z.enum([
  "NATURAL_GAS",
  "CENTRAL",
  "ELECTRIC",
  "STOVE",
  "OTHER",
]);

export const householdProfileSchema = z.object({
  members: z.number()
    .int()
    .min(1)
    .max(30),

  hasGas: z.boolean(),

  heatingType: heatingTypeSchema,

  gasIncludesHeating: z.boolean(),

  usesElectricHeater: z.boolean(),

  usesAirConditioner: z.boolean(),

  hasGarden: z.boolean(),

}).strict().superRefine((data, ctx) => {

  if (
    !data.hasGas &&
    data.gasIncludesHeating
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["gasIncludesHeating"],
      message:
        "Gas heating requires a gas connection",
    });
  }

  if (
    data.heatingType === "NATURAL_GAS" &&
    (!data.hasGas || !data.gasIncludesHeating)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["heatingType"],
      message:
        "Individual gas heating requires applicable gas consumption",
    });
  }
});

export type HouseholdProfileInput =
  z.infer<typeof householdProfileSchema>;