import type { WorkspaceRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

const uuidSchema = z.string().uuid();

export const WORKSPACE_ID_HEADER = "x-workspace-id";

export function extractWorkspaceId(
  req: Request,
  source: "param" | "header" = "header",
): string | null {
  if (source === "param") {
    return typeof req.params.id === "string" ? req.params.id : null;
  }
  const fromHeader = req.header(WORKSPACE_ID_HEADER);
  if (fromHeader) return fromHeader;
  const fromQuery = req.query.workspaceId;
  if (typeof fromQuery === "string") return fromQuery;
  return null;
}

/**
 * Verifies the authenticated user is a member of the requested workspace.
 * Always checks membership against PostgreSQL; never trusts client-supplied roles.
 */
export function requireWorkspaceMember(source: "param" | "header" = "header") {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        next(new AppError("Authentication required", 401, "UNAUTHORIZED"));
        return;
      }

      const rawWorkspaceId = extractWorkspaceId(req, source);
      if (!rawWorkspaceId || !uuidSchema.safeParse(rawWorkspaceId).success) {
        next(
          new AppError(
            source === "param"
              ? "Invalid workspace identifier"
              : "Missing or invalid X-Workspace-Id header",
            400,
            "WORKSPACE_ID_INVALID",
          ),
        );
        return;
      }

      const membership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: rawWorkspaceId,
            userId: req.user.id,
          },
        },
        include: {
          workspace: {
            select: { id: true, name: true, slug: true },
          },
        },
      });

      if (!membership) {
        // Return 403 without disclosing whether another workspace exists.
        next(
          new AppError(
            "You do not have access to this workspace",
            403,
            "WORKSPACE_FORBIDDEN",
          ),
        );
        return;
      }

      req.workspace = {
        id: membership.workspace.id,
        name: membership.workspace.name,
        slug: membership.workspace.slug,
        role: membership.role,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireWorkspaceRole(...allowedRoles: WorkspaceRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspace) {
      next(
        new AppError("Workspace context required", 403, "WORKSPACE_FORBIDDEN"),
      );
      return;
    }

    if (!allowedRoles.includes(req.workspace.role)) {
      next(
        new AppError(
          "Insufficient workspace permissions for this action",
          403,
          "INSUFFICIENT_ROLE",
        ),
      );
      return;
    }

    next();
  };
}
