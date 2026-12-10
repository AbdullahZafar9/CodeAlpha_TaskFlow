import { apiError, parseBody } from "@/lib/api";
import { logActivity, notifyUser } from "@/lib/activity";
import { requireUser } from "@/lib/auth";
import { assertCardAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { commentSchema } from "@/lib/validators";

export async function POST(request: Request, context: RouteContext<"/api/cards/[id]/comments">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const card = await assertCardAccess(id, user.id);
    const { body } = await parseBody(request, commentSchema);

    const comment = await prisma.comment.create({
      data: { cardId: id, authorId: user.id, body },
      select: {
        id: true,
        body: true,
        createdAt: true,
        author: { select: { id: true, name: true, avatarColor: true } },
      },
    });

    await logActivity({
      projectId: card.projectId,
      actorId: user.id,
      type: "comment.created",
      cardId: id,
      cardTitle: card.title,
      meta: { excerpt: body.slice(0, 80) },
    });
    await emitProjectEvent(card.projectId, "comment.created");

    const watchers = new Set(
      [card.assigneeId, card.createdById].filter(
        (watcherId): watcherId is string => Boolean(watcherId) && watcherId !== user.id,
      ),
    );

    for (const watcherId of watchers) {
      await notifyUser({
        userId: watcherId,
        type: "comment.created",
        title: `${user.name} commented on “${card.title}”`,
        body: body.slice(0, 120),
        href: `/w/${card.project.workspace.slug}/p/${card.projectId}?card=${id}`,
      });
    }

    return Response.json(
      {
        ...comment,
        createdAt: comment.createdAt.toISOString(),
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
