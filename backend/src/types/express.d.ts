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

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      authSession?: ActiveSessionContext;
    }
  }
}

export {};
