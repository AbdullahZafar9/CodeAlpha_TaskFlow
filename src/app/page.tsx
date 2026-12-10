import {
  ArrowRight,
  Bell,
  Columns3,
  GripVertical,
  MessageSquare,
  SquareKanban,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth";

const PREVIEW = [
  {
    name: "Backlog",
    tone: "bg-slate-400",
    cards: [
      { title: "Write onboarding checklist", tag: "Docs", tone: "bg-sky-100 text-sky-700" },
      { title: "Audit invite flow permissions", tag: "Auth", tone: "bg-violet-100 text-violet-700" },
    ],
  },
  {
    name: "In progress",
    tone: "bg-indigo-500",
    cards: [
      { title: "Drag-and-drop board ordering", tag: "Board", tone: "bg-indigo-100 text-indigo-700" },
      { title: "Comment threads on cards", tag: "Cards", tone: "bg-amber-100 text-amber-700" },
    ],
  },
  {
    name: "Done",
    tone: "bg-emerald-500",
    cards: [{ title: "JWT session + workspace roles", tag: "Shipped", tone: "bg-emerald-100 text-emerald-700" }],
  },
];

const FEATURES = [
  {
    icon: Columns3,
    title: "Boards that stay in order",
    body: "Drag cards across lists and reorder them instantly. Positions are persisted per list, so the board looks the same for everyone.",
  },
  {
    icon: Zap,
    title: "Live updates",
    body: "Supabase Realtime pushes every move to the rest of the team. No refresh, no stale columns, no “who moved my card?”.",
  },
  {
    icon: Users,
    title: "Workspaces and roles",
    body: "Invite teammates with a code. Owners and admins manage the workspace while everyone collaborates on projects.",
  },
  {
    icon: Bell,
    title: "Activity and notifications",
    body: "Assignments and comments land in an in-app inbox, and every project keeps a readable activity trail.",
  },
];

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 -top-40 h-[420px] bg-[radial-gradient(60%_60%_at_50%_40%,#e0e7ff_0%,transparent_70%)]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
            <SquareKanban className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">TaskFlow</span>
        </Link>

        <nav className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-900"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            Get started
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-24">
        <section className="grid items-center gap-12 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-xs font-medium text-indigo-700 shadow-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-500" />
              </span>
              Real-time boards · built for small teams
            </span>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              Ship the work,
              <br />
              not the status meeting.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              TaskFlow is a collaborative project tool with kanban boards, assignable cards,
              comments, roles and live sync. Create a workspace, invite your team, and watch the
              board update as work moves.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-500"
              >
                Create a free workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                I already have an account
              </Link>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 text-sm">
              {[
                ["3", "lists seeded on signup"],
                ["0", "page refreshes needed"],
                ["100%", "open source stack"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="text-xl font-semibold text-slate-900">{value}</dt>
                  <dd className="mt-1 text-xs leading-snug text-slate-500">{label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-fade-up relative lg:pl-4" style={{ animationDelay: "120ms" }}>
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-indigo-100/70 via-white to-transparent blur-xl" />
            <div className="relative rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10">
              <div className="flex items-center justify-between px-2 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2">
                {PREVIEW.map((column) => (
                  <div key={column.name} className="min-w-0">
                    <div className="mb-2 flex items-center gap-1.5 px-1">
                      <span className={`h-1.5 w-1.5 rounded-full ${column.tone}`} />
                      <span className="truncate text-[10px] font-semibold text-slate-600">
                        {column.name}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {column.cards.map((card) => (
                        <div
                          key={card.title}
                          className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm"
                        >
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[8px] font-semibold ${card.tone}`}
                          >
                            {card.tag}
                          </span>
                          <p className="mt-1.5 text-[10px] leading-snug font-medium text-slate-700">
                            {card.title}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex -space-x-1">
                              <span className="h-4 w-4 rounded-full bg-indigo-500 ring-2 ring-white" />
                              <span className="h-4 w-4 rounded-full bg-pink-400 ring-2 ring-white" />
                            </div>
                            <span className="inline-flex items-center gap-0.5 text-[8px] text-slate-400">
                              <MessageSquare className="h-2.5 w-2.5" />2
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-fade-up absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg shadow-slate-900/10 sm:flex" style={{ animationDelay: "400ms" }}>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                <GripVertical className="h-4 w-4" />
              </span>
              <div className="text-[11px] leading-tight">
                <p className="font-semibold text-slate-800">Card moved to Done</p>
                <p className="text-slate-500">synced to 3 teammates</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-24 grid gap-4 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-slate-500 sm:flex-row">
          <p className="flex items-center gap-2">
            <SquareKanban className="h-4 w-4 text-indigo-500" />
            TaskFlow — CodeAlpha Full Stack Development Internship
          </p>
          <p>Next.js · Prisma · PostgreSQL · Supabase Realtime</p>
        </div>
      </footer>
    </div>
  );
}
