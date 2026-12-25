import type { WorkspaceRole } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ActiveSessionContext {
  id: string;
  userId: string;
  rememberMe: boolean;
  expiresAt: Date;
  lastActiveAt: Date;
  createdAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
}

export interface ActiveWorkspaceContext {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      authSession?: ActiveSessionContext;
      workspace?: ActiveWorkspaceContext;
      rawBody?: Buffer;
    }
  }
}

export {};
