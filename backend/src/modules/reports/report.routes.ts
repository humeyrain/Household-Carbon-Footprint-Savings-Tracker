import { getSavings } from "./savings.service";
import { getComparison } from "./comparison.service";
import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { monthlyReport, historyReport } from "./report.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.get("/monthly", async (req, res, next) => {
  try {
    res.json({ success: true, data: await monthlyReport(req.session.userId!, req.query) });
  } catch (error) {
    next(error);
  }
});
router.get("/history", async (req, res, next) => {
  try {
    res.json({ success: true, data: await historyReport(req.session.userId!, req.query) });
  } catch (error) {
    next(error);
  }
});
router.get("/comparison", async (req, res, next) => {
  try {
    res.json({ success: true, data: await getComparison(req.session.userId!, req.query) });
  } catch (error) {
    next(error);
  }
});
router.get("/savings", async (req, res, next) => {
  try {
    res.json({ success: true, data: await getSavings(req.session.userId!, req.query) });
  } catch (error) {
    next(error);
  }
});
export default router;
