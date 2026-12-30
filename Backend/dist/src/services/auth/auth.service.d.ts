export declare const createTenantsService: (tenantName: string, email: string, password: string) => Promise<{
    tenant: any;
    user: any;
}>;
export declare const createLoginService: (email: string, password: string) => Promise<any>;
export declare const getUserService: (sessionId: string) => Promise<any>;
//# sourceMappingURL=auth.service.d.ts.map