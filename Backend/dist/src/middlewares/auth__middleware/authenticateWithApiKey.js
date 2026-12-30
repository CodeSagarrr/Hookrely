import { hashSessionId } from "../../utils/encryption/hashWithSha.js";
import { findByApiKey } from "../../repositories/auth/auth.js";
export const authenticateApiKey = async (req, res, next) => {
    try {
        const authHeader = req.get("Authorization");
        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        const match = authHeader.match(/^Bearer\s+(hr_(?:test|live)_[a-f0-9]{64})$/i);
        if (!match) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        const apiKey = match[1];
        const withoutPrefixApiKey = apiKey?.split("_")[2];
        const hash_key = hashSessionId(withoutPrefixApiKey);
        const result = await findByApiKey(hash_key);
        if (!result) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }
        req.principle = {
            authMethod: "apiKey",
            tenantId: result.tenant_id,
        };
        return next();
    }
    catch (error) {
        next(error);
    }
};
//# sourceMappingURL=authenticateWithApiKey.js.map