import express from "express";

import helmet from "helmet";

import type { RequestHandler } from "express";

import { checkDatabaseConnection } from "./db/pool";

import { createSessionMiddleware } from "./config/session";

import { requestSecurity } from "./middleware/requestSecurity";

import { errorHandler } from "./middleware/errorHandler";

import authRoutes from "./modules/auth/auth.routes";

import householdRoutes from "./modules/household/household.routes";

import consumptionRoutes from "./modules/consumption/consumption.routes";

import reportRoutes from "./modules/reports/report.routes";
import referenceRoutes from "./modules/reference/reference.routes";

import weatherRoutes from "./modules/weather/weather.routes";

import adviceRoutes from "./modules/advice/advice.routes";
import goalsRoutes from "./modules/goals/goals.routes";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

if (process.env.NODE_ENV === "production") {
  // server.ts binds to loopback. The local TLS proxy must replace forwarding headers.
  app.set("trust proxy", "loopback");
  app.use((req, res, next) => {
    if (!req.secure) {
      res.status(403).json({
        success: false,
        error: {
          code: "HTTPS_REQUIRED",
          message: "Güvenli bağlantı gerekli.",
        },
      });
      return;
    }
    next();
  });
}

app.use(
  express.json({
    limit: "32kb",
  }),
);

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "OK",
    },
  });
});

app.get("/api/health/ready", async (_req, res) => {
  const connected = await checkDatabaseConnection();

  if (!connected) {
    return res.status(503).json({
      success: false,
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Veritabanı bağlantısı sağlanamadı.",
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      status: "READY",
    },
  });
});

let sessionMiddleware: RequestHandler | undefined;

app.use(
  [
    "/api/auth",
    "/api/household",
    "/api/consumption",
    "/api/reports",
    "/api/weather",
    "/api/advice",
    "/api/goals",
  ],
  requestSecurity,
  (req, res, next) => {
    try {
      sessionMiddleware ??= createSessionMiddleware();

      sessionMiddleware(req, res, next);
    } catch (error) {
      next(error);
    }
  },
);

app.use("/api/auth", authRoutes);

app.use("/api/household", householdRoutes);

app.use("/api/consumption", consumptionRoutes);

app.use("/api/reports", reportRoutes);
app.use("/api/reference", referenceRoutes);

app.use("/api/weather", weatherRoutes);

app.use("/api/advice", adviceRoutes);
app.use("/api/goals", goalsRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "İstenen adres bulunamadı.",
    },
  });
});

app.use(errorHandler);

export default app;
