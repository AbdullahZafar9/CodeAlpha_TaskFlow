import Link from "next/link";
import { notFound } from "next/navigation";

import { Board } from "@/components/board/board";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { getBoardData, getNotifications, getProjectActivity, getWorkspacesForUser } from "@/lib/data";

export default async function ProjectBoardPage({
  params,
  searchParams,
}: PageProps<"/w/[slug]/p/[projectId]">) {
  const { slug, projectId } = await params;
  const query = await searchParams;
  const user = await requireUser();

  const [board, activity, workspaces, notifications] = await Promise.all([
    getBoardData(projectId, user.id),
    getProjectActivity(projectId),
    getWorkspacesForUser(user.id),
    getNotifications(user.id),
  ]);

  if (!board) notFound();

  const shellWorkspaces = workspaces.map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role: workspace.memberships[0]?.role ?? "MEMBER",
    projects: workspace.projects,
  }));

  const initialCardId = typeof query.card === "string" ? query.card : null;

  return (
    <AppShell
      user={user}
      workspaces={shellWorkspaces}
      unread={notifications.unread}
      breadcrumb={
        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <Link href="/dashboard" className="hidden text-slate-400 transition hover:text-slate-700 sm:inline">
            Dashboard
          </Link>
          <span className="hidden text-slate-300 sm:inline">/</span>
          <Link
            href={`/w/${slug}`}
            className="max-w-28 truncate text-slate-400 transition hover:text-slate-700"
          >
            {board.project.workspaceName}
          </Link>
          <span className="text-slate-300">/</span>
          <span className="truncate font-semibold text-slate-800">{board.project.name}</span>
        </div>
      }
      actions={
        <Link
          href={`/w/${slug}`}
          className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 sm:inline-flex"
        >
          Workspace
        </Link>
      }
    >
      <Board data={board} activity={activity} currentUser={user} initialCardId={initialCardId} />
    </AppShell>
  );
}
