import { z } from "zod";
import Decimal from "decimal.js";

import {
  isClosedMonth,
} from "../../utils/calendar";

export const goalSchema = z.object({
  month: z.string()
    .regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/),

  targetKgCo2e: z.string()
    .regex(/^\d{1,17}(\.\d{1,3})?$/)
    .refine((value) => {
      if (!/^\d{1,17}(\.\d{1,3})?$/.test(value)) {
        return false;
      }

      return new Decimal(value).gt(0);
    }),

}).strict().superRefine((data, ctx) => {

  if (
    /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(data.month)
    && isClosedMonth(data.month)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["month"],
      message:
        "Historical goals cannot be created or updated",
    });
  }
});

export type GoalInput =
  z.infer<typeof goalSchema>;