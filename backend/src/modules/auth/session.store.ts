import session from "express-session";

import { createHash } from "node:crypto";

import { getPool } from "../../db/pool";

type StoreCallback = (err?: any) => void;

function hashSessionId(sid: string): string {
  return createHash("sha256")
    .update(sid)
    .digest("hex");
}

function getExpiration(
  data: session.SessionData
): Date {
  return data.cookie.expires
    ? new Date(data.cookie.expires)
    : new Date(Date.now() + 8 * 60 * 60 * 1000);
}

export class PostgreSQLSessionStore
  extends session.Store {

  get(
    sid: string,
    callback: (
      err: any,
      session?: session.SessionData | null
    ) => void
  ): void {

    getPool().query(
      `SELECT sess
       FROM public.sessions
       WHERE sid = $1
       AND expire >
           (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')`,
      [hashSessionId(sid)]
    ).then((result) => {
      callback(
        null,
        result.rows[0]?.sess ?? null
      );
    }).catch((error) => {
      callback(error);
    });
  }

  set(
    sid: string,
    data: session.SessionData,
    callback?: StoreCallback
  ): void {

    getPool().query(
      `INSERT INTO public.sessions (
         sid, sess, expire
       )
       VALUES (
         $1,
         $2::json,
         $3::timestamptz AT TIME ZONE 'UTC'
       )
       ON CONFLICT (sid)
       DO UPDATE SET
         sess = EXCLUDED.sess,
         expire = EXCLUDED.expire`,
      [
        hashSessionId(sid),
        JSON.stringify(data),
        getExpiration(data).toISOString(),
      ]
    ).then(() => {
      callback?.();
    }).catch((error) => {
      callback?.(error);
    });
  }

  destroy(
    sid: string,
    callback?: StoreCallback
  ): void {

    getPool().query(
      `DELETE FROM public.sessions
       WHERE sid = $1`,
      [hashSessionId(sid)]
    ).then(() => {
      callback?.();
    }).catch((error) => {
      callback?.(error);
    });
  }

  touch(
    sid: string,
    data: session.SessionData,
    callback?: StoreCallback
  ): void {

    getPool().query(
      `UPDATE public.sessions
       SET expire =
           $2::timestamptz AT TIME ZONE 'UTC'
       WHERE sid = $1
       AND expire >
           (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')`,
      [
        hashSessionId(sid),
        getExpiration(data).toISOString(),
      ]
    ).then(() => {
      callback?.();
    }).catch((error) => {
      callback?.(error);
    });
  }
}