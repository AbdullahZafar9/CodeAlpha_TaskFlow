import { randomUUID } from "node:crypto";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

const STARTER_LISTS = ["Backlog", "In progress", "Done"];

type StarterLabel = "bug" | "feature" | "docs";

const STARTER_CARDS: {
  list: number;
  title: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  description: string;
  label?: StarterLabel;
}[] = [
  {
    list: 0,
    title: "Invite your teammates to the workspace",
    priority: "HIGH",
    description:
      "Open the workspace menu and copy the invite code. Anyone who joins can comment and move cards.",
  },
  {
    list: 1,
    title: "Drag this card to another list",
    priority: "MEDIUM",
    description:
      "Drag-and-drop is persisted per list, so the order stays the same when you refresh.",
    label: "feature",
  },
  {
    list: 2,
    title: "Create your account",
    priority: "LOW",
    description: "",
  },
];

export async function uniqueWorkspaceSlug(name: string, db: Prisma.TransactionClient = prisma) {
  const base = slugify(name) || "workspace";
  let candidate = base;
  let attempt = 1;

  while (await db.workspace.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    attempt += 1;
    candidate = `${base}-${attempt}`;
  }

  return candidate;
}

function inviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

/**
 * Provisions a workspace for a new user in a single nested write.
 *
 * Ids are generated up front so the starter card can reference a starter label
 * inside the same statement. Doing this as one nested create (rather than a
 * long interactive transaction) keeps provisioning to a single round trip,
 * which matters when the database is in another region.
 */
export async function createWorkspaceWithStarterData(
  {
    userId,
    name,
  }: {
    userId: string;
    name: string;
  },
  db: Prisma.TransactionClient = prisma,
) {
  const slug = await uniqueWorkspaceSlug(name, db);

  const labelIds: Record<StarterLabel, string> = {
    bug: randomUUID(),
    feature: randomUUID(),
    docs: randomUUID(),
  };

  // Generated up front so starter cards can point at the project being created
  // in the same nested write.
  const projectId = randomUUID();

  const workspace = await db.workspace.create({
    data: {
      name,
      slug,
      inviteCode: inviteCode(),
      ownerId: userId,
      memberships: { create: { userId, role: "OWNER" } },
      labels: {
        create: [
          { id: labelIds.bug, name: "Bug", color: "#ef4444" },
          { id: labelIds.feature, name: "Feature", color: "#6366f1" },
          { id: labelIds.docs, name: "Docs", color: "#0ea5e9" },
        ],
      },
      projects: {
        create: [
          {
            id: projectId,
            name: "My first project",
            description: "A starter board — rename it, or create a new project for real work.",
            color: "#6366f1",
            lists: {
              create: STARTER_LISTS.map((listName, index) => ({
                name: listName,
                position: index,
                cards: {
                  create: STARTER_CARDS.filter((starter) => starter.list === index).map(
                    (starter, position) => ({
                      title: starter.title,
                      description: starter.description,
                      priority: starter.priority,
                      position,
                      createdById: userId,
                      projectId,
                      ...(starter.label
                        ? { labels: { create: { labelId: labelIds[starter.label] } } }
                        : {}),
                    }),
                  ),
                },
              })),
            },
          },
        ],
      },
    },
    include: {
      projects: { select: { id: true, name: true, color: true, description: true } },
    },
  });

  return { workspace, project: workspace.projects[0] };
}
