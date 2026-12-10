import { prisma } from "@/lib/prisma";

export type ProjectEventType =
  | "board.changed"
  | "card.created"
  | "card.updated"
  | "card.moved"
  | "card.deleted"
  | "list.changed"
  | "comment.created";

/**
 * Writes a tiny marker row that Supabase Realtime broadcasts to every
 * subscriber of the project channel. Never put card content in here.
 */
export async function emitProjectEvent(projectId: string, type: ProjectEventType) {
  try {
    await prisma.realtimeEvent.create({ data: { projectId, type } });
  } catch (error) {
    // Realtime is a nice-to-have: a failed marker must never fail the mutation.
    console.error("Failed to emit realtime event", error);
  }
}
