import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { assertListAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { listSchema } from "@/lib/validators";

export async function PATCH(request: Request, context: RouteContext<"/api/lists/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const list = await assertListAccess(id, user.id);
    const { name } = await parseBody(request, listSchema);

    const updated = await prisma.list.update({
      where: { id },
      data: { name },
      select: { id: true, name: true },
    });

    await emitProjectEvent(list.projectId, "list.changed");
    return Response.json(updated);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/lists/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const list = await assertListAccess(id, user.id);

    await prisma.list.delete({ where: { id } });
    await emitProjectEvent(list.projectId, "list.changed");

    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
