import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { timingSafeEqualString } from "../utils/crypto";

export const INTERNAL_SECRET_HEADER = "x-secureflow-internal-secret";

/**
 * Protects internal CI/CD ingestion endpoints from ordinary browser traffic.
 * Fails closed (503) if INTERNAL_INGEST_SECRET is not configured.
 */
export function requireInternalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const expected = env.INTERNAL_INGEST_SECRET;
  if (!expected) {
    next(
      new AppError(
        "Internal ingestion secret is not configured",
        503,
        "INTEGRATION_NOT_CONFIGURED",
      ),
    );
    return;
  }

  const provided = req.header(INTERNAL_SECRET_HEADER);
  if (!provided || !timingSafeEqualString(provided, expected)) {
    next(new AppError("Unauthorized internal request", 401, "UNAUTHORIZED"));
    return;
  }

  next();
}
