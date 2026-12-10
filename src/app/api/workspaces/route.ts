import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { workspaceSchema } from "@/lib/validators";
import { createWorkspaceWithStarterData } from "@/lib/workspace";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { name } = await parseBody(request, workspaceSchema);

    const { workspace } = await createWorkspaceWithStarterData({
      userId: user.id,
      name,
    });

    // Keep the palette deterministic for each new workspace.
    return Response.json(
      { id: workspace.id, slug: workspace.slug, name: workspace.name },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
