import type { Request, Response, NextFunction } from "express";
import ApiError from "../utils/ApiError.js";

export const globalErrors = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  req.log.error(
    {
      err,
      method: req.method,
      url: req.url,
    },
    "Request failed",
  );

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error!",
  });
};