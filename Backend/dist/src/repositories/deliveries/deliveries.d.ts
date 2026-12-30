import { Client } from "pg";
interface parametersType {
    tenant_id: string;
    event_id: string;
    endpoint_id: string;
    max_attempts: number;
}
export declare const createDelivery: (db: Client, parameters: parametersType) => Promise<any>;
export declare const createDeliveryReplay: (...args: (string | number | boolean)[]) => Promise<any>;
export declare const findDeliveryById: (db: Client, tenant_id: string, event_id: string) => Promise<any[]>;
export declare const getFilterDeliveries: (query: string, values: string[]) => Promise<any[]>;
export declare const findOneDeliveryById: (tenant_id: string, delivery_id: string) => Promise<any>;
export {};
//# sourceMappingURL=deliveries.d.ts.map