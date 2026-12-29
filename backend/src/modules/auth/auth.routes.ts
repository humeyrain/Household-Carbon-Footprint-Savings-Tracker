import { Router } from "express";

import type { Request } from "express";

import { rateLimit } from "express-rate-limit";

import { registerUser } from "./auth.service";

import { deleteAccount } from "./account-deletion.service";
import { loginUser } from "./login.service";

import { getPool } from "../../db/pool";

import { requireAuth } from "../../middleware/requireAuth";

import { SESSION_COOKIE_NAME } from "../../config/session";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 20,

  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Çok fazla deneme yaptınız. Daha sonra tekrar deneyin.",
    },
  },
});

async function createUserSession(req: Request, userId: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  req.session.userId = userId;

  await new Promise<void>((resolve, reject) => {
    req.session.save((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const user = await registerUser(req.body);

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const user = await loginUser(req.body);

    await createUserSession(req, user.id);

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const result = await getPool().query(
      `SELECT id, email
         FROM public.users
         WHERE id = $1`,
      [req.session.userId],
    );

    const user = result.rows[0];

    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Geçersiz oturum.",
        },
      });

      return;
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", requireAuth, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }

    res.clearCookie(SESSION_COOKIE_NAME, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });

    res.status(200).json({
      success: true,
      data: {
        message: "Çıkış yapıldı.",
      },
    });
  });
});

router.delete("/account", requireAuth, authLimiter, async (req, res, next) => {
  try {
    await deleteAccount(req.session.userId!, req.body);
    // All persisted sessions were already deleted atomically by the FK cascade.
    // Remove the in-memory session too, preventing a rolling cookie or a save.
    req.session.destroy((error) => {
      if (error) {
        // The account transaction is committed; do not report it as failed.
        console.error("Session cleanup after account deletion failed.");
      }
      res.clearCookie(SESSION_COOKIE_NAME, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
      res.status(204).end();
    });
  } catch (error) {
    next(error);
  }
});

export default router;
