import type { NextFunction, Request, RequestHandler, Response } from "express";

type AsyncHandlerFn = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

export function asyncHandler(fn: AsyncHandlerFn): RequestHandler {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
}
