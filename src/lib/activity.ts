import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

type LogInput = {
  projectId: string;
  actorId: string;
  type: string;
  cardId?: string;
  cardTitle?: string;
  meta?: Prisma.InputJsonValue;
};

export async function logActivity({
  projectId,
  actorId,
  type,
  cardId,
  cardTitle = "",
  meta = {},
}: LogInput) {
  try {
    await prisma.activity.create({
      data: { projectId, actorId, type, cardId, cardTitle, meta },
    });
  } catch (error) {
    console.error("Failed to log activity", error);
  }
}

export async function notifyUser(input: {
  userId: string;
  type: string;
  title: string;
  body?: string;
  href?: string;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body ?? "",
        href: input.href ?? "",
      },
    });
  } catch (error) {
    console.error("Failed to notify user", error);
  }
}
