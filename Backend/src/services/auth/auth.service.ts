import ApiError from "../../utils/ApiError.js";
import { comparePassword, hashMaker } from "../../utils/encryption/argon.js";
import { logger } from "../../utils/logger.js";
import { withTransaction } from "../../configs/db.js";
import {
  findByEmail,
  findUserBySessionId,
  insertTenant,
  insertUser,
} from "../../repositories/auth/auth.js";
import { hashSessionId } from "../../utils/encryption/hashWithSha.js";
import { loginFailureLimiter } from "../../utils/rate_limiter/limiter.js";

// tenants or users
export const createTenantsService = async (
  tenantName: string,
  email: string,
  password: string,
) => {
  if (!tenantName || !email || !password) {
    logger.error({ status : 400 } , "Inputs are invalid")
    throw new ApiError(400 , "Inputs are invalid") ;
  }
  const passwordHash = await hashMaker(password);

  try {
    return await withTransaction(async (client) => {
      const tenant = await insertTenant(client, tenantName);
      const user = await insertUser(client, tenant.id, email, passwordHash);

      return { tenant, user };
    });
  } catch (error: any) {
    if (error.code === "23505")
      throw new ApiError(409, "Email or tenant already exists");
    logger.error({ error }, "signup failed");
    throw error;
  }
};

export const createLoginService = async (email: string, password: string) => {
  try {
    if (!email || !password) {
    logger.error({ status : 400 } , "Inputs are invalid")
    throw new ApiError(400 , "Inputs are invalid") ;
  }
    const user = await findByEmail(email);

    if (!user) {
      // 3. Deduct 1 token ONLY when login fails
      if (email) {
        loginFailureLimiter.consume(`login-fail:${email}`, 1);
      }
      logger.error({ email }, "Unauthorized: User not found");
      throw new ApiError(401, "Unauthorized: User not found");
    }

    const isPasswordValid = await comparePassword(password, user.password_hash);

    if (!isPasswordValid) {
      logger.error({ password }, "password not valid");
      throw new ApiError(400, "password not valid");
    }

    return user;
  } catch (error) {
    logger.error({ error }, "login failed");
    throw error;
  }
};

export const getUserService = async (sessionId: string) => {
  try {
    if (!sessionId) {
      logger.error({ sessionId }, "Inavid session : unauthorized");
      throw new ApiError(401, "Unautorized");
    }

    const hashedSessionId = hashSessionId(sessionId);
    const user = await findUserBySessionId(hashedSessionId);

    if (!user) {
      logger.error({ user }, "Inavid user : not found");
      throw new ApiError(404, "Inavid user : not found");
    }
    return user;
  } catch (error) {
    logger.error({ error }, "Server error");
    throw error;
  }
};
