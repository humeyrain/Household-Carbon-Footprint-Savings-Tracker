import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { getGoal, saveGoal, GoalApiError } from "./goals.api.service";
const router = Router();
router.use(requireAuth);
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.get("/", async (req, res, next) => {
  try {
    res.json({ success: true, data: await getGoal(req.session.userId!, req.query) });
  } catch (e) {
    next(e);
  }
});
router.put("/:month", async (req, res, next) => {
  try {
    const result = await saveGoal(req.session.userId!, req.params.month, req.body);
    res
      .status(result.created ? 201 : 200)
      .json({
        success: true,
        data: await getGoal(req.session.userId!, { month: req.params.month }),
      });
  } catch (e) {
    if (e instanceof GoalApiError) {
      res.status(e.status).json({ success: false, error: { code: e.code, message: e.message } });
    } else next(e);
  }
});
export default router;
