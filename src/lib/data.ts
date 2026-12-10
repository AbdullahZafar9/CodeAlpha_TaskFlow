import { prisma } from "@/lib/prisma";

export type BoardCard = {
  id: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  dueDate: string | null;
  position: number;
  assigneeId: string | null;
  labelIds: string[];
  commentCount: number;
};

export type BoardList = {
  id: string;
  name: string;
  position: number;
  cards: BoardCard[];
};

export type BoardData = {
  project: {
    id: string;
    name: string;
    description: string;
    color: string;
    workspaceId: string;
    workspaceName: string;
    workspaceSlug: string;
  };
  lists: BoardList[];
  labels: { id: string; name: string; color: string }[];
  members: {
    id: string;
    name: string;
    email: string;
    avatarColor: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
  }[];
};

export type ActivityItem = {
  id: string;
  type: string;
  cardTitle: string;
  meta: Record<string, string> | null;
  createdAt: string;
  actorName: string;
  actorColor: string;
};

export async function getWorkspacesForUser(userId: string) {
  return prisma.workspace.findMany({
    where: { memberships: { some: { userId } } },
    orderBy: { createdAt: "asc" },
    include: {
      memberships: { where: { userId }, select: { role: true } },
      projects: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, color: true, description: true },
      },
      _count: { select: { memberships: true } },
    },
  });
}

export async function getWorkspaceBySlug(slug: string, userId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { slug },
    include: {
      memberships: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true, email: true, avatarColor: true } },
        },
      },
      projects: {
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { cards: true } } },
      },
    },
  });

  if (!workspace) return null;

  const membership = workspace.memberships.find((m) => m.userId === userId);
  if (!membership) return null;

  return { ...workspace, currentRole: membership.role };
}

export async function getBoardData(projectId: string, userId: string): Promise<BoardData | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      workspace: {
        include: {
          memberships: {
            orderBy: { createdAt: "asc" },
            include: {
              user: { select: { id: true, name: true, email: true, avatarColor: true } },
            },
          },
          labels: { orderBy: { name: "asc" } },
        },
      },
      lists: {
        orderBy: { position: "asc" },
        include: {
          cards: {
            where: { archived: false },
            orderBy: { position: "asc" },
            include: {
              labels: { select: { labelId: true } },
              _count: { select: { comments: true } },
            },
          },
        },
      },
    },
  });

  if (!project) return null;

  const membership = project.workspace.memberships.find((m) => m.userId === userId);
  if (!membership) return null;

  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      color: project.color,
      workspaceId: project.workspaceId,
      workspaceName: project.workspace.name,
      workspaceSlug: project.workspace.slug,
    },
    lists: project.lists.map((list) => ({
      id: list.id,
      name: list.name,
      position: list.position,
      cards: list.cards.map((card) => ({
        id: card.id,
        title: card.title,
        description: card.description,
        priority: card.priority,
        dueDate: card.dueDate?.toISOString() ?? null,
        position: card.position,
        assigneeId: card.assigneeId,
        labelIds: card.labels.map((label) => label.labelId),
        commentCount: card._count.comments,
      })),
    })),
    labels: project.workspace.labels.map((label) => ({
      id: label.id,
      name: label.name,
      color: label.color,
    })),
    members: project.workspace.memberships.map((m) => ({
      id: m.user.id,
      name: m.user.name,
      email: m.user.email,
      avatarColor: m.user.avatarColor,
      role: m.role,
    })),
  };
}

export async function getProjectActivity(projectId: string, take = 12) {
  const rows = await prisma.activity.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    take,
    include: { actor: { select: { name: true, avatarColor: true } } },
  });

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    cardTitle: row.cardTitle,
    meta: row.meta as Record<string, string> | null,
    createdAt: row.createdAt.toISOString(),
    actorName: row.actor.name,
    actorColor: row.actor.avatarColor,
  }));
}

export async function getNotifications(userId: string, take = 10) {
  const [rows, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);

  return {
    unread,
    items: rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      href: row.href,
      read: row.read,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function getCardDetail(cardId: string, userId: string) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: {
      list: { select: { id: true, name: true, projectId: true } },
      labels: { select: { labelId: true } },
      assignee: { select: { id: true, name: true, avatarColor: true } },
      createdBy: { select: { id: true, name: true, avatarColor: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true, avatarColor: true } } },
      },
    },
  });

  if (!card) return null;

  const member = await prisma.membership.findFirst({
    where: { userId, workspace: { projects: { some: { id: card.projectId } } } },
  });
  if (!member) return null;

  return {
    id: card.id,
    title: card.title,
    description: card.description,
    priority: card.priority,
    dueDate: card.dueDate?.toISOString() ?? null,
    listId: card.listId,
    listName: card.list.name,
    projectId: card.projectId,
    assigneeId: card.assigneeId,
    labelIds: card.labels.map((l) => l.labelId),
    assignee: card.assignee,
    createdBy: card.createdBy,
    createdAt: card.createdAt.toISOString(),
    comments: card.comments.map((comment) => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt.toISOString(),
      author: comment.author,
    })),
  };
}
