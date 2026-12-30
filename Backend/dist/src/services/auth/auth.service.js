import ApiError from "../../utils/ApiError.js";
import { comparePassword, hashMaker } from "../../utils/encryption/argon.js";
import { logger } from "../../utils/logger.js";
import { withTransaction } from "../../configs/db.js";
import { findByEmail, findUserBySessionId, insertTenant, insertUser, } from "../../repositories/auth/auth.js";
import { hashSessionId } from "../../utils/encryption/hashWithSha.js";
// tenants or users
export const createTenantsService = async (tenantName, email, password) => {
    const passwordHash = await hashMaker(password);
    try {
        return await withTransaction(async (client) => {
            const tenant = await insertTenant(client, tenantName);
            const user = await insertUser(client, tenant.id, email, passwordHash);
            return { tenant, user };
        });
    }
    catch (error) {
        if (error.code === "23505")
            throw new ApiError(409, "Email or tenant already exists");
        logger.error({ error }, "signup failed");
        throw error;
    }
};
export const createLoginService = async (email, password) => {
    try {
        const user = await findByEmail(email);
        console.log("service user", user);
        if (!user) {
            logger.error({ email }, "Unauthorized: User not found");
            throw new ApiError(401, "Unauthorized: User not found");
        }
        const isPasswordValid = await comparePassword(password, user.password_hash);
        if (!isPasswordValid) {
            logger.error({ password }, "password not valid");
            throw new ApiError(400, "password not valid");
        }
        return user;
    }
    catch (error) {
        logger.error({ error }, "login failed");
        throw error;
    }
};
export const getUserService = async (sessionId) => {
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
    }
    catch (error) {
        logger.error({ error }, "Server error");
        throw error;
    }
};
//# sourceMappingURL=auth.service.js.map