import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { getMonthlyWeather, getForecast } from "./weather.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.get("/monthly", async (req, res, next) => {
  try {
    res.json({ success: true, data: await getMonthlyWeather(req.query) });
  } catch (e) {
    next(e);
  }
});
router.get("/forecast", async (_req, res, next) => {
  try {
    res.json({ success: true, data: await getForecast() });
  } catch (e) {
    next(e);
  }
});
export default router;
