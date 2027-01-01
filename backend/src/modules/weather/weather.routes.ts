import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { forecastAdvice } from "../advice/advice.service";
import { localToday, parseForecast, REGION } from "./weather-data";
import { monthlyView, getForecast, forecastExpiry } from "./weather.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.get("/monthly", async (req, res, next) => {
  try {
    res.json({ success: true, data: await monthlyView(req.query) });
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

// This request is untrusted. Never persist a browser observation or share it with another user.
router.post("/forecast/preview", async (req, res, next) => {
  const fetchedAt = new Date();
  let data;
  try {
    data = parseForecast(req.body, localToday(fetchedAt));
    const time = data.current?.time ?? "";
    const age = fetchedAt.getTime() - Date.parse(time + ":00+03:00");
    if (
      !/^\d{4}-\d{2}-\d{2}T[0-2]\d:[0-5]\d$/.test(time) ||
      !Number.isFinite(age) ||
      age < -300000 ||
      age > 3600000
    )
      throw new Error("STALE");
  } catch {
    res.status(422).json({
      success: false,
      error: { code: "INVALID_FORECAST", message: "Tahmin güncel değil veya eksik." },
    });
    return;
  }
  const preview = {
    source: "Open-Meteo (tarayıcı üzerinden)",
    locationCode: REGION.code,
    timezone: REGION.timezone,
    dataType: "FORECAST",
    fetchedAt,
    expiresAt: forecastExpiry(fetchedAt),
    availability: data.complete ? "AVAILABLE" : "PARTIAL",
    days: data.days,
    hours: data.hours,
    current: data.current,
  };
  try {
    const result =
      req.query.view === "advice" ? await forecastAdvice(req.session.userId!, preview) : preview;
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
export default router;
