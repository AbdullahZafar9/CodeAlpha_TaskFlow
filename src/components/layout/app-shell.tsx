"use client";

import { Bell, ChevronDown, LogOut, Menu, Plus, SquareKanban, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { CreateWorkspaceDialog } from "@/components/workspace/workspace-dialogs";
import { Avatar } from "@/components/ui/avatar";
import { postJson } from "@/lib/client-api";
import { cn } from "@/lib/utils";

export type ShellWorkspace = {
  id: string;
  name: string;
  slug: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  projects: { id: string; name: string; color: string }[];
};

function SidebarContent({
  user,
  workspaces,
  onNavigate,
}: {
  user: { name: string; email: string; avatarColor: string };
  workspaces: ShellWorkspace[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
            <SquareKanban className="h-4.5 w-4.5" />
          </span>
          <span className="font-semibold tracking-tight">TaskFlow</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 thin-scroll">
        <NavItem href="/dashboard" active={pathname === "/dashboard"} onNavigate={onNavigate}>
          <SquareKanban className="h-4 w-4" />
          Dashboard
        </NavItem>

        <div className="mt-5 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Workspaces
          </span>
          <button
            onClick={() => setCreateOpen(true)}
            className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="New workspace"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-1.5 space-y-0.5">
          {workspaces.map((workspace) => {
            const base = `/w/${workspace.slug}`;
            const active = pathname.startsWith(base);

            return (
              <div key={workspace.id}>
                <NavItem href={base} active={pathname === base} onNavigate={onNavigate}>
                  <span className="grid h-5 w-5 place-items-center rounded bg-slate-200 text-[9px] font-bold text-slate-600">
                    {workspace.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="truncate">{workspace.name}</span>
                </NavItem>

                {active ? (
                  <div className="mt-0.5 mb-1 ml-4 space-y-0.5 border-l border-slate-200 pl-2">
                    {workspace.projects.map((project) => (
                      <Link
                        key={project.id}
                        href={`${base}/p/${project.id}`}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition",
                          pathname === `${base}/p/${project.id}`
                            ? "bg-indigo-50 font-semibold text-indigo-700"
                            : "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
                        )}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate">{project.name}</span>
                      </Link>
                    ))}
                    {workspace.projects.length === 0 ? (
                      <p className="px-2 py-1.5 text-[11px] text-slate-400">No projects yet</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}

          {workspaces.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-400">No workspaces yet.</p>
          ) : null}
        </div>
      </div>

      <UserFooter user={user} onNavigate={onNavigate} />
      <CreateWorkspaceDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  );
}

function NavItem({
  href,
  active,
  children,
  onNavigate,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition",
        active
          ? "bg-slate-900 font-medium text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      {children}
    </Link>
  );
}

function UserFooter({
  user,
  onNavigate,
}: {
  user: { name: string; email: string; avatarColor: string };
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await postJson("/api/auth/logout");
      onNavigate?.();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out");
      setPending(false);
    }
  }

  return (
    <div className="relative border-t border-slate-200 p-3">
      {menuOpen ? (
        <div className="animate-pop-in absolute right-3 bottom-[68px] left-3 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium text-slate-800">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            onClick={signOut}
            disabled={pending}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}

      <button
        onClick={() => setMenuOpen((open) => !open)}
        className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100"
      >
        <Avatar name={user.name} color={user.avatarColor} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-slate-800">{user.name}</span>
          <span className="block truncate text-[11px] text-slate-500">{user.email}</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-slate-400 transition", menuOpen && "rotate-180")} />
      </button>
    </div>
  );
}

export function AppShell({
  user,
  workspaces,
  unread,
  title,
  breadcrumb,
  actions,
  children,
}: {
  user: { name: string; email: string; avatarColor: string };
  workspaces: ShellWorkspace[];
  unread: number;
  title?: ReactNode;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-slate-200 bg-white lg:flex">
        <SidebarContent user={user} workspaces={workspaces} />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade-in absolute inset-0 bg-slate-950/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="animate-fade-up absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute top-3 right-3 rounded-md p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              user={user}
              workspaces={workspaces}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            {breadcrumb ?? <div className="truncate text-sm font-semibold text-slate-800">{title}</div>}
          </div>

          <div className="flex items-center gap-1.5">
            {actions}
            <Link
              href="/dashboard#inbox"
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unread > 0 ? (
                <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
