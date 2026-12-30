import type { Request, Response, NextFunction } from "express";
type allowProps = "session" | "apiKey";
interface authProp {
    allow: allowProps[];
}
export declare const authenticate: ({ allow }: authProp) => (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>> | Response<any, Record<string, any>>;
export {};
//# sourceMappingURL=authenticate.d.ts.map