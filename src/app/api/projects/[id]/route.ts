import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceMember } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { projectSchema } from "@/lib/validators";

const updateProjectSchema = projectSchema.partial();

async function projectWorkspace(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, workspaceId: true, name: true },
  });
}

export async function PATCH(request: Request, context: RouteContext<"/api/projects/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const project = await projectWorkspace(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });

    await assertWorkspaceMember(project.workspaceId, user.id);
    const data = await parseBody(request, updateProjectSchema);

    const updated = await prisma.project.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        color: data.color,
      },
      select: { id: true, name: true, description: true, color: true },
    });

    return Response.json(updated);
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext<"/api/projects/[id]">) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const project = await projectWorkspace(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });

    const membership = await assertWorkspaceMember(project.workspaceId, user.id);
    if (membership.role === "MEMBER") {
      return Response.json({ error: "Only owners and admins can delete projects" }, { status: 403 });
    }

    await prisma.project.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
