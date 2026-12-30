import { createHash } from "crypto";
export const hashSessionId = (sessionId) => {
    return createHash("sha256").update(sessionId).digest("hex");
};
//# sourceMappingURL=hashWithSha.js.map