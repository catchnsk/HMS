import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function createAuditLog(params: {
  userId: string;
  action: "CREATE" | "UPDATE" | "DELETE";
  entityType: string;
  entityId: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  ipAddress?: string | null;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      oldValues: (params.oldValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      newValues: (params.newValues as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      ipAddress: params.ipAddress ?? null,
    },
  });
}
