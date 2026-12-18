import type {
  Request,
  Response,
  NextFunction,
} from "express";

export function requestSecurity(
  req: Request,
  res: Response,
  next: NextFunction
): void {

  if (
    ["GET", "HEAD", "OPTIONS"]
      .includes(req.method)
  ) {
    next();
    return;
  }

  const origin = req.get("origin");

  const allowedOrigins =
    process.env.NODE_ENV === "production"
      ? [process.env.APP_ORIGIN]
      : [
          "http://localhost:5173",
          "http://127.0.0.1:5173",
        ];

  if (
    origin &&
    !allowedOrigins.includes(origin)
  ) {
    res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN_ORIGIN",
        message: "İstek kaynağına izin verilmiyor.",
      },
    });

    return;
  }

  if (
    req.get("X-Carbon-Request") !== "1"
  ) {
    res.status(403).json({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "İstek doğrulanamadı.",
      },
    });

    return;
  }

  next();
}