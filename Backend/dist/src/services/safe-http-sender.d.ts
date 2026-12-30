import { type RequestInit } from "undici";
export declare function sendSafeHttpRequest(url: string, options: RequestInit): Promise<{
    ok: boolean;
    status: number;
    snippet: string;
    durationMs: number;
    errorType: string;
    errorMessage: string;
} | {
    ok: true;
    status: number;
    bytes: number;
    snippet: string;
    durationMs: number;
    errorType: null;
    errorMessage: null;
} | {
    ok: boolean;
    status: null;
    snippet: string;
    durationMs: number;
    errorType: string;
    errorMessage: string;
}>;
//# sourceMappingURL=safe-http-sender.d.ts.map