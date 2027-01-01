import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { historicalAdvice, forecastAdvice } from "./advice.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.get("/", async (req, res, next) => {
  try {
    res.json({ success: true, data: await historicalAdvice(req.session.userId!, req.query) });
  } catch (e) {
    next(e);
  }
});
router.get("/forecast", async (req, res, next) => {
  try {
    res.json({ success: true, data: await forecastAdvice(req.session.userId!) });
  } catch (e) {
    next(e);
  }
});
export default router;
