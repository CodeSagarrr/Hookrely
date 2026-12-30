const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];
export const verifyOrigin = (req, res, next) => {
    if (SAFE_METHODS.includes(req.method)) {
        return next();
    }
    const requestOrigin = req.get("Origin") || req.get("Referer");
    if (!requestOrigin) {
        return res.status(403).json({
            success: false,
            code: "csrf_failed",
        });
    }
    try {
        const origin = new URL(requestOrigin).origin;
        const trustedOrigin = new URL(process.env.WEB_ORIGIN).origin;
        if (origin !== trustedOrigin) {
            return res.status(403).json({
                success: false,
                code: "csrf_failed",
            });
        }
        next();
    }
    catch {
        return res.status(403).json({
            success: false,
            code: "csrf_failed",
        });
    }
};
//# sourceMappingURL=verify-origin.js.map