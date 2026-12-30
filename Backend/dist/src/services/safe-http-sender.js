import { validateEndpointUrl } from "../utils/url-safety/url-safety.js";
import { dnsValidation } from "../utils/url-safety/dns-safety.js";
import { Agent, fetch } from "undici";
function createPinnedLookup(expectedHostname, resolvedAddresses) {
    return (hostname, option, callback) => {
        // 1. Verify hostname
        if (hostname !== expectedHostname) {
            const error = Object.assign(new Error("Hostname mismatch"), {
                code: "ENOTFOUND",
            });
            return callback(error, "", 0);
        }
        // 2. Return all validated addresses if requested
        if (option.all) {
            return callback(null, resolvedAddresses);
        }
        // 3. Otherwise return one validated address
        const address = resolvedAddresses[0];
        if (!address) {
            const error = Object.assign(new Error("No validated IP found"), {
                code: "ENOTFOUND",
            });
            return callback(error, "", 0);
        }
        callback(null, address.address, address.family);
    };
}
function classifyError(error) {
    if (!(error instanceof Error)) {
        return { errorType: "connection_error", errorMessage: "Unknown error" };
    }
    // Handle timeouts (AbortSignal.timeout throws TimeoutError; manual aborts throw AbortError)
    if (error.name === "TimeoutError" || error.name === "AbortError") {
        return { errorType: "timeout", errorMessage: error.message };
    }
    // Handle blocked private/loopback IPs (adjust condition to match your custom validation error)
    if (error.name === "BlockedTargetError" ||
        /blocked|private|loopback|reserved/i.test(error.message)) {
        return { errorType: "blocked_target", errorMessage: error.message };
    }
    // Handle network/socket errors (e.g., ECONNREFUSED, ENOTFOUND, undici fetch failed)
    return {
        errorType: "connection_error",
        errorMessage: error.cause instanceof Error ? error.cause.message : error.message,
    };
}
export async function sendSafeHttpRequest(url, options) {
    const startedAt = performance.now();
    let agent;
    const safeUrl = new URL(url);
    if (!safeUrl.hostname || safeUrl.hostname.length <= 0) {
        throw new Error(`URL is invalid : ${url}`);
    }
    try {
        const validatedIP = validateEndpointUrl(url, {
            allowHttpTargets: true,
            allowPrivateTargets: true,
        });
        if (!validatedIP.valid) {
            throw new Error(`Error : ${validatedIP.reason}`);
        }
        const dnsResult = await dnsValidation(safeUrl.hostname);
        if (!dnsResult || dnsResult.length <= 0) {
            throw new Error(`DNS validation failed : ${safeUrl.hostname}`);
        }
        const pinnedLookup = createPinnedLookup(safeUrl.hostname, dnsResult);
        agent = new Agent({
            connect: {
                lookup: pinnedLookup,
            },
            connectTimeout: 5000,
        });
        const response = await fetch(safeUrl.toString(), {
            ...options,
            dispatcher: agent,
            redirect: "manual",
            signal: AbortSignal.timeout(10000),
        });
        const reader = response.body?.getReader();
        const MAX_BYTES = 2048;
        let bytesRead = 0;
        let chunks = [];
        if (reader) {
            while (bytesRead < MAX_BYTES) {
                const { done, value } = await reader.read();
                if (done) {
                    break;
                }
                if (value) {
                    let remaining = MAX_BYTES - bytesRead;
                    let slice = value.length > remaining ? value.slice(0, remaining) : value;
                    chunks.push(slice);
                    bytesRead += slice.length;
                }
            }
            // Cancel the remaining stream once we have our 2048 bytes
            await reader.cancel().catch(() => { });
        }
        // Properly merge Uint8Array chunks
        const combined = new Uint8Array(bytesRead);
        let offset = 0;
        for (const chunk of chunks) {
            combined.set(chunk, offset);
            offset += chunk.length;
        }
        const snippet = new TextDecoder("utf-8", { fatal: false }).decode(combined);
        const durationMs = Math.round(performance.now() - startedAt);
        // 2. HTTP 500 or 302 (since redirect: "manual" does not follow 3xx, response.ok is false)
        if (!response.ok) {
            return {
                ok: false,
                status: response.status,
                snippet,
                durationMs,
                errorType: "http_error",
                errorMessage: `HTTP ${response.status} ${response.statusText}`.trim(),
            };
        }
        const result = {
            ok: response.ok,
            status: response.status,
            bytes: bytesRead,
            snippet,
            durationMs,
            errorType: null,
            errorMessage: null,
        };
        return result;
    }
    catch (error) {
        console.error("SAFE HTTP SENDER ERROR:", error);
        const durationMs = Math.round(performance.now() - startedAt);
        const { errorType, errorMessage } = classifyError(error);
        return {
            ok: false,
            status: null,
            snippet: "",
            durationMs,
            errorType: errorType, // Hint: classify this properly
            errorMessage: errorMessage,
        };
    }
    finally {
        if (agent) {
            agent.close();
        }
    }
}
//# sourceMappingURL=safe-http-sender.js.map