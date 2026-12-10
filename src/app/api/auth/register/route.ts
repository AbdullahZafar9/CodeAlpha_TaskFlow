import bcrypt from "bcryptjs";

import { apiError, parseBody } from "@/lib/api";
import { createSessionCookie } from "@/lib/auth";
import { prisma, TX_OPTIONS } from "@/lib/prisma";
import { colorFromString } from "@/lib/utils";
import { registerSchema } from "@/lib/validators";
import { createWorkspaceWithStarterData } from "@/lib/workspace";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await parseBody(request, registerSchema);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      return Response.json({ error: "An account with that email already exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const firstName = name.split(/\s+/)[0] || "Personal";

    // The user and their starter workspace are created together, so a failure
    // partway through can never leave an account that has no workspace.
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { name, email, passwordHash, avatarColor: colorFromString(email) },
      });

      await createWorkspaceWithStarterData(
        { userId: created.id, name: `${firstName}'s workspace` },
        tx,
      );

      return created;
    }, TX_OPTIONS);

    await createSessionCookie({ id: user.id, name: user.name, email: user.email });

    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
