import { apiError, parseBody, ValidationError } from "@/lib/api";
import { logActivity, notifyUser } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { getCardDetail } from "@/lib/data";
import { assertCardAccess } from "@/lib/permissions";
import { prisma, TX_OPTIONS } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { cardUpdateSchema } from "@/lib/validators";

export async function GET(_request: Request, context: RouteContext<"/api/cards/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const detail = await getCardDetail(id, user.id);
    if (!detail) return Response.json({ error: "Card not found" }, { status: 404 });

    return Response.json(detail);
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext<"/api/cards/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const card = await assertCardAccess(id, user.id);
    const data = await parseBody(request, cardUpdateSchema);
    const workspaceId = card.project.workspaceId;

    if (data.assigneeId) {
      const membership = await prisma.membership.findUnique({
        where: { userId_workspaceId: { userId: data.assigneeId, workspaceId } },
        select: { id: true },
      });
      if (!membership) throw new ValidationError("Assignee must be a member of this workspace");
    }

    if (data.labelIds) {
      const labels = await prisma.label.findMany({
        where: { id: { in: data.labelIds }, workspaceId },
        select: { id: true },
      });
      if (labels.length !== new Set(data.labelIds).size) {
        throw new ValidationError("One or more labels are invalid");
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.labelIds) {
        await tx.cardLabel.deleteMany({ where: { cardId: id } });
        if (data.labelIds.length > 0) {
          await tx.cardLabel.createMany({
            data: data.labelIds.map((labelId) => ({ cardId: id, labelId })),
          });
        }
      }

      return tx.card.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description,
          priority: data.priority,
          dueDate: data.dueDate === undefined ? undefined : data.dueDate ? new Date(data.dueDate) : null,
          assigneeId: data.assigneeId,
          archived: data.archived,
        },
        select: {
          id: true,
          title: true,
          description: true,
          priority: true,
          dueDate: true,
          position: true,
          listId: true,
          assigneeId: true,
          archived: true,
          labels: { select: { labelId: true } },
        },
      });
    }, TX_OPTIONS);

    const assignmentChanged =
      data.assigneeId !== undefined && data.assigneeId !== card.assigneeId;

    await logActivity({
      projectId: card.projectId,
      actorId: user.id,
      type: assignmentChanged ? "card.assigned" : "card.updated",
      cardId: id,
      cardTitle: updated.title,
      meta: { fields: Object.keys(data) },
    });

    if (assignmentChanged && updated.assigneeId && updated.assigneeId !== user.id) {
      await notifyUser({
        userId: updated.assigneeId,
        type: "card.assigned",
        title: `${user.name} assigned you a card`,
        body: `${updated.title} · ${card.project.name}`,
        href: `/w/${card.project.workspace.slug}/p/${card.projectId}`,
      });
    }

    await emitProjectEvent(card.projectId, "card.updated");

    return Response.json({
      ...updated,
      dueDate: updated.dueDate?.toISOString() ?? null,
      labelIds: updated.labels.map((label) => label.labelId),
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/cards/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const card = await assertCardAccess(id, user.id);

    await prisma.card.delete({ where: { id } });
    await logActivity({
      projectId: card.projectId,
      actorId: user.id,
      type: "card.deleted",
      cardTitle: card.title,
    });
    await emitProjectEvent(card.projectId, "card.deleted");

    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
