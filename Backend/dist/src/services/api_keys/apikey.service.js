import { createApiKey, getApiKey, getApiKeysCount, revokeApiKey, } from "../../repositories/api_keys/api_key.js";
import { generateApiKey } from "../../utils/api_keys/generateApiKey.js";
import ApiError from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";
export const createApiKeyService = async (tenantId, tenantName) => {
    if (!tenantName) {
        logger.error({ tenantName }, "Invalid input");
        throw new ApiError(400, "Invalid input");
    }
    const api_key_count = await getApiKeysCount(tenantId);
    if (Number(api_key_count.count) >= 11) {
        logger.error({ api_key_count }, "limit_reached");
        throw new ApiError(409, "limit_reached");
    }
    const { key, key_hash, key_prefix } = generateApiKey();
    const apiKey = await createApiKey(tenantId, tenantName, key_prefix, key_hash);
    if (!apiKey) {
        logger.error({ apiKey }, "Failed to create api key");
        throw new ApiError(400, "Failed to create api key");
    }
    return {
        key,
        apiKeyInfo: apiKey,
    };
};
export const getApiKeysService = async (tenantId) => {
    const keys = await getApiKey(tenantId);
    if (!keys) {
        logger.error({ keys }, "No active api keys");
        throw new ApiError(404, "No active api keys");
    }
    return keys;
};
export const revokeApiKeyService = async (tenantId, api_id) => {
    const response = await revokeApiKey(api_id, tenantId);
    if (response && String(response.tenant_id) !== tenantId) {
        logger.error({ response }, "Unauthorized attempt to revoke api key");
        throw new ApiError(403, "Unauthorized attempt to revoke api key");
    }
    if (!response) {
        logger.error({ response }, "Error while revoking");
        throw new ApiError(400, "API key not found or already revoked");
    }
    return response;
};
//# sourceMappingURL=apikey.service.js.map