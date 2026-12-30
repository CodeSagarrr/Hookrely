import type { NextFunction, Request, Response } from "express";
import type { TokenBucketLimiter } from "../utils/rate_limiter/rate-limiter.js";

export function createRateLimitMiddleware(
  limiter: TokenBucketLimiter,
  keySelector: (req: Request) => string = (req) =>
    (req as Request & { tenantId?: string }).tenantId ?? req.ip ?? "unknown"
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keySelector(req);
    const result = limiter.consume(key);

    res.setHeader("X-RateLimit-Remaining", String(result.remaining));

    if (!result.allowed) {
      res.setHeader("Retry-After", String(result.retryAfterSec));
      res.status(429).json({
        error: "rate_limit_exceeded",
        retry_after_seconds: result.retryAfterSec,
      });
      return;
    }

    next();
  };
}