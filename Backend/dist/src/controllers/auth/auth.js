import { createLoginService, createTenantsService, getUserService, } from "../../services/auth/auth.service.js";
import { regenerateSession, saveSession, } from "../../utils/sessions/sessionCreation.js";
export const createTenantController = async (req, res, next) => {
    const { tenantName, email, password } = req.body;
    try {
        const result = await createTenantsService(tenantName, email, password);
        console.log("Tenant and user created successfully:", result);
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
    }
    catch (error) {
        next(error);
    }
};
export const createLoginController = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await createLoginService(email, password);
        console.log("result", result);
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
    }
    catch (error) {
        next(error);
    }
};
export const getUserController = async (req, res, next) => {
    const id = req.sessionID;
    const result = await getUserService(id);
    req.log.info({ result }, "Current user");
    return res.status(200).json({
        success: true,
        data: result
    });
};
//# sourceMappingURL=auth.js.map