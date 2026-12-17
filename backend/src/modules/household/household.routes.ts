import { Router } from "express";

import {
  requireAuth,
} from "../../middleware/requireAuth";

import {
  getHouseholdProfile,
  updateHouseholdProfile,
} from "./household.service";

const router = Router();

router.use(requireAuth);

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.get(
  "/",
  async (req, res, next) => {
    try {
      const profile =
        await getHouseholdProfile(
          req.session.userId!
        );

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/",
  async (req, res, next) => {
    try {
      const profile =
        await updateHouseholdProfile(
          req.session.userId!,
          req.body
        );

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;