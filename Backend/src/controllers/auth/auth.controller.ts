import type { Request, Response, NextFunction } from "express";
import {
  createLoginService,
  createTenantsService,
  getUserService,
} from "../../services/auth/auth.service.js";
import {
  destroySession,
  regenerateSession,
  saveSession,
} from "../../utils/sessions/sessionCreation.js";
import { loginFailureLimiter } from "../../utils/rate_limiter/limiter.js";

export const createTenantController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { tenantName, email, password } = req.body;

  try {
    const result = await createTenantsService(tenantName, email, password);

    // generate fresh sessionId
    await regenerateSession(req);

    // 3. Attach authenticated user to session
    req.session.userId = result.user.id;

    // 4. Save session to PostgreSQL
    await saveSession(req);
    req.log.info({ tenantId: result.tenant.id }, "tenant created");
    req.log.info({ userId: result.user.id }, "user created");

    res.status(201).json({
      success: true,
      data: {
        tenant: result.tenant,
        user: {
          id: result.user.id,
          email: result.user.email,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createLoginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = req.body;
    const e = String(email ?? "")
      .trim()
      .toLowerCase();
    const pass = String(password ?? "");

    // 1. Check if this email is already locked out (cost = 0 peeks without deducting)
    if (e) {
      const check = loginFailureLimiter.consume(`login-fail:${e}`, 0);
      if (!check.allowed) {
        res.setHeader("Retry-After", String(check.retryAfterSec));
        res.status(429).json({
          error: "too_many_failed_attempts",
          retry_after_seconds: check.retryAfterSec,
        });
        return;
      }
    }
    const result = await createLoginService(e, pass);

    await regenerateSession(req);
    req.session.userId = result.id;
    await saveSession(req);

    req.log.info({ userId: result.id }, "user found");

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: result.id,
          email: result.email,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {

};

export const logoutUserController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await destroySession(req)

    res.clearCookie("Hookrely.sid" , {
      path : "/",
      httpOnly : true,
      secure : process.env.NODE_ENV === "production",
      sameSite : "lax",
    });

    req.log.info({ staus : 204 }, "Logout successfully");
    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    next(error);
  }
};


export const getUserController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.sessionID;

    const result = await getUserService(id);

    req.log.info({ result }, "Current user");
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
