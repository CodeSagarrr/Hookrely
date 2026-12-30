import type { Client } from "pg";
export declare const createEvent: (db: Client, tenant_id: string, endpoint_id: string, event_type: string, payload: any, idempotencyKey: string | null) => Promise<any>;
export declare const findEventByKey: (db: Client, tenant_id: string, key: string) => Promise<any>;
export declare const findFilteredEvents: (query: string, values: string[]) => Promise<any[]>;
export declare const findOneEventsById: (tenant_id: string, event_id: string) => Promise<any>;
export declare const findEventsByIdWithDeliveryOrEndpoint: (tenant_id: string, event_id: string) => Promise<any>;
//# sourceMappingURL=events.d.ts.map