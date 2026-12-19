import type { NotificationType, Prisma, Role } from "@prisma/client";
import { prisma } from "../lib/prisma";

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "INFO",
      link: params.link,
    },
  });
}

export async function notifyUsers(
  userIds: string[],
  params: {
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
  }
) {
  if (userIds.length === 0) return;
  const uniqueIds = Array.from(new Set(userIds));
  await prisma.notification.createMany({
    data: uniqueIds.map((userId) => ({
      userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "INFO",
      link: params.link,
    })),
  });
}

export async function logAudit(params: {
  actorId: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  details?: Prisma.InputJsonValue;
}) {
  return prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
    },
  });
}
