import { ArrowRight, Crown, Shield, SquareKanban, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { Avatar } from "@/components/ui/avatar";
import { InviteCodeButton } from "@/components/workspace/workspace-dialogs";
import { NewProjectButton } from "@/components/workspace/new-project-button";
import { requireUser } from "@/lib/auth";
import { getNotifications, getWorkspaceBySlug, getWorkspacesForUser } from "@/lib/data";

export default async function WorkspacePage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();

  const [workspace, workspaces, notifications] = await Promise.all([
    getWorkspaceBySlug(slug, user.id),
    getWorkspacesForUser(user.id),
    getNotifications(user.id),
  ]);

  if (!workspace) notFound();

  const shellWorkspaces = workspaces.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    role: item.memberships[0]?.role ?? "MEMBER",
    projects: item.projects,
  }));

  const roleIcon = { OWNER: Crown, ADMIN: Shield, MEMBER: Users } as const;

  return (
    <AppShell
      user={user}
      workspaces={shellWorkspaces}
      unread={notifications.unread}
      breadcrumb={
        <div className="flex items-center gap-1.5 text-sm">
          <Link href="/dashboard" className="text-slate-400 transition hover:text-slate-700">
            Dashboard
          </Link>
          <span className="text-slate-300">/</span>
          <span className="truncate font-semibold text-slate-800">{workspace.name}</span>
        </div>
      }
    >
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-900 text-sm font-bold text-white shadow-sm">
              {workspace.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-950">{workspace.name}</h1>
              <p className="mt-0.5 text-sm text-slate-500">
                {workspace.projects.length} project{workspace.projects.length === 1 ? "" : "s"} ·{" "}
                {workspace.memberships.length} member{workspace.memberships.length === 1 ? "" : "s"} · You
                are {workspace.currentRole.toLowerCase()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InviteCodeButton code={workspace.inviteCode} />
            <NewProjectButton workspaceId={workspace.id} workspaceSlug={workspace.slug} />
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <section>
            <h2 className="text-sm font-semibold text-slate-900">Projects</h2>

            {workspace.projects.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
                <SquareKanban className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">No projects yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Create your first board — it starts with three lists.
                </p>
                <div className="mt-4 flex justify-center">
                  <NewProjectButton workspaceId={workspace.id} workspaceSlug={workspace.slug} />
                </div>
              </div>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {workspace.projects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/w/${workspace.slug}/p/${project.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: project.color }}
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                          {project.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {project.description || "No description yet."}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </div>
                    <p className="mt-4 text-[11px] font-medium text-slate-400">
                      {project._count.cards} card{project._count.cards === 1 ? "" : "s"}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <aside>
            <h2 className="text-sm font-semibold text-slate-900">Members</h2>
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <ul className="divide-y divide-slate-100">
                {workspace.memberships.map((membership) => {
                  const Icon = roleIcon[membership.role];
                  return (
                    <li key={membership.id} className="flex items-center gap-2.5 px-2 py-2.5">
                      <Avatar
                        name={membership.user.name}
                        color={membership.user.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-slate-800">
                          {membership.user.name}
                          {membership.userId === user.id ? (
                            <span className="ml-1 text-[10px] font-normal text-slate-400">(you)</span>
                          ) : null}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">{membership.user.email}</p>
                      </div>
                      <span
                        className="rounded border border-slate-200 bg-slate-50 p-1 text-slate-400"
                        title={membership.role.toLowerCase()}
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
