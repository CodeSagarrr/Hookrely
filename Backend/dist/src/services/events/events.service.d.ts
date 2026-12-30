interface parametersTypes {
    status: string;
    created_at: string;
    event_id: string;
}
export declare const createEventOrDeliveryService: (tenant_id: string, endpoint_id: string, idempotencyKey: string | null, event_type: string, payLoad: any) => Promise<{
    event: any;
    delivery: any;
    is_replay: boolean;
}>;
export declare const getFilterEventsService: (tenant_id: string, filters?: parametersTypes | undefined) => Promise<any[]>;
export declare const getEventService: (tenant_id: string, event_id: string) => Promise<any>;
export {};
//# sourceMappingURL=events.service.d.ts.map