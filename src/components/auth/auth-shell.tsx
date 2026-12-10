import { SquareKanban } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen md:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white md:flex">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="pointer-events-none absolute right-0 bottom-0 h-96 w-96 rounded-full bg-fuchsia-500/10 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
            <SquareKanban className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold">TaskFlow</span>
        </Link>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold tracking-tight">
            The board your team actually keeps open.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Kanban lists, drag-and-drop ordering, assignees, due dates, comments and live updates â€”
            without the setup tax of a full enterprise tool.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-slate-200">
            {[
              "Invite by code â€” no email server required",
              "Realtime card moves through Supabase",
              "Activity trail on every project",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-[10px] text-emerald-300">
                  âœ“
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          CodeAlpha Full Stack Development Internship Â· Task 3
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 flex items-center gap-2 md:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white">
              <SquareKanban className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold">TaskFlow</span>
          </Link>

          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>

          <div className="mt-7">{children}</div>
          <div className="mt-6 text-sm text-slate-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}

