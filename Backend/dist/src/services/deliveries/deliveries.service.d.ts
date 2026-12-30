interface parametersTypes {
    status: string;
    created_at: string;
    delivery_id: string;
}
export declare const createReplayDeliveryService: (tenant_id: string, event_id: string) => Promise<any>;
export declare const getFilterDeliveriesService: (tenant_id: string, filters: parametersTypes) => Promise<any[]>;
export declare const getOneDeliveryService: (tenant_id: string, delivery_id: string) => Promise<any>;
export {};
//# sourceMappingURL=deliveries.service.d.ts.map