import { ArrowLeft, SquareKanban } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7fb] px-6 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
        <SquareKanban className="h-6 w-6" />
      </span>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-950">
        This board moved on
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        The page you are looking for does not exist, or you no longer have access to this workspace.
      </p>
      <Link
        href="/dashboard"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>
    </div>
  );
}
