import type { NextFunction, Request, Response } from "express";
export declare const createApiKeyController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const getApiKeysController: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const revokeApiKeyController: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=keyController.d.ts.map