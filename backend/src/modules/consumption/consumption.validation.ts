import { z } from "zod";

import {
  isFutureMonth,
} from "../../utils/calendar";

export const resourceTypeSchema = z.enum([
  "ELECTRICITY",
  "NATURAL_GAS",
  "WATER",
]);

export const consumptionSchema = z.object({
  month: z.string()
    .regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/),

  resourceType: resourceTypeSchema,

  quantity: z.string()
    .regex(/^\d{1,15}(\.\d{1,3})?$/),

}).strict().superRefine((data, ctx) => {

  if (
    /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(data.month)
    && isFutureMonth(data.month)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["month"],
      message:
        "Future consumption is not allowed",
    });
  }
});

export type ConsumptionRecordInput =
  z.infer<typeof consumptionSchema>;