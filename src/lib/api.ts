import type { ZodType } from "zod";

import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/lib/auth";

export class ValidationError extends Error {
  status = 400;
  issues: Record<string, string[] | undefined>;
  constructor(message: string, issues: Record<string, string[] | undefined> = {}) {
    super(message);
    this.issues = issues;
  }
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    const flattened = result.error.flatten();
    const first = result.error.issues[0]?.message ?? "Invalid input";
    throw new ValidationError(first, flattened.fieldErrors as Record<string, string[]>);
  }

  return result.data;
}

export function apiError(error: unknown) {
  if (error instanceof ValidationError) {
    return Response.json(
      { error: error.message, issues: error.issues },
      { status: 400 },
    );
  }
  if (
    error instanceof UnauthorizedError ||
    error instanceof ForbiddenError ||
    error instanceof NotFoundError
  ) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  console.error(error);
  return Response.json({ error: "Something went wrong" }, { status: 500 });
}
