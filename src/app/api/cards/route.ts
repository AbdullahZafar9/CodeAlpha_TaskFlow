import { apiError, parseBody } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { assertListAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { cardSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { listId, title } = await parseBody(request, cardSchema);
    const list = await assertListAccess(listId, user.id);

    const count = await prisma.card.count({ where: { listId, archived: false } });
    const card = await prisma.card.create({
      data: {
        title,
        position: count,
        listId,
        projectId: list.projectId,
        createdById: user.id,
      },
      select: {
        id: true,
        title: true,
        description: true,
        priority: true,
        dueDate: true,
        position: true,
        assigneeId: true,
      },
    });

    await logActivity({
      projectId: list.projectId,
      actorId: user.id,
      type: "card.created",
      cardId: card.id,
      cardTitle: card.title,
    });
    await emitProjectEvent(list.projectId, "card.created");

    return Response.json(
      {
        ...card,
        dueDate: card.dueDate?.toISOString() ?? null,
        labelIds: [],
        commentCount: 0,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
