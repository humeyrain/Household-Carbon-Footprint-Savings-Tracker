import { Router } from "express";
import type { Request, Response, NextFunction } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  ConsumptionError,
  createConsumption,
  listConsumption,
  getConsumption,
  updateConsumption,
  deleteConsumption,
} from "./consumption.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
function handle(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error instanceof ConsumptionError) {
        res
          .status(error.status)
          .json({ success: false, error: { code: error.code, message: error.message } });
      } else next(error);
    }
  };
}
router.post(
  "/",
  handle(async (req, res) => {
    res
      .status(201)
      .json({ success: true, data: await createConsumption(req.session.userId!, req.body) });
  }),
);
router.get(
  "/",
  handle(async (req, res) => {
    res.json({ success: true, data: await listConsumption(req.session.userId!, req.query.month) });
  }),
);
router.get(
  "/:id",
  handle(async (req, res) => {
    res.json({ success: true, data: await getConsumption(req.session.userId!, req.params.id) });
  }),
);
router.put(
  "/:id",
  handle(async (req, res) => {
    res.json({
      success: true,
      data: await updateConsumption(req.session.userId!, req.params.id, req.body),
    });
  }),
);
router.delete(
  "/:id",
  handle(async (req, res) => {
    await deleteConsumption(req.session.userId!, req.params.id);
    res.status(204).end();
  }),
);
export default router;
