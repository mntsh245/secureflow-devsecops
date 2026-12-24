import type { NextFunction, Request, Response } from "express";
import { validateSessionToken } from "../services/auth/session.service";
import { AppError } from "../utils/AppError";
import { SESSION_COOKIE_NAME } from "../utils/cookies";

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!rawToken) {
      next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
      return;
    }

    const validated = await validateSessionToken(rawToken);
    if (!validated) {
      next(
        new AppError("Session is invalid or has expired", 401, "SESSION_EXPIRED"),
      );
      return;
    }

    req.user = validated.user;
    req.authSession = validated.session;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireVerifiedEmail(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
    return;
  }

  if (!req.user.emailVerifiedAt) {
    next(
      new AppError(
        "Please verify your email address before accessing this resource",
        403,
        "EMAIL_NOT_VERIFIED",
      ),
    );
    return;
  }

  next();
}
