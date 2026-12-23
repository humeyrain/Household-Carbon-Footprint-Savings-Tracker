import { Router } from "express";
import type {
  Response,
  NextFunction
} from "express";

import {
  getMonthlyProfile,
  saveMonthlyProfile,
  MonthlyProfileError
} from "./monthly.service";

const router = Router();

function handleMonthlyError(
  error: unknown,
  res: Response,
  next: NextFunction
): void {
  if (error instanceof MonthlyProfileError) {
    res.status(error.status).json({
      success: false,
      error: {
        code: error.code,
        message: error.message
      }
    });
    return;
  }

  next(error);
}

router.get("/:month", async (req, res, next) => {
  try {
    const profile = await getMonthlyProfile(
      req.session.userId!,
      req.params.month
    );

    res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    handleMonthlyError(error, res, next);
  }
});

router.put("/:month", async (req, res, next) => {
  try {
    const result = await saveMonthlyProfile(
      req.session.userId!,
      req.params.month,
      req.body
    );

    res.status(result.created ? 201 : 200).json({
      success: true,
      data: result.profile
    });
  } catch (error) {
    handleMonthlyError(error, res, next);
  }
});

export default router;