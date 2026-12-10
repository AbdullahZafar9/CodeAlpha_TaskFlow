"use client";

import { formatDistanceToNow } from "date-fns";
import { Activity, X } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import type { ActivityItem } from "@/lib/data";

function describe(item: ActivityItem) {
  switch (item.type) {
    case "card.created":
      return <>created <span className="font-medium text-slate-700">{item.cardTitle}</span></>;
    case "card.moved":
      return (
        <>
          moved <span className="font-medium text-slate-700">{item.cardTitle}</span>
          {item.meta?.from && item.meta?.to ? (
            <>
              {" "}from <span className="font-medium text-slate-700">{item.meta.from}</span> to{" "}
              <span className="font-medium text-slate-700">{item.meta.to}</span>
            </>
          ) : null}
        </>
      );
    case "card.assigned":
      return <>assigned <span className="font-medium text-slate-700">{item.cardTitle}</span></>;
    case "card.deleted":
      return <>deleted <span className="font-medium text-slate-700">{item.cardTitle}</span></>;
    case "comment.created":
      return <>commented on <span className="font-medium text-slate-700">{item.cardTitle}</span></>;
    case "project.created":
      return <>created the project</>;
    default:
      return <>updated <span className="font-medium text-slate-700">{item.cardTitle}</span></>;
  }
}

export function ActivityDrawer({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: ActivityItem[];
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div className="animate-fade-in absolute inset-0 bg-slate-950/20" onClick={onClose} />
      <aside className="animate-fade-up absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex h-14 items-center justify-between border-b border-slate-100 px-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Activity className="h-4 w-4 text-indigo-500" />
            Activity
          </h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close activity"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 thin-scroll">
          {items.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              Nothing has happened on this board yet.
            </p>
          ) : (
            <ol className="relative space-y-4 border-l border-slate-100 pl-4">
              {items.map((item) => (
                <li key={item.id} className="relative">
                  <span className="absolute top-1 -left-[25px] h-2 w-2 rounded-full bg-indigo-300 ring-4 ring-white" />
                  <div className="flex items-start gap-2">
                    <Avatar name={item.actorName} color={item.actorColor} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs leading-relaxed text-slate-500">
                        <span className="font-semibold text-slate-800">{item.actorName}</span>{" "}
                        {describe(item)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400">
          Showing the latest {items.length} events
        </p>
      </aside>
    </div>
  );
}
