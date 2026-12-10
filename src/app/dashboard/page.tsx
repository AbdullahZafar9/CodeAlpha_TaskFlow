import { formatDistanceToNow } from "date-fns";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  FolderKanban,
  SquareKanban,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardActions, MarkAllReadButton } from "@/components/dashboard/dashboard-actions";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { getAssignedCards, getDashboardStats } from "@/lib/dashboard";
import { getNotifications, getWorkspacesForUser } from "@/lib/data";
import { dueLabel, PRIORITY_META } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await requireUser();
  const [workspaces, notifications, stats, assigned] = await Promise.all([
    getWorkspacesForUser(user.id),
    getNotifications(user.id),
    getDashboardStats(user.id),
    getAssignedCards(user.id),
  ]);

  if (workspaces.length === 0) redirect("/register");

  const shellWorkspaces = workspaces.map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role: workspace.memberships[0]?.role ?? "MEMBER",
    projects: workspace.projects,
  }));

  const statCards = [
    { label: "Projects", value: stats.projects, icon: FolderKanban, tone: "bg-indigo-50 text-indigo-600" },
    { label: "Assigned to you", value: stats.assigned, icon: CalendarClock, tone: "bg-amber-50 text-amber-600" },
    { label: "Teammates", value: stats.teammates, icon: Users, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Workspaces", value: stats.workspaces, icon: SquareKanban, tone: "bg-violet-50 text-violet-600" },
  ];

  return (
    <AppShell
      user={user}
      workspaces={shellWorkspaces}
      unread={notifications.unread}
      title="Dashboard"
      breadcrumb={<span className="text-sm font-semibold text-slate-800">Dashboard</span>}
    >
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              {greeting()}, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {stats.assigned > 0
                ? `You have ${stats.assigned} card${stats.assigned === 1 ? "" : "s"} assigned across ${stats.workspaces} workspace${stats.workspaces === 1 ? "" : "s"}.`
                : "Nothing assigned to you right now — a good time to plan the week."}
            </p>
          </div>
          <DashboardActions />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, tone }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-semibold text-slate-900">{value}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Your workspaces</h2>
              <span className="text-xs text-slate-400">{workspaces.length} total</span>
            </div>

            <div className="mt-3 space-y-3">
              {workspaces.map((workspace) => (
                <div
                  key={workspace.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-xs font-bold text-white">
                        {workspace.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <Link
                          href={`/w/${workspace.slug}`}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {workspace.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {workspace.projects.length} project{workspace.projects.length === 1 ? "" : "s"} ·{" "}
                          {workspace._count.memberships} member{workspace._count.memberships === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/w/${workspace.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 opacity-0 transition group-hover:opacity-100"
                    >
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {workspace.projects.slice(0, 5).map((project) => (
                      <Link
                        key={project.id}
                        href={`/w/${workspace.slug}/p/${project.id}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        {project.name}
                      </Link>
                    ))}
                    {workspace.projects.length === 0 ? (
                      <span className="text-xs text-slate-400">No projects yet</span>
                    ) : null}
                  </div>
                </div>
              ))}

              <Link
                href="/dashboard#inbox"
                className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white/50 px-4 py-4 text-xs font-medium text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-indigo-600"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Have an invite code? Join a teammate&apos;s workspace
              </Link>
            </div>
          </section>

          <div className="space-y-6">
            <section>
              <h2 className="text-sm font-semibold text-slate-900">Assigned to you</h2>
              <div className="mt-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
                {assigned.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-400">
                    No cards assigned yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {assigned.map((card) => {
                      const due = dueLabel(card.dueDate);
                      return (
                        <li key={card.id}>
                          <Link
                            href={`/w/${card.workspaceSlug}/p/${card.projectId}?card=${card.id}`}
                            className="block px-4 py-3 transition hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: card.projectColor }}
                              />
                              <span className="truncate text-[11px] text-slate-500">
                                {card.projectName} · {card.listName}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-sm font-medium text-slate-800">
                              {card.title}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${PRIORITY_META[card.priority].className}`}
                              >
                                {PRIORITY_META[card.priority].label}
                              </span>
                              {due ? (
                                <span
                                  className={`text-[10px] ${due.overdue ? "text-rose-600" : "text-slate-400"}`}
                                >
                                  {due.text}
                                </span>
                              ) : null}
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            <section id="inbox">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  Inbox
                  {notifications.unread > 0 ? (
                    <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                      {notifications.unread}
                    </span>
                  ) : null}
                </h2>
                <MarkAllReadButton unread={notifications.unread} />
              </div>

              <div className="mt-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
                {notifications.items.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <Bell className="mx-auto h-5 w-5 text-slate-300" />
                    <p className="mt-2 text-xs text-slate-400">
                      Assignments and comments will show up here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {notifications.items.map((item) => (
                      <li key={item.id} className="flex gap-2.5 px-4 py-3">
                        <span
                          className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                            item.read ? "bg-slate-200" : "bg-indigo-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs leading-snug font-medium text-slate-800">
                            {item.title}
                          </p>
                          {item.body ? (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                              {item.body}
                            </p>
                          ) : null}
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
