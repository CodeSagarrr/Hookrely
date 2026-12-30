import session from "express-session"
import dotenv from "dotenv"
import { Pool } from "pg";
import { hashSessionId } from "../utils/encryption/hashWithSha.js";
dotenv.config();

const store = session.Store;
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;;

const getSessionExpiry = (
  sessionData: session.SessionData,
): Date => {
  const expires = sessionData.cookie?.expires;

  if (expires instanceof Date && !Number.isNaN(expires.getTime())) {
    return expires;
  }

  return new Date(Date.now() + SESSION_MAX_AGE);
};

export class PostgresSessionStore extends store {
  constructor(private readonly pool: Pool) {
    super();
  }

  get(
    sessionId: string,
    callback: (
      error?: Error | null,
      session?: session.SessionData | null,
    ) => void,
  ) {
    const hash_session = hashSessionId(sessionId);

    this.pool
      .query(
        `SELECT user_id, expire_at 
            FROM sessions 
            WHERE token_hash = $1
            AND expire_at > NOW()`,
        [hash_session],
      )
      .then((value : any) => {
        if (value.rows.length === 0) {
          return callback(null, null);
        }

        const row = value.rows[0];
        callback(null, {
          userId: row.user_id,
          cookie: {
            originalMaxAge: SESSION_MAX_AGE,
            expires: new Date(row.expire_at),
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
          },
        } as session.SessionData);
      })
      .catch((err: Error) => callback(err));
  }

  set(
    sessionId: string,
    sessionData: session.SessionData,
    callback?: (err?: Error | null) => void,
  ) {
    const userId = sessionData.userId;

    if (!userId) {
      return callback?.();
    }

    const tokenHash = hashSessionId(sessionId);
    const expireAt = getSessionExpiry(sessionData);
    this.pool
      .query(
        `INSERT INTO sessions (user_id, token_hash, expire_at)
        VALUES ($1, $2, $3)
        ON CONFLICT (token_hash)
        DO UPDATE SET
        expire_at = EXCLUDED.expire_at;`,
        [userId, tokenHash, expireAt],
      )
      .then(() => callback?.())
      .catch((err: Error) => callback?.(err));
  }

  destroy(sessionId: string, callback?: (err?: Error | null) => void) {
    const tokenHash = hashSessionId(sessionId);

    this.pool
      .query(
        `DELETE FROM sessions
         WHERE token_hash = $1`,
        [tokenHash],
      )
      .then(() => callback?.())
      .catch((err: Error) => callback?.(err));
  }

  touch(
    sessionId: string,
    sessionData: session.SessionData,
    callback?: (err?: Error | null) => void,
  ) {
    const tokenHash = hashSessionId(sessionId);

    const expireAt = getSessionExpiry(sessionData);
      console.log("expireAt", expireAt);

    this.pool
      .query(
        `UPDATE sessions
         SET expire_at = $1
         WHERE token_hash = $2`,
        [expireAt, tokenHash],
      )
      .then(() => callback?.())
      .catch((err: Error) => callback?.(err));
  }
}
