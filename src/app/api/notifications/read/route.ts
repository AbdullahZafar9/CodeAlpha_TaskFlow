import { apiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const user = await requireUser();

    let id: string | undefined;
    try {
      const body = (await request.json()) as { id?: string };
      id = body.id;
    } catch {
      id = undefined;
    }

    await prisma.notification.updateMany({
      where: { userId: user.id, ...(id ? { id } : {}) },
      data: { read: true },
    });

    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
