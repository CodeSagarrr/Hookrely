import { describe, it, expect } from "vitest";
import { sendSafeHttpRequest } from "../services/safe-http-sender.js";
const MOCK_URL = "https://remind-saving-ebony-imagination.trycloudflare.com/webhook"; // Ensure this matches the mock receiver's URL
describe("sendSafeHttpRequest", () => {
    it("should handle HTTP 200", async () => {
        const result = await sendSafeHttpRequest(`${MOCK_URL}?status=200`, {
            method: "POST",
        });
        expect(result.ok).toBe(true);
        expect(result.status).toBe(200);
        expect(result.errorType).toBeNull();
    });
    it("should handle HTTP 500", async () => {
        const result = await sendSafeHttpRequest(`${MOCK_URL}?status=500`, {
            method: "POST",
        });
        expect(result.ok).toBe(false);
        expect(result.status).toBe(500);
        expect(result.errorType).toBe("http_error");
    });
    it("should not follow redirects", async () => {
        const result = await sendSafeHttpRequest(`${MOCK_URL}?status=302`, {
            method: "POST",
        });
        expect(result.status).toBe(302);
        expect(result.errorType).toBe("http_error");
    });
    it("should timeout after 10 seconds", async () => {
        const result = await sendSafeHttpRequest(`${MOCK_URL}?delay=12000`, { method: "POST" });
        expect(result.ok).toBe(false);
        expect(result.errorType).toBe("timeout");
    }, 15000);
    it("should return connection_error for a closed port", async () => {
        const result = await sendSafeHttpRequest("https://example.com:/webhook", { method: "POST" });
        console.log(result);
        expect(result.ok).toBe(false);
        expect(result.errorType).toBe("connection_error");
    });
    it("should reject private IP addresses", async () => {
        const result = await sendSafeHttpRequest("http://127.0.0.1:4000/webhook", { method: "POST" });
        expect(result.ok).toBe(false);
        expect(result.errorType).toBe("blocked_target");
    });
    it("should limit response snippet to 2048 bytes", async () => {
        const result = await sendSafeHttpRequest(`${MOCK_URL}?size=10485760`, { method: "POST" });
        expect(result.ok).toBe(true);
        expect(new TextEncoder().encode(result.snippet).length)
            .toBeLessThanOrEqual(2048);
    });
});
//# sourceMappingURL=safe-http-sender.test.js.map