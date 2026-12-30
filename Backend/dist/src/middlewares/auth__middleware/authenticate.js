import { authenticateApiKey } from "./authenticateWithApiKey.js";
import { authenticateSession } from "./authenticateWithSession.js";
export const authenticate = ({ allow }) => {
    return (req, res, next) => {
        const authHeader = req.get("Authorization");
        if (authHeader) {
            if (!allow.includes("apiKey")) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }
            return authenticateApiKey(req, res, next);
        }
        // No Authorization header: use session authentication
        if (allow.includes("session")) {
            return authenticateSession(req, res, next);
        }
        return res.status(401).json({
            success: false,
            message: "Unauthorized",
        });
    };
};
//# sourceMappingURL=authenticate.js.map