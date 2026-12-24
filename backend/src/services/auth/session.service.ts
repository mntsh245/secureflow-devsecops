import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import type {
  ActiveSessionContext,
  AuthenticatedUser,
} from "../../types/express";
import { generateOpaqueToken, hashToken } from "../../utils/crypto";

export interface SessionMetadata {
  userAgent?: string;
  ipAddress?: string;
  rememberMe?: boolean;
}

export interface CreatedSession {
  rawToken: string;
  session: ActiveSessionContext;
}

function computeExpiry(rememberMe: boolean): Date {
  const now = Date.now();
  const durationMs = rememberMe
    ? env.SESSION_REMEMBER_TTL_DAYS * 24 * 60 * 60 * 1000
    : env.SESSION_TTL_HOURS * 60 * 60 * 1000;
  return new Date(now + durationMs);
}

export async function createSession(
  userId: string,
  meta: SessionMetadata = {},
): Promise<CreatedSession> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const rememberMe = Boolean(meta.rememberMe);
  const expiresAt = computeExpiry(rememberMe);

  const record = await prisma.session.create({
    data: {
      userId,
      tokenHash,
      rememberMe,
      userAgent: meta.userAgent?.slice(0, 500) ?? null,
      ipAddress: meta.ipAddress?.slice(0, 100) ?? null,
      expiresAt,
    },
    select: {
      id: true,
      userId: true,
      rememberMe: true,
      expiresAt: true,
      lastActiveAt: true,
      createdAt: true,
      userAgent: true,
      ipAddress: true,
    },
  });

  return { rawToken, session: record };
}

export async function validateSessionToken(
  rawToken: string,
): Promise<{ user: AuthenticatedUser; session: ActiveSessionContext } | null> {
  if (!rawToken || rawToken.length < 16) {
    return null;
  }

  const tokenHash = hashToken(rawToken);
  const found = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          emailVerifiedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!found) {
    return null;
  }

  const now = new Date();
  if (found.revokedAt !== null || found.expiresAt <= now) {
    return null;
  }

  // Opportunistically update lastActiveAt if older than 5 minutes.
  if (now.getTime() - found.lastActiveAt.getTime() > 5 * 60 * 1000) {
    await prisma.session.update({
      where: { id: found.id },
      data: { lastActiveAt: now },
    });
    found.lastActiveAt = now;
  }

  return {
    user: found.user,
    session: {
      id: found.id,
      userId: found.userId,
      rememberMe: found.rememberMe,
      expiresAt: found.expiresAt,
      lastActiveAt: found.lastActiveAt,
      createdAt: found.createdAt,
      userAgent: found.userAgent,
      ipAddress: found.ipAddress,
    },
  };
}

export async function rotateSession(
  sessionId: string,
  userId: string,
  rememberMe: boolean,
  meta: Omit<SessionMetadata, "rememberMe">,
): Promise<CreatedSession> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = computeExpiry(rememberMe);
  const now = new Date();

  const updated = await prisma.session.update({
    where: { id: sessionId, userId },
    data: {
      tokenHash,
      expiresAt,
      lastActiveAt: now,
      userAgent: meta.userAgent?.slice(0, 500) ?? undefined,
      ipAddress: meta.ipAddress?.slice(0, 100) ?? undefined,
    },
    select: {
      id: true,
      userId: true,
      rememberMe: true,
      expiresAt: true,
      lastActiveAt: true,
      createdAt: true,
      userAgent: true,
      ipAddress: true,
    },
  });

  return { rawToken, session: updated };
}

export async function revokeSessionById(
  sessionId: string,
  userId: string,
): Promise<boolean> {
  const result = await prisma.session.updateMany({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
  return result.count > 0;
}

export async function revokeAllUserSessions(
  userId: string,
  exceptSessionId?: string,
): Promise<number> {
  const result = await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

export async function listActiveSessions(
  userId: string,
  currentSessionId: string,
) {
  const sessions = await prisma.session.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { lastActiveAt: "desc" },
    select: {
      id: true,
      rememberMe: true,
      userAgent: true,
      ipAddress: true,
      expiresAt: true,
      lastActiveAt: true,
      createdAt: true,
    },
  });

  return sessions.map((session) => ({
    ...session,
    isCurrent: session.id === currentSessionId,
  }));
}
