import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { joinSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { inviteCode } = await parseBody(request, joinSchema);

    const workspace = await prisma.workspace.findUnique({
      where: { inviteCode: inviteCode.toUpperCase() },
      select: { id: true, slug: true, name: true },
    });

    if (!workspace) {
      return Response.json({ error: "That invite code doesn't match a workspace" }, { status: 404 });
    }

    await prisma.membership.upsert({
      where: { userId_workspaceId: { userId: user.id, workspaceId: workspace.id } },
      create: { userId: user.id, workspaceId: workspace.id, role: "MEMBER" },
      update: {},
    });

    return Response.json({ slug: workspace.slug, name: workspace.name });
  } catch (error) {
    return apiError(error);
  }
}
