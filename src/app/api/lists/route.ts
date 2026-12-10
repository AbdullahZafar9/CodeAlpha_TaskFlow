import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceMember } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { emitProjectEvent } from "@/lib/realtime";
import { listSchema } from "@/lib/validators";
import { z } from "zod";

const createListSchema = listSchema.extend({ projectId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { projectId, name } = await parseBody(request, createListSchema);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { workspaceId: true },
    });
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });

    await assertWorkspaceMember(project.workspaceId, user.id);

    const count = await prisma.list.count({ where: { projectId } });
    const list = await prisma.list.create({
      data: { projectId, name, position: count },
      select: { id: true, name: true, position: true },
    });

    await emitProjectEvent(projectId, "list.changed");
    return Response.json(list, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
