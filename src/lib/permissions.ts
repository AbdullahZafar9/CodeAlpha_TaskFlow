import { ForbiddenError, NotFoundError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function assertWorkspaceMember(workspaceId: string, userId: string) {
  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { role: true },
  });

  if (!membership) throw new ForbiddenError();
  return membership;
}

export async function assertWorkspaceProject(workspaceId: string, projectId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true, name: true, color: true, workspaceId: true },
  });

  if (!project) throw new NotFoundError();
  return project;
}

export async function assertListAccess(listId: string, userId: string) {
  const list = await prisma.list.findUnique({
    where: { id: listId },
    select: {
      id: true,
      name: true,
      projectId: true,
      position: true,
      project: { select: { workspaceId: true } },
    },
  });

  if (!list) throw new NotFoundError();
  await assertWorkspaceMember(list.project.workspaceId, userId);
  return list;
}

export async function assertCardAccess(cardId: string, userId: string) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    select: {
      id: true,
      title: true,
      description: true,
      position: true,
      listId: true,
      projectId: true,
      assigneeId: true,
      createdById: true,
      list: { select: { name: true } },
      project: {
        select: {
          workspaceId: true,
          name: true,
          workspace: { select: { slug: true } },
        },
      },
    },
  });

  if (!card) throw new NotFoundError();
  await assertWorkspaceMember(card.project.workspaceId, userId);
  return card;
}
