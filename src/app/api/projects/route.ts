import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceMember } from "@/lib/permissions";
import { prisma, TX_OPTIONS } from "@/lib/prisma";
import { projectSchema } from "@/lib/validators";
import { z } from "zod";

const createProjectSchema = projectSchema.extend({
  workspaceId: z.string().min(1),
});

const DEFAULT_LISTS = ["Backlog", "In progress", "Done"];

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { workspaceId, name, description, color } = await parseBody(request, createProjectSchema);

    await assertWorkspaceMember(workspaceId, user.id);

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          name,
          description: description ?? "",
          color: color ?? "#6366f1",
          workspaceId,
        },
      });

      await tx.list.createMany({
        data: DEFAULT_LISTS.map((listName, index) => ({
          name: listName,
          position: index,
          projectId: created.id,
        })),
      });

      await tx.activity.create({
        data: {
          projectId: created.id,
          actorId: user.id,
          type: "project.created",
          cardTitle: created.name,
          meta: { projectName: created.name },
        },
      });

      return created;
    }, TX_OPTIONS);

    return Response.json(
      { id: project.id, name: project.name, color: project.color },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
