import type { Request, Response, NextFunction } from "express";

export function requestSecurity(req: Request, res: Response, next: NextFunction): void {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    next();
    return;
  }

  const origin = req.get("origin");

  const allowedOrigins =
    process.env.NODE_ENV === "production"
      ? [process.env.APP_ORIGIN]
      : ["http://localhost:5173", "http://127.0.0.1:5173"];

  if (origin && !allowedOrigins.includes(origin)) {
    res.status(403).json({
      success: false,
      error: {
        code: "FORBIDDEN_ORIGIN",
        message: "İstek kaynağına izin verilmiyor.",
      },
    });

    return;
  }

  if (req.get("X-Carbon-Request") !== "1") {
    res.status(403).json({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "İstek doğrulanamadı.",
      },
    });

    return;
  }

  // The API only accepts JSON payloads. Bodyless requests (logout,
  // resource deletion) do not need a Content-Type header.
  const hasBody =
    Number(req.get("content-length") ?? 0) > 0 || req.get("transfer-encoding") !== undefined;
  const contentType = req.get("content-type");
  const isJson = contentType?.split(";")[0].trim().toLowerCase() === "application/json";

  if ((hasBody || contentType !== undefined) && !isJson) {
    res.status(415).json({
      success: false,
      error: {
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "İstek gövdesi JSON biçiminde olmalıdır.",
      },
    });
    return;
  }

  next();
}
