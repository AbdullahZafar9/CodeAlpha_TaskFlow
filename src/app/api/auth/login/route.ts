import bcrypt from "bcryptjs";

import { apiError, parseBody } from "@/lib/api";
import { createSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const { email, password } = await parseBody(request, loginSchema);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await createSessionCookie({ id: user.id, name: user.name, email: user.email });

    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
