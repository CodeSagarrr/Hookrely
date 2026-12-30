export declare function sign(secret: string, timestamp: string, body: Buffer): string | null;
export declare function verify(rawBody: string, header: any, secret: string, toleranceSec?: number): boolean;
//# sourceMappingURL=hmac_sha256.d.ts.map