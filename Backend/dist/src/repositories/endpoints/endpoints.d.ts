export declare const createEndpoint: (tenant_id: string, url: string, signing_secret_enc: string, description?: string) => Promise<any>;
export declare const getEndpointsCount: (tenant_id: string) => Promise<any>;
export declare const getEndpoints: (tenant_id: string) => Promise<any[]>;
export declare const getEndpointById: (tenant_id: string, id: string) => Promise<any>;
export declare const getEndpointByIdAndUpdate: (query: string, values: any[]) => Promise<any>;
export declare const rotateSecretByEndpointId: (tenant_id: string, id: string, signing_secret_enc: string) => Promise<any>;
//# sourceMappingURL=endpoints.d.ts.map