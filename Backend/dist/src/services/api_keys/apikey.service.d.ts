export declare const createApiKeyService: (tenantId: string, tenantName: string) => Promise<{
    key: string;
    apiKeyInfo: any;
}>;
export declare const getApiKeysService: (tenantId: string) => Promise<any>;
export declare const revokeApiKeyService: (tenantId: string, api_id: string) => Promise<any>;
//# sourceMappingURL=apikey.service.d.ts.map