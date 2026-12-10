import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const LABELS = [
  { name: "Design", color: "#8b5cf6" },
  { name: "Backend", color: "#0ea5e9" },
  { name: "Bug", color: "#ef4444" },
  { name: "Docs", color: "#14b8a6" },
];

const CARDS = [
  {
    list: "Backlog",
    title: "Draft the launch landing page copy",
    priority: "HIGH",
    due: 2,
    labels: ["Design"],
    description:
      "Hero headline, three supporting benefits and the CTA block. Keep it under 120 words above the fold.",
  },
  {
    list: "Backlog",
    title: "Add CSV export for the activity log",
    priority: "LOW",
    labels: ["Backend"],
    description: "Use the existing activity rows; no new tables. Nice-to-have after launch.",
  },
  {
    list: "In progress",
    title: "Realtime board sync with Supabase",
    priority: "URGENT",
    due: 1,
    labels: ["Backend"],
    description:
      "Every mutation writes a marker row to RealtimeEvent. Clients subscribe per project and refresh once the marker arrives.",
  },
  {
    list: "In progress",
    title: "Card detail drawer with comments",
    priority: "HIGH",
    due: 3,
    labels: ["Design", "Backend"],
    description: "Title, description, assignee, due date, priority, labels and a comment thread.",
  },
  {
    list: "In progress",
    title: "Fix drag position drift when moving down a list",
    priority: "HIGH",
    labels: ["Bug"],
    description: "Positions must be recomputed after a same-list move, not just incremented.",
  },
  {
    list: "Review",
    title: "Invite-by-code flow",
    priority: "MEDIUM",
    due: 0,
    labels: ["Backend"],
    description: "Members join with a short code from the workspace header. Owners keep admin rights.",
  },
  {
    list: "Review",
    title: "Empty states for new workspaces",
    priority: "MEDIUM",
    labels: ["Design"],
    description: "No projects, no cards, no notifications. Each state should suggest the next action.",
  },
  {
    list: "Done",
    title: "JWT sessions and protected routes",
    priority: "MEDIUM",
    labels: ["Backend"],
    description: "httpOnly cookie, seven-day expiry, proxy redirect for unauthenticated visitors.",
  },
  {
    list: "Done",
    title: "Workspace roles: owner, admin, member",
    priority: "LOW",
    labels: ["Backend"],
    description: "Role is stored per membership so one user can own one workspace and be a member of another.",
  },
];

async function main() {
  const passwordHash = await bcrypt.hash("demo12345", 12);

  await prisma.user.deleteMany({ where: { email: { in: ["demo@taskflow.app", "sara@taskflow.app"] } } });

  const demo = await prisma.user.create({
    data: {
      name: "Abdullah Zafar",
      email: "demo@taskflow.app",
      passwordHash,
      avatarColor: "#6366f1",
    },
  });

  const sara = await prisma.user.create({
    data: {
      name: "Sara Khan",
      email: "sara@taskflow.app",
      passwordHash,
      avatarColor: "#ec4899",
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "TaskFlow Demo",
      slug: "taskflow-demo",
      inviteCode: "DEMO123",
      ownerId: demo.id,
      memberships: {
        create: [
          { userId: demo.id, role: "OWNER" },
          { userId: sara.id, role: "MEMBER" },
        ],
      },
    },
  });

  const labels = await Promise.all(
    LABELS.map((label) =>
      prisma.label.create({ data: { ...label, workspaceId: workspace.id } }),
    ),
  );

  const project = await prisma.project.create({
    data: {
      name: "Product launch",
      description: "Everything needed to ship TaskFlow v1 — board, cards, comments and live sync.",
      color: "#6366f1",
      workspaceId: workspace.id,
    },
  });

  const listNames = ["Backlog", "In progress", "Review", "Done"];
  const lists = new Map<string, string>();
  for (const [index, name] of listNames.entries()) {
    const list = await prisma.list.create({
      data: { name, position: index, projectId: project.id },
    });
    lists.set(name, list.id);
  }

  const positions = new Map<string, number>();
  for (const [index, card] of CARDS.entries()) {
    const listId = lists.get(card.list)!;
    const position = positions.get(listId) ?? 0;
    positions.set(listId, position + 1);

    const created = await prisma.card.create({
      data: {
        title: card.title,
        description: card.description,
        priority: card.priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
        dueDate: card.due === undefined ? null : new Date(Date.now() + card.due * 86_400_000),
        position,
        listId,
        projectId: project.id,
        createdById: demo.id,
        assigneeId: index % 2 === 0 ? demo.id : sara.id,
        labels: {
          create: (card.labels ?? []).map((name) => ({
            labelId: labels.find((label) => label.name === name)!.id,
          })),
        },
      },
    });

    if (index < 3) {
      await prisma.comment.create({
        data: {
          cardId: created.id,
          authorId: index === 0 ? sara.id : demo.id,
          body:
            index === 0
              ? "Copy is drafted — can you review the headline before standup?"
              : "Picked this up. I'll post a screenshot when the first pass is ready.",
        },
      });
    }

    await prisma.activity.create({
      data: {
        projectId: project.id,
        actorId: index % 2 === 0 ? demo.id : sara.id,
        type: index % 3 === 0 ? "card.created" : index % 3 === 1 ? "card.updated" : "comment.created",
        cardId: created.id,
        cardTitle: created.title,
        meta: {},
      },
    });
  }

  await prisma.activity.create({
    data: {
      projectId: project.id,
      actorId: demo.id,
      type: "project.created",
      cardTitle: project.name,
      meta: { projectName: project.name },
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: demo.id,
        type: "card.assigned",
        title: "Sara Khan assigned you a card",
        body: "Realtime board sync with Supabase",
        href: `/w/${workspace.slug}/p/${project.id}`,
      },
      {
        userId: demo.id,
        type: "comment.created",
        title: "Sara Khan commented on “Draft the launch landing page copy”",
        body: "Copy is drafted — can you review the headline before standup?",
        href: `/w/${workspace.slug}/p/${project.id}`,
      },
    ],
  });

  console.log("Seeded TaskFlow demo data");
  console.log("  login: demo@taskflow.app / demo12345");
  console.log("  login: sara@taskflow.app / demo12345");
  console.log(`  workspace: /w/${workspace.slug}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
