import type { CookieOptions, Response } from "express";
import { env } from "../config/env";
import { generateOpaqueToken } from "./crypto";

export const SESSION_COOKIE_NAME = "sf_session";
export const CSRF_COOKIE_NAME = "sf_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

const baseCookieOptions: CookieOptions = {
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
};

export function setSessionCookie(
  res: Response,
  rawToken: string,
  expiresAt: Date,
): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    ...baseCookieOptions,
    httpOnly: true,
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    ...baseCookieOptions,
    httpOnly: true,
  });
}

export function issueCsrfCookie(res: Response): string {
  const token = generateOpaqueToken(32);
  res.cookie(CSRF_COOKIE_NAME, token, {
    ...baseCookieOptions,
    httpOnly: false, // Readable by same-origin SPA to echo in X-CSRF-Token header.
  });
  return token;
}

export function clearCsrfCookie(res: Response): void {
  res.clearCookie(CSRF_COOKIE_NAME, {
    ...baseCookieOptions,
    httpOnly: false,
  });
}
