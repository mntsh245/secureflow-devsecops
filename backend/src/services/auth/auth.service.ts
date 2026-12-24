import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import type { AuthenticatedUser } from "../../types/express";
import { AppError } from "../../utils/AppError";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../../utils/crypto";
import { emailService } from "./email.service";
import {
  createSession,
  revokeAllUserSessions,
  type CreatedSession,
  type SessionMetadata,
} from "./session.service";

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

async function issueVerificationToken(userId: string): Promise<string> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000,
  );

  // Invalidate any prior unused verification tokens for this user.
  await prisma.emailVerificationToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.emailVerificationToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  return rawToken;
}

async function issuePasswordResetToken(userId: string): Promise<string> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000,
  );

  // Invalidate any prior unused password reset tokens for this user.
  await prisma.passwordResetToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.passwordResetToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  return rawToken;
}

export async function registerUser(
  input: RegisterInput,
  meta: SessionMetadata,
): Promise<{ user: AuthenticatedUser; createdSession: CreatedSession }> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "An account with this email address already exists",
      409,
      "EMAIL_ALREADY_EXISTS",
    );
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
    select: PUBLIC_USER_SELECT,
  });

  const verificationToken = await issueVerificationToken(user.id);
  await emailService.sendVerificationEmail(
    user.email,
    user.name,
    verificationToken,
  );

  const createdSession = await createSession(user.id, meta);

  return { user, createdSession };
}

export async function loginUser(
  input: LoginInput,
  meta: SessionMetadata,
): Promise<{ user: AuthenticatedUser; createdSession: CreatedSession }> {
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...PUBLIC_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!userRecord) {
    // Perform a dummy verify to equalize timing against unknown emails.
    await verifyPassword(
      "$argon2id$v=19$m=65536,t=3,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      input.password,
    );
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  const valid = await verifyPassword(userRecord.passwordHash, input.password);
  if (!valid) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS",
    );
  }

  const { passwordHash: _ignored, ...user } = userRecord;
  const createdSession = await createSession(user.id, {
    ...meta,
    rememberMe: input.rememberMe,
  });

  return { user, createdSession };
}

export async function verifyEmailToken(
  rawToken: string,
): Promise<AuthenticatedUser> {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: { select: PUBLIC_USER_SELECT } },
  });

  if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
    throw new AppError(
      "This verification link is invalid or has expired",
      400,
      "INVALID_VERIFICATION_TOKEN",
    );
  }

  const now = new Date();
  const [, updatedUser] = await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: record.user.emailVerifiedAt ?? now },
      select: PUBLIC_USER_SELECT,
    }),
  ]);

  return updatedUser;
}

export async function resendVerificationEmail(
  user: AuthenticatedUser,
): Promise<void> {
  if (user.emailVerifiedAt) {
    return;
  }
  const token = await issueVerificationToken(user.id);
  await emailService.sendVerificationEmail(user.email, user.name, token);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true },
  });

  // Always return without leaking whether the email exists.
  if (!user) {
    return;
  }

  const resetToken = await issuePasswordResetToken(user.id);
  await emailService.sendPasswordResetEmail(user.email, user.name, resetToken);
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
): Promise<void> {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
    throw new AppError(
      "This password reset link is invalid or has expired",
      400,
      "INVALID_RESET_TOKEN",
    );
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  await prisma.$transaction([
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    // Revoke all active sessions when a password is reset.
    prisma.session.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

export async function updateUserProfile(
  userId: string,
  name: string,
): Promise<AuthenticatedUser> {
  return prisma.user.update({
    where: { id: userId },
    data: { name },
    select: PUBLIC_USER_SELECT,
  });
}

export async function changeUserPassword(
  userId: string,
  currentSessionId: string,
  currentPassword: string,
  newPassword: string,
): Promise<number> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });

  if (!user) {
    throw new AppError("User account not found", 404, "NOT_FOUND");
  }

  const valid = await verifyPassword(user.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError(
      "Current password is incorrect",
      400,
      "INVALID_CURRENT_PASSWORD",
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  // Revoke all other sessions for security after a password change.
  return revokeAllUserSessions(userId, currentSessionId);
}
