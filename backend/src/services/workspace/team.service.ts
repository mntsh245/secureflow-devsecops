import type { WorkspaceRole } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import type { AuthenticatedUser } from "../../types/express";
import { AppError } from "../../utils/AppError";
import { generateOpaqueToken, hashToken } from "../../utils/crypto";
import { emailService } from "../auth/email.service";

export async function listTeam(workspaceId: string) {
  const [members, invitations] = await prisma.$transaction([
    prisma.workspaceMember.findMany({
      where: { workspaceId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            emailVerifiedAt: true,
          },
        },
      },
    }),
    prisma.invitation.findMany({
      where: {
        workspaceId,
        acceptedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        createdAt: true,
        invitedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
  ]);

  return {
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      createdAt: m.createdAt,
      user: m.user,
    })),
    invitations,
  };
}

export async function inviteMember(
  workspaceId: string,
  workspaceName: string,
  inviter: AuthenticatedUser,
  input: { email: string; role: WorkspaceRole },
) {
  const normalizedEmail = input.email.toLowerCase();

  const existingMember = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId,
      user: { email: normalizedEmail },
    },
    select: { id: true },
  });

  if (existingMember) {
    throw new AppError(
      "This user is already a member of the workspace",
      409,
      "ALREADY_MEMBER",
    );
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000,
  );

  // Revoke any previous pending invite for the same email in this workspace.
  await prisma.invitation.updateMany({
    where: {
      workspaceId,
      email: normalizedEmail,
      acceptedAt: null,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });

  const invitation = await prisma.invitation.create({
    data: {
      workspaceId,
      email: normalizedEmail,
      role: input.role,
      tokenHash,
      invitedById: inviter.id,
      expiresAt,
    },
    select: {
      id: true,
      email: true,
      role: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  await emailService.sendWorkspaceInvitationEmail(
    normalizedEmail,
    workspaceName,
    inviter.name,
    input.role,
    rawToken,
  );

  return invitation;
}

export async function acceptInvitation(
  rawToken: string,
  user: AuthenticatedUser,
) {
  const tokenHash = hashToken(rawToken);
  const invite = await prisma.invitation.findUnique({
    where: { tokenHash },
    include: {
      workspace: { select: { id: true, name: true, slug: true } },
    },
  });

  if (
    !invite ||
    invite.acceptedAt !== null ||
    invite.revokedAt !== null ||
    invite.expiresAt <= new Date()
  ) {
    throw new AppError(
      "This invitation link is invalid or has expired",
      400,
      "INVALID_INVITATION",
    );
  }

  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    throw new AppError(
      "This invitation was issued for a different email address",
      403,
      "INVITATION_EMAIL_MISMATCH",
    );
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.invitation.update({
      where: { id: invite.id },
      data: { acceptedAt: now },
    }),
    prisma.workspaceMember.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: invite.workspaceId,
          userId: user.id,
        },
      },
      create: {
        workspaceId: invite.workspaceId,
        userId: user.id,
        role: invite.role,
      },
      update: {},
    }),
  ]);

  return {
    workspace: invite.workspace,
    role: invite.role,
  };
}

export async function revokeInvitation(
  workspaceId: string,
  invitationId: string,
): Promise<void> {
  const result = await prisma.invitation.updateMany({
    where: {
      id: invitationId,
      workspaceId,
      acceptedAt: null,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
  if (result.count === 0) {
    throw new AppError("Invitation not found", 404, "NOT_FOUND");
  }
}

export async function updateMemberRole(
  workspaceId: string,
  memberId: string,
  role: WorkspaceRole,
) {
  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
  });
  if (!member) {
    throw new AppError("Team member not found", 404, "NOT_FOUND");
  }

  if (member.role === "ADMIN" && role !== "ADMIN") {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: "ADMIN" },
    });
    if (adminCount <= 1) {
      throw new AppError(
        "A workspace must retain at least one ADMIN member",
        400,
        "LAST_ADMIN",
      );
    }
  }

  return prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: {
        select: { id: true, name: true, email: true, emailVerifiedAt: true },
      },
    },
  });
}

export async function removeMember(
  workspaceId: string,
  memberId: string,
): Promise<void> {
  const member = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
  });
  if (!member) {
    throw new AppError("Team member not found", 404, "NOT_FOUND");
  }

  if (member.role === "ADMIN") {
    const adminCount = await prisma.workspaceMember.count({
      where: { workspaceId, role: "ADMIN" },
    });
    if (adminCount <= 1) {
      throw new AppError(
        "Cannot remove the last ADMIN member from the workspace",
        400,
        "LAST_ADMIN",
      );
    }
  }

  await prisma.workspaceMember.delete({ where: { id: memberId } });
}
