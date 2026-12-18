import "dotenv/config";

import session from "express-session";

import {
  PostgreSQLSessionStore,
} from "../modules/auth/session.store";

export const SESSION_COOKIE_NAME =
  "carbon.sid";

export function createSessionMiddleware(
  store: session.Store =
    new PostgreSQLSessionStore(),
  secret: string | undefined =
    process.env.SESSION_SECRET
) {
  if (!secret || secret.length < 32) {
    throw new Error("INVALID_SESSION_SECRET");
  }

  return session({
    name: SESSION_COOKIE_NAME,

    secret,
    store,

    resave: false,
    saveUninitialized: false,
    rolling: true,

    cookie: {
      httpOnly: true,

      secure:
        process.env.NODE_ENV === "production",

      sameSite: "lax",

      maxAge: 8 * 60 * 60 * 1000,

      path: "/",
    },
  });
}