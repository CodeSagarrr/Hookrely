import { TokenBucketLimiter } from "./rate-limiter.js";
import { createRateLimitMiddleware  } from "../../middlewares/ratelimitMiddleware.js";
import type { Request } from "express";

export interface AuthenticatedRequest extends Request {
    apiKey?: { id: string };
}

// 1 & 2. All /v1/* with API key OR session: 300 req / min (5 req/sec)
const v1ApiLimiter = new TokenBucketLimiter({
  capacity: 300,
  refillPerMs: 300 / 60, // 5 per second
});

export const v1ApiRateLimit = createRateLimitMiddleware(
  v1ApiLimiter,
  (req) => {
    const authReq = req as AuthenticatedRequest;
    if (authReq.apiKey?.id) return `apikey:${authReq.apiKey.id}`;
    if (authReq.session?.userId) return `user:${authReq.session.userId}`;
    return `ip:${req.ip ?? "unknown"}`; // Fallback for unauthenticated requests
  }
);

// 3. POST /v1/auth/login: 10 per 15 min per IP
const loginIpLimiter = new TokenBucketLimiter({
  capacity: 10,
  refillPerMs: 10 / (15 * 60), // ~0.0111 per second
  ttlMs: 20 * 60 * 1000,
});

export const loginIpRateLimit = createRateLimitMiddleware(
  loginIpLimiter,
  (req) => `login-ip:${req.ip ?? "unknown"}`
);


// 4. POST /v1/auth/login failures: 5 per 15 min per lowercased email
// Export the raw limiter so the controller only consumes a token on failure
export const loginFailureLimiter = new TokenBucketLimiter({
  capacity: 5,
  refillPerMs: 5 / (15 * 60), // ~0.0055 per second
  ttlMs: 20 * 60 * 1000,
});

// 5. POST /v1/auth/signup: 5 per hour per IP
const signupIpLimiter = new TokenBucketLimiter({
  capacity: 5,
  refillPerMs: 5 / (60 * 60), // ~0.00138 per second
  ttlMs: 65 * 60 * 1000,
});

export const signupIpRateLimit = createRateLimitMiddleware(
  signupIpLimiter,
  (req) => `signup-ip:${req.ip ?? "unknown"}`
);