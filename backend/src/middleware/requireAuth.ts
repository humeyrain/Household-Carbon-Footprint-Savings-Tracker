import type {
  Request,
  Response,
  NextFunction,
} from "express";

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.session?.userId) {
    res.status(401).json({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Giriş yapmanız gerekiyor.",
      },
    });

    return;
  }

  next();
}