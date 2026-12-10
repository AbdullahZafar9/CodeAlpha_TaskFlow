import { apiError, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceMember } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { labelSchema } from "@/lib/validators";
import { z } from "zod";

const createLabelSchema = labelSchema.extend({ workspaceId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { workspaceId, name, color } = await parseBody(request, createLabelSchema);

    await assertWorkspaceMember(workspaceId, user.id);

    const label = await prisma.label.create({
      data: { workspaceId, name, color },
      select: { id: true, name: true, color: true },
    });

    return Response.json(label, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
