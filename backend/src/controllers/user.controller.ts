import type { Request, Response } from "express";
import {
  changeUserPassword,
  updateUserProfile,
} from "../services/auth/auth.service";
import {
  listActiveSessions,
  revokeSessionById,
} from "../services/auth/session.service";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { clearCsrfCookie, clearSessionCookie } from "../utils/cookies";

export const getMeController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ user: req.user });
  },
);

export const updateMeController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const user = await updateUserProfile(req.user!.id, req.body.name);
    res.status(200).json({ user, message: "Profile updated successfully" });
  },
);

export const changePasswordController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const revokedCount = await changeUserPassword(
      req.user!.id,
      req.authSession!.id,
      req.body.currentPassword,
      req.body.newPassword,
    );
    res.status(200).json({
      message: "Password updated successfully",
      revokedOtherSessions: revokedCount,
    });
  },
);

export const listSessionsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const sessions = await listActiveSessions(
      req.user!.id,
      req.authSession!.id,
    );
    res.status(200).json({ sessions });
  },
);

export const revokeSessionController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const sessionId = req.params.id;
    const revoked = await revokeSessionById(sessionId, req.user!.id);

    if (!revoked) {
      throw new AppError("Session not found", 404, "SESSION_NOT_FOUND");
    }

    if (sessionId === req.authSession!.id) {
      clearSessionCookie(res);
      clearCsrfCookie(res);
    }

    res.status(200).json({
      message: "Session revoked",
      loggedOutCurrent: sessionId === req.authSession!.id,
    });
  },
);
