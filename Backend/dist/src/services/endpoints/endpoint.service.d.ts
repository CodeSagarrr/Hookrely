interface EndpointPayload {
    url: string;
    description?: string;
}
interface UpdateEndpointPayLoad {
    url?: string;
    description?: string;
    status?: string;
}
export declare const createEndpointService: (tenant_id: string, payLoad: EndpointPayload) => Promise<any>;
export declare const getEndpointsService: (tenant_id: string) => Promise<any[]>;
export declare const getEndpointByIdService: (tenant_id: string, id: string) => Promise<any>;
export declare const updateEndpointService: (tenant_id: string, id: string, payLoad: UpdateEndpointPayLoad) => Promise<any>;
export declare const rotatingSecretService: (tenant_id: string, id: string) => Promise<any>;
export {};
//# sourceMappingURL=endpoint.service.d.ts.map