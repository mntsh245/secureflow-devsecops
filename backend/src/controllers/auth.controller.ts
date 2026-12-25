import type { Request, Response } from "express";
import {
  loginUser,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordWithToken,
  verifyEmailToken,
} from "../services/auth/auth.service";
import {
  revokeAllUserSessions,
  revokeSessionById,
  rotateSession,
} from "../services/auth/session.service";
import { recordAuditEvent } from "../services/audit.service";
import { asyncHandler } from "../utils/asyncHandler";
import {
  clearCsrfCookie,
  clearSessionCookie,
  issueCsrfCookie,
  setSessionCookie,
} from "../utils/cookies";

function extractSessionMeta(req: Request) {
  return {
    userAgent: req.header("user-agent"),
    ipAddress: req.ip,
  };
}

export const csrfController = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const csrfToken = issueCsrfCookie(res);
    res.status(200).json({ csrfToken });
  },
);

export const registerController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { user, createdSession } = await registerUser(
      req.body,
      extractSessionMeta(req),
    );
    setSessionCookie(res, createdSession.rawToken, createdSession.session.expiresAt);
    const csrfToken = issueCsrfCookie(res);
    await recordAuditEvent({
      actorUserId: user.id,
      action: "auth.register",
      resourceType: "user",
      resourceId: user.id,
      ipAddress: req.ip,
    });
    res.status(201).json({
      user,
      csrfToken,
      message:
        "Account created. Please check your email to verify your address.",
    });
  },
);

export const loginController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { user, createdSession } = await loginUser(
      req.body,
      extractSessionMeta(req),
    );
    setSessionCookie(res, createdSession.rawToken, createdSession.session.expiresAt);
    const csrfToken = issueCsrfCookie(res);
    await recordAuditEvent({
      actorUserId: user.id,
      action: "auth.login",
      resourceType: "user",
      resourceId: user.id,
      ipAddress: req.ip,
    });
    res.status(200).json({ user, csrfToken });
  },
);

export const logoutController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (req.authSession && req.user) {
      await revokeSessionById(req.authSession.id, req.user.id);
    }
    clearSessionCookie(res);
    clearCsrfCookie(res);
    res.status(200).json({ message: "Logged out successfully" });
  },
);

export const logoutAllController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (req.user) {
      await revokeAllUserSessions(req.user.id);
    }
    clearSessionCookie(res);
    clearCsrfCookie(res);
    res.status(200).json({ message: "Logged out from all active sessions" });
  },
);

export const refreshController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const session = req.authSession!;
    const user = req.user!;
    const rotated = await rotateSession(
      session.id,
      user.id,
      session.rememberMe,
      extractSessionMeta(req),
    );
    setSessionCookie(res, rotated.rawToken, rotated.session.expiresAt);
    const csrfToken = issueCsrfCookie(res);
    res.status(200).json({ user, csrfToken });
  },
);

export const verifyEmailController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const user = await verifyEmailToken(req.body.token);
    res.status(200).json({
      user,
      message: "Email address verified successfully",
    });
  },
);

export const resendVerificationController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await resendVerificationEmail(req.user!);
    res.status(200).json({
      message: "If your email is not yet verified, a verification link has been sent.",
    });
  },
);

export const forgotPasswordController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await requestPasswordReset(req.body.email);
    res.status(200).json({
      message:
        "If an account exists for that email address, a password reset link has been sent.",
    });
  },
);

export const resetPasswordController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await resetPasswordWithToken(req.body.token, req.body.password);
    clearSessionCookie(res);
    clearCsrfCookie(res);
    res.status(200).json({
      message: "Password reset successfully. Please sign in with your new password.",
    });
  },
);
