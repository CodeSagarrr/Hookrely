import type { Request } from "express";

export interface Principle {
    userId ?: string | undefined,
    tenantId ?: string | undefined,
    authMethod : "session" | "apiKey"
}

declare global {
    namespace Express {
        interface Request {
            principle : Principle
        }
    }
}