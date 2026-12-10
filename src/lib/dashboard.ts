import { prisma } from "@/lib/prisma";

export async function getDashboardStats(userId: string) {
  const workspaceIds = (
    await prisma.membership.findMany({ where: { userId }, select: { workspaceId: true } })
  ).map((row) => row.workspaceId);

  const [projects, teammates, assigned, done] = await Promise.all([
    prisma.project.count({ where: { workspaceId: { in: workspaceIds } } }),
    prisma.membership.count({ where: { workspaceId: { in: workspaceIds }, NOT: { userId } } }),
    prisma.card.count({ where: { assigneeId: userId, archived: false } }),
    prisma.card.count({
      where: {
        assigneeId: userId,
        archived: false,
        list: { name: { in: ["Done", "Completed", "Shipped"] } },
      },
    }),
  ]);

  return { projects, teammates, assigned, completed: done, workspaces: workspaceIds.length };
}

export async function getAssignedCards(userId: string, take = 4) {
  const cards = await prisma.card.findMany({
    where: { assigneeId: userId, archived: false },
    orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
    take,
    include: {
      list: { select: { name: true } },
      project: { select: { id: true, name: true, color: true, workspace: { select: { slug: true } } } },
    },
  });

  return cards.map((card) => ({
    id: card.id,
    title: card.title,
    priority: card.priority,
    dueDate: card.dueDate?.toISOString() ?? null,
    listName: card.list.name,
    projectId: card.project.id,
    projectName: card.project.name,
    projectColor: card.project.color,
    workspaceSlug: card.project.workspace.slug,
  }));
}
