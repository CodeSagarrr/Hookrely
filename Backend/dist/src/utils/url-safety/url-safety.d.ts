export type UrlSafetyOptions = {
    allowHttpTargets?: boolean;
    allowPrivateTargets?: boolean;
};
export type UrlValidationResult = {
    valid: true;
    url: URL;
} | {
    valid: false;
    reason: string;
};
export declare const isBlockedAddress: (ip: string, allowPrivateTargets?: boolean) => boolean;
export declare const validateEndpointUrl: (input: string, options?: UrlSafetyOptions) => UrlValidationResult;
//# sourceMappingURL=url-safety.d.ts.map