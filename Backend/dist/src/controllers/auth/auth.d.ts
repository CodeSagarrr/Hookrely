import type { Request, Response, NextFunction } from "express";
export declare const createTenantController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const createLoginController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getUserController: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=auth.d.ts.map