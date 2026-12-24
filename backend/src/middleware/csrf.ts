import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  SESSION_COOKIE_NAME,
} from "../utils/cookies";
import { timingSafeEqualString } from "../utils/crypto";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Enforces double-submit CSRF protection on state-changing requests.
 * Checks both the readable CSRF cookie and the X-CSRF-Token header using a
 * constant-time comparison.
 */
export function requireCsrf(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.header(CSRF_HEADER_NAME);

  // Always enforce CSRF if a session cookie is present or on cookie-backed mutations.
  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);
  if (
    !cookieToken ||
    !headerToken ||
    !timingSafeEqualString(cookieToken, headerToken)
  ) {
    next(
      new AppError(
        hasSessionCookie
          ? "Invalid or missing CSRF token"
          : "CSRF verification failed. Refresh and try again.",
        403,
        "CSRF_INVALID",
      ),
    );
    return;
  }

  next();
}
