import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

export async function listNotifications(
  workspaceId: string,
  userId: string,
  unreadOnly = false,
) {
  const [notifications, unreadCount] = await prisma.$transaction([
    prisma.notification.findMany({
      where: {
        workspaceId,
        userId,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({
      where: { workspaceId, userId, isRead: false },
    }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead(
  workspaceId: string,
  userId: string,
  notificationId: string,
) {
  const updated = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      workspaceId,
      userId,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  if (updated.count === 0) {
    throw new AppError("Notification not found", 404, "NOT_FOUND");
  }

  return prisma.notification.findFirst({
    where: { id: notificationId, workspaceId, userId },
  });
}
