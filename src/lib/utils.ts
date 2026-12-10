import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const AVATAR_COLORS = [
  "#6366f1",
  "#ec4899",
  "#f97316",
  "#14b8a6",
  "#8b5cf6",
  "#0ea5e9",
  "#ef4444",
  "#84cc16",
];

export function colorFromString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const PRIORITY_META = {
  LOW: { label: "Low", className: "bg-sky-100 text-sky-700 border-sky-200" },
  MEDIUM: { label: "Medium", className: "bg-amber-100 text-amber-700 border-amber-200" },
  HIGH: { label: "High", className: "bg-orange-100 text-orange-700 border-orange-200" },
  URGENT: { label: "Urgent", className: "bg-rose-100 text-rose-700 border-rose-200" },
} as const;

export function dueLabel(date: Date | string | null | undefined) {
  if (!date) return null;
  const value = typeof date === "string" ? new Date(date) : date;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const target = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.round((target.getTime() - start.getTime()) / 86_400_000);

  if (days === 0) return { text: "Today", overdue: false, soon: true };
  if (days === 1) return { text: "Tomorrow", overdue: false, soon: true };
  if (days === -1) return { text: "Yesterday", overdue: true, soon: false };
  if (days < 0) return { text: `${Math.abs(days)}d overdue`, overdue: true, soon: false };
  if (days <= 7) return { text: `In ${days}d`, overdue: false, soon: true };

  return {
    text: value.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    overdue: false,
    soon: false,
  };
}
