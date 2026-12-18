import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { ZodError } from "zod";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Girilen bilgiler geçersiz.",
      },
    });

    return;
  }

  const databaseError = error as {
    code?: string;
    status?: number;
    constraint?: string;
  };

  if (
    databaseError?.code === "23505" &&
    databaseError.constraint === "users_email_key"
  ) {
    res.status(409).json({
      success: false,
      error: {
        code: "EMAIL_ALREADY_EXISTS",
        message: "Bu e-posta zaten kayıtlı.",
      },
    });

    return;
  }

  if (databaseError?.status === 400) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Geçersiz istek.",
      },
    });

    return;
  }

  if (databaseError?.status === 413) {
    res.status(413).json({
      success: false,
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "İstek boyutu çok büyük.",
      },
    });

    return;
  }

  const message =
    error instanceof Error
      ? error.message
      : "";

  if (message === "INVALID_CREDENTIALS") {
    res.status(401).json({
      success: false,
      error: {
        code: "INVALID_CREDENTIALS",
        message: "E-posta veya parola hatalı.",
      },
    });

    return;
  }

  if (message === "HOUSEHOLD_NOT_FOUND") {
    res.status(404).json({
      success: false,
      error: {
        code: "HOUSEHOLD_NOT_FOUND",
        message: "Hane profili bulunamadı.",
      },
    });

    return;
  }

  console.error("Unexpected application error.");

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Beklenmeyen bir hata oluştu.",
    },
  });
}