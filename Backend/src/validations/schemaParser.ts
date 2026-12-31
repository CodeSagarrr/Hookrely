import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodType } from "zod";
import ApiError from "../utils/ApiError.js";

export const SchemaParser =
  (schema: ZodType) =>
  async (req: Request ,res: Response , next: NextFunction) => {
    try {
      const body_parsed = await schema.safeParseAsync(req.body);
      req.body = body_parsed.data;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issue = error!.issues[0];
        const err = {
          code: issue?.code,
          path: issue?.path,
          message: issue?.message,
        };
        req.log.error({ error: err }, "Validation error occured!");
        throw new ApiError(400, JSON.stringify(err));
      }
    }
  };
