import { createApiKeyService, getApiKeysService, revokeApiKeyService, } from "../../services/api_keys/apikey.service.js";
export const createApiKeyController = async (req, res, next) => {
    try {
        const { tenantName } = req.body;
        const { tenantId } = req.principle;
        const result = await createApiKeyService(tenantId, tenantName);
        req.log.info({ key: result.key }, "Created successfully");
        res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        req.log.error({ error }, "Something went wrong");
        next(error);
    }
};
export const getApiKeysController = async (req, res, next) => {
    try {
        const { tenantId } = req.principle;
        const result = await getApiKeysService(tenantId);
        req.log.info({ id: result.id }, "Success");
        return res.status(200).json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        req.log.error({ error }, "Something went wrong");
        next(error);
    }
};
export const revokeApiKeyController = async (req, res, next) => {
    try {
        const { api_id } = req.params;
        const { tenantId } = req.principle;
        const result = await revokeApiKeyService(tenantId, api_id);
        req.log.info({ revoked_at: result.revoked_at }, "Successfully revoked");
        res.status(200).json({
            success: true,
            revoked_at: result.revoked_at,
        });
    }
    catch (error) {
        req.log.error({ error }, "Something went wrong");
        next(error);
    }
};
//# sourceMappingURL=keyController.js.map