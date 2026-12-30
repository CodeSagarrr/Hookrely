import pino from 'pino';
const isDev = process.env.NODE_ENV !== 'production';
// Define options safely
const pinoOptions = {
    level: process.env.LOG_LEVEL ?? (isDev ? "debug" : "info"),
    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            'res.headers["set-cookie"]',
            "*.password",
            "*.password_hash",
            "*.secret",
            "*.api_key",
        ],
        censor: "[REDACTED]",
    },
};
// Handle transport separate from configurations to avoid deprecation warnings
export const logger = isDev
    ? pino(pinoOptions, pino.transport({ target: "pino-pretty", options: { colorize: true, translateTime: ":HHMM:ss" } }))
    : pino(pinoOptions);
//# sourceMappingURL=logger.js.map