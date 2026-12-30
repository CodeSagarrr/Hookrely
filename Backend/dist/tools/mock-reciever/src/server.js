import { createServer, IncomingMessage, ServerResponse } from "node:http";
import dotenv from "dotenv";
dotenv.config();
const hostname = "127.0.0.1";
const port = Number(process.env.MOCK_RECEIVER_PORT) || 3000;
const MAX_DELAY_MS = 60_000;
function sendJson(res, statusCode, payload) {
    if (res.writableEnded)
        return;
    res.writeHead(statusCode, { "Content-Type": "application/json" });
    res.end(JSON.stringify(payload));
}
// In-memory store: eventId -> request count
const eventCounts = new Map();
function extractEventId(headers) {
    const rawHeader = headers["hookrelay-event-id"];
    if (typeof rawHeader === "string" && rawHeader.trim() !== "") {
        return rawHeader.trim();
    }
    if (Array.isArray(rawHeader) &&
        rawHeader.length > 0 &&
        rawHeader[0]?.trim() !== "") {
        return rawHeader[0]?.trim() ?? null;
    }
    return null;
}
function recordEventId(eventId) {
    if (!eventId)
        return null;
    const nextCount = (eventCounts.get(eventId) ?? 0) + 1;
    eventCounts.set(eventId, nextCount);
    return nextCount;
}
const server = createServer((req, res) => {
    const timestamp = new Date().toISOString();
    const headers = req.headers;
    const parsedURL = new URL(req.url ?? "/", `http://${req.headers.host ?? hostname}`);
    const pathName = parsedURL.pathname;
    // 1. Read & validate query parameters
    if (pathName === "/webhook" && req.method === "POST") {
        const rawStatus = parsedURL.searchParams.get("status");
        const rawDelay = parsedURL.searchParams.get("delay");
        const rawFailureRate = parsedURL.searchParams.get("failureRate");
        // const size = Number(parsedURL.searchParams.get("size") ?? 0);
        // if (size > 0) {
        //   res.setHeader("Content-Type", "text/plain");
        //   return res.end("A".repeat(size));
        // }
        const hrEventId = extractEventId(headers);
        const attemptCount = recordEventId(hrEventId);
        if (hrEventId) {
            console.log(`[${timestamp}] ${hrEventId} → ${attemptCount} request(s)`);
        }
        else {
            console.warn(`[${timestamp}] Received webhook without Hookrelay-Event-Id header`);
        }
        const queryStatus = rawStatus !== null
            ? Number(rawStatus)
            : Number(process.env.MOCK_RECEIVER_STATUS);
        if (!Number.isInteger(queryStatus) ||
            queryStatus < 100 ||
            queryStatus > 599) {
            sendJson(res, 400, {
                error: "Invalid 'status': must be an HTTP status code (100-599).",
            });
            return;
        }
        const delay = rawDelay !== null
            ? Number(rawDelay)
            : Number(process.env.MOCK_RECEIVER_DELAY);
        if (!Number.isFinite(delay) || delay < 0 || delay > MAX_DELAY_MS) {
            sendJson(res, 400, {
                error: `Invalid 'delay': must be between 0 and ${MAX_DELAY_MS}ms.`,
            });
            return;
        }
        const failureRate = rawFailureRate !== null
            ? Number(rawFailureRate)
            : Number(process.env.MOCK_RECEIVER_FAILURE_RATE);
        if (!Number.isFinite(failureRate) || failureRate < 0 || failureRate > 1) {
            sendJson(res, 400, {
                error: "Invalid 'failureRate': must be a number between 0 and 1.",
            });
            return;
        }
        // 2. Read request body stream first
        let body = "";
        req.on("data", (chunk) => {
            body += chunk.toString();
        });
        req.on("error", (err) => {
            console.error(`[${timestamp}] Request stream error:`, err.message);
        });
        res.on("error", (err) => {
            console.error(`[${timestamp}] Response stream error:`, err.message);
        });
        req.on("end", () => {
            let parsedBody = {};
            try {
                parsedBody = body ? JSON.parse(body) : {};
            }
            catch {
                sendJson(res, 400, { error: "Invalid JSON body" });
                return;
            }
            // 3. Apply delay before responding
            const timer = setTimeout(() => {
                // 4. Apply forced status or random failure logic
                if (queryStatus >= 400) {
                    sendJson(res, queryStatus, {
                        receivedAt: timestamp,
                        hrEventId,
                        headers,
                        message: `Server responded with ${queryStatus} code`,
                    });
                    return;
                }
                if (Math.random() < failureRate) {
                    sendJson(res, 500, {
                        error: "Simulated Failure",
                        failureRate,
                        delayAppliedMs: delay,
                        receivedAt: timestamp,
                        hrEventId,
                        headers,
                    });
                    return;
                }
                sendJson(res, queryStatus, {
                    status: "success",
                    delayAppliedMs: delay,
                    failureRate,
                    receivedAt: timestamp,
                    hrEventId,
                    headers,
                    body: parsedBody,
                });
            }, delay);
            // Clean up timer if the client disconnects before delay completes
            res.on("close", () => clearTimeout(timer));
        });
    }
    else if (pathName === "/stats" && req.method === "GET") {
        const events = Object.fromEntries(eventCounts);
        if (!events || Object.keys(events).length === 0) {
            sendJson(res, 200, {
                totalEvents: 0,
                eventCounts: {},
            });
            return;
        }
        const totalEventsRequest = Object.values(events).reduce((acc, curr) => acc + curr, 0);
        const stats = {
            totalRequests: totalEventsRequest,
            events: events,
        };
        sendJson(res, 200, stats);
    }
    else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end("Route not found");
        return;
    }
});
server.on("error", (err) => {
    console.error("Server error:", err.message);
});
server.listen(port, hostname, () => {
    console.log(`Server running at http://${hostname}:${port}`);
});
//# sourceMappingURL=server.js.map