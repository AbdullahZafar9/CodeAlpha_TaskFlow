import { apiError, parseBody, ValidationError } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { assertCardAccess } from "@/lib/permissions";
import { prisma, TX_OPTIONS } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { moveCardSchema } from "@/lib/validators";

export async function PATCH(request: Request, context: RouteContext<"/api/cards/[id]/move">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const card = await assertCardAccess(id, user.id);
    const { toListId, toIndex } = await parseBody(request, moveCardSchema);

    const destination = await prisma.list.findUnique({
      where: { id: toListId },
      select: { id: true, name: true, projectId: true },
    });

    if (!destination || destination.projectId !== card.projectId) {
      throw new ValidationError("You can only move cards within the same project");
    }

    await prisma.$transaction(async (tx) => {
      if (destination.id === card.listId) {
        const siblings = await tx.card.findMany({
          where: { listId: card.listId, archived: false, id: { not: card.id } },
          orderBy: { position: "asc" },
          select: { id: true },
        });

        const target = Math.max(0, Math.min(toIndex, siblings.length));
        siblings.splice(target, 0, { id: card.id });

        for (const [index, sibling] of siblings.entries()) {
          await tx.card.update({ where: { id: sibling.id }, data: { position: index } });
        }
        return;
      }

      await tx.card.updateMany({
        where: { listId: card.listId, position: { gt: card.position } },
        data: { position: { decrement: 1 } },
      });
      await tx.card.updateMany({
        where: { listId: destination.id, position: { gte: toIndex } },
        data: { position: { increment: 1 } },
      });
      await tx.card.update({
        where: { id },
        data: { listId: destination.id, position: toIndex },
      });
    }, TX_OPTIONS);

    await logActivity({
      projectId: card.projectId,
      actorId: user.id,
      type: "card.moved",
      cardId: id,
      cardTitle: card.title,
      meta: { from: card.list.name, to: destination.name },
    });
    await emitProjectEvent(card.projectId, "card.moved");

    return Response.json({ ok: true, listId: destination.id, position: toIndex });
  } catch (error) {
    return apiError(error);
  }
}
