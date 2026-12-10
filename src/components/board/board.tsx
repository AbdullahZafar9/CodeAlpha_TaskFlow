"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Activity,
  CalendarDays,
  Check,
  Ellipsis,
  LoaderCircle,
  MessageSquare,
  Plus,
  Search,
  Trash,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ActivityDrawer } from "@/components/board/activity-drawer";
import { CardDialog } from "@/components/board/card-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProjectRealtime } from "@/hooks/use-project-realtime";
import { deleteJson, patchJson, postJson } from "@/lib/client-api";
import type { ActivityItem, BoardCard, BoardData, BoardList } from "@/lib/data";
import { cn, dueLabel, PRIORITY_META } from "@/lib/utils";

function PriorityDot({ priority }: { priority: BoardCard["priority"] }) {
  const tones = {
    LOW: "bg-sky-400",
    MEDIUM: "bg-amber-400",
    HIGH: "bg-orange-500",
    URGENT: "bg-rose-500",
  } as const;
  return (
    <span
      title={`${PRIORITY_META[priority].label} priority`}
      className={`h-1.5 w-1.5 rounded-full ${tones[priority]}`}
    />
  );
}

function CardTile({ card, members, labels }: {
  card: BoardCard;
  members: BoardData["members"];
  labels: BoardData["labels"];
}) {
  const due = dueLabel(card.dueDate);
  const assignee = members.find((member) => member.id === card.assigneeId);
  const cardLabels = card.labelIds
    .map((id) => labels.find((label) => label.id === id))
    .filter((label): label is BoardData["labels"][number] => Boolean(label));

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm transition group-hover:border-indigo-200">
      {cardLabels.length > 0 ? (
        <div className="mb-1.5 flex flex-wrap gap-1">
          {cardLabels.map((label) => (
            <span
              key={label.id}
              style={{ backgroundColor: `${label.color}1a`, color: label.color }}
              className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
            >
              {label.name}
            </span>
          ))}
        </div>
      ) : null}

      <p className="text-[13px] leading-snug font-medium text-slate-800">{card.title}</p>

      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <PriorityDot priority={card.priority} />
          {due ? (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-medium",
                due.overdue
                  ? "bg-rose-50 text-rose-600"
                  : due.soon
                    ? "bg-amber-50 text-amber-700"
                    : "text-slate-400",
              )}
            >
              <CalendarDays className="h-2.5 w-2.5" />
              {due.text}
            </span>
          ) : null}
          {card.commentCount > 0 ? (
            <span className="inline-flex items-center gap-0.5 text-[9px] text-slate-400">
              <MessageSquare className="h-2.5 w-2.5" />
              {card.commentCount}
            </span>
          ) : null}
        </div>

        {assignee ? (
          <Avatar name={assignee.name} color={assignee.avatarColor} size="xs" />
        ) : (
          <span className="h-5 w-5 rounded-full border border-dashed border-slate-200" />
        )}
      </div>
    </div>
  );
}

function SortableCard({
  card,
  disabled,
  onOpen,
  members,
  labels,
}: {
  card: BoardCard;
  disabled: boolean;
  onOpen: () => void;
  members: BoardData["members"];
  labels: BoardData["labels"];
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      suppressHydrationWarning
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isDragging) onOpen();
      }}
      className={cn(
        "group cursor-grab touch-none rounded-lg outline-none no-tap-highlight",
        isDragging && "opacity-40",
        !disabled && "focus-visible:ring-2 focus-visible:ring-indigo-400",
      )}
    >
      <CardTile card={card} members={members} labels={labels} />
    </div>
  );
}

function AddCardComposer({
  listId,
  onAdded,
}: {
  listId: string;
  onAdded: (listId: string, card: BoardCard) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    const value = title.trim();
    if (!value || pending) return;
    setPending(true);
    try {
      const card = await postJson<BoardCard>("/api/cards", { listId, title: value });
      onAdded(listId, card);
      setTitle("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add card");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-1.5 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-white hover:text-slate-800"
      >
        <Plus className="h-3.5 w-3.5" />
        Add a card
      </button>
    );
  }

  return (
    <div className="mt-1.5 rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
      <textarea
        autoFocus
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void submit();
          }
          if (event.key === "Escape") {
            setOpen(false);
            setTitle("");
          }
        }}
        placeholder="What needs doing?"
        rows={2}
        className="w-full resize-none text-[13px] text-slate-800 outline-none placeholder:text-slate-400"
      />
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">Enter to add · Esc to close</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setOpen(false);
              setTitle("");
            }}
            className="rounded p-1 text-slate-400 hover:bg-slate-100"
            aria-label="Cancel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={submit}
            disabled={pending || !title.trim()}
            className="rounded bg-indigo-600 p-1 text-white transition hover:bg-indigo-500 disabled:opacity-40"
            aria-label="Add card"
          >
            {pending ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Column({
  list,
  cards,
  allCount,
  dragDisabled,
  onOpenCard,
  onAdded,
  onRename,
  onDelete,
  members,
  labels,
}: {
  list: BoardList;
  cards: BoardCard[];
  allCount: number;
  dragDisabled: boolean;
  onOpenCard: (cardId: string) => void;
  onAdded: (listId: string, card: BoardCard) => void;
  onRename: (listId: string, name: string) => Promise<void>;
  onDelete: (listId: string) => Promise<void>;
  members: BoardData["members"];
  labels: BoardData["labels"];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: list.id });
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(list.name);

  async function commitRename() {
    setEditing(false);
    const value = name.trim();
    if (!value || value === list.name) {
      setName(list.name);
      return;
    }
    await onRename(list.id, value);
  }

  return (
    <section className="flex max-h-full w-[284px] shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/80">
      <header className="relative flex items-center justify-between gap-1 px-2.5 pt-2.5 pb-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
          {editing ? (
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={commitRename}
              onKeyDown={(event) => {
                if (event.key === "Enter") void commitRename();
                if (event.key === "Escape") {
                  setName(list.name);
                  setEditing(false);
                }
              }}
              className="w-full rounded border border-indigo-300 bg-white px-1 py-0.5 text-xs font-semibold outline-none"
            />
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="truncate text-left text-xs font-semibold text-slate-700"
              title="Click to rename"
            >
              {list.name}
            </button>
          )}
          <span className="shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            {allCount}
          </span>
        </div>

        <button
          onClick={() => setMenuOpen((open) => !open)}
          className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-slate-600"
          aria-label="List options"
        >
          <Ellipsis className="h-3.5 w-3.5" />
        </button>

        {menuOpen ? (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
            <div className="animate-pop-in absolute top-9 right-1 z-20 w-36 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(true);
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Rename list
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  void onDelete(list.id);
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
              >
                <Trash className="h-3 w-3" />
                Delete list
              </button>
            </div>
          </>
        ) : null}
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          "thin-scroll min-h-16 flex-1 overflow-y-auto rounded-b-xl px-2 pb-1 transition-colors",
          isOver && "bg-indigo-50/60",
        )}
      >
        <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-1.5">
            {cards.map((card) => (
              <SortableCard
                key={card.id}
                card={card}
                disabled={dragDisabled}
                onOpen={() => onOpenCard(card.id)}
                members={members}
                labels={labels}
              />
            ))}
          </div>
        </SortableContext>

        {cards.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] text-slate-400">
            Drop a card here
          </p>
        ) : null}

        <AddCardComposer listId={list.id} onAdded={onAdded} />
      </div>
    </section>
  );
}

function AddListComposer({ projectId, onAdded }: { projectId: string; onAdded: (list: BoardList) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    const value = name.trim();
    if (!value || pending) return;
    setPending(true);
    try {
      const list = await postJson<{ id: string; name: string; position: number }>("/api/lists", {
        projectId,
        name: value,
      });
      onAdded({ ...list, cards: [] });
      setName("");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add list");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-[284px] shrink-0 items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-3 text-left text-xs font-medium text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-indigo-600"
      >
        <Plus className="h-4 w-4" />
        Add another list
      </button>
    );
  }

  return (
    <div className="w-[284px] shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
      <Input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void submit();
          if (event.key === "Escape") {
            setOpen(false);
            setName("");
          }
        }}
        placeholder="List name"
        className="h-8 text-xs"
      />
      <div className="mt-2 flex items-center gap-1.5">
        <Button size="sm" onClick={submit} disabled={pending || !name.trim()}>
          {pending ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null}
          Add list
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function Board({
  data,
  activity,
  currentUser,
  initialCardId,
}: {
  data: BoardData;
  activity: ActivityItem[];
  currentUser: { id: string; name: string; avatarColor: string };
  initialCardId?: string | null;
}) {
  const router = useRouter();
  const [lists, setLists] = useState<BoardList[]>(data.lists);
  const [activeCard, setActiveCard] = useState<BoardCard | null>(null);
  const [openCardId, setOpenCardId] = useState<string | null>(initialCardId ?? null);
  const [activityOpen, setActivityOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [priority, setPriority] = useState<"" | BoardCard["priority"]>("");
  const dragOrigin = useRef<{ listId: string; index: number } | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!draggingRef.current) setLists(data.lists);
  }, [data]);

  const live = useProjectRealtime(data.project.id, () => {
    if (!draggingRef.current) router.refresh();
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const filtersActive = Boolean(query.trim() || onlyMine || priority);

  function visibleCards(cards: BoardCard[]) {
    const needle = query.trim().toLowerCase();
    return cards.filter((card) => {
      if (needle && !card.title.toLowerCase().includes(needle)) return false;
      if (onlyMine && card.assigneeId !== currentUser.id) return false;
      if (priority && card.priority !== priority) return false;
      return true;
    });
  }

  function containerOf(id: string) {
    if (lists.some((list) => list.id === id)) return id;
    return lists.find((list) => list.cards.some((card) => card.id === id))?.id ?? null;
  }

  function handleDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    const list = lists.find((item) => item.cards.some((card) => card.id === id));
    if (!list) return;
    draggingRef.current = true;
    dragOrigin.current = {
      listId: list.id,
      index: list.cards.findIndex((card) => card.id === id),
    };
    setActiveCard(list.cards.find((card) => card.id === id) ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId) return;

    const fromList = lists.find((list) => list.cards.some((card) => card.id === activeId));
    const toListId = containerOf(overId);
    if (!fromList || !toListId || fromList.id === toListId) return;

    setLists((prev) => {
      const from = prev.find((list) => list.id === fromList.id);
      const to = prev.find((list) => list.id === toListId);
      if (!from || !to) return prev;

      const card = from.cards.find((item) => item.id === activeId);
      if (!card) return prev;

      const overIndex = to.cards.findIndex((item) => item.id === overId);
      const insertAt = overIndex >= 0 ? overIndex : to.cards.length;

      return prev.map((list) => {
        if (list.id === from.id) {
          return { ...list, cards: list.cards.filter((item) => item.id !== activeId) };
        }
        if (list.id === to.id) {
          return {
            ...list,
            cards: [...to.cards.slice(0, insertAt), card, ...to.cards.slice(insertAt)],
          };
        }
        return list;
      });
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    const origin = dragOrigin.current;

    draggingRef.current = false;
    dragOrigin.current = null;
    setActiveCard(null);
    if (!origin) return;

    const currentList = lists.find((list) => list.cards.some((card) => card.id === activeId));
    if (!currentList) return;

    let finalIndex = currentList.cards.findIndex((card) => card.id === activeId);

    if (overId) {
      if (overId === currentList.id) {
        finalIndex = currentList.cards.length - 1;
      } else {
        const overIndex = currentList.cards.findIndex((card) => card.id === overId);
        if (overIndex !== -1 && overIndex !== finalIndex) {
          const reordered = arrayMove(currentList.cards, finalIndex, overIndex);
          setLists((prev) =>
            prev.map((list) => (list.id === currentList.id ? { ...list, cards: reordered } : list)),
          );
          finalIndex = overIndex;
        }
      }
    }

    if (origin.listId === currentList.id && origin.index === finalIndex) return;

    void patchJson(`/api/cards/${activeId}/move`, {
      toListId: currentList.id,
      toIndex: finalIndex,
    }).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Could not move card");
      router.refresh();
    });
  }

  function updateCard(cardId: string, patch: Partial<BoardCard>) {
    setLists((prev) =>
      prev.map((list) => ({
        ...list,
        cards: list.cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card)),
      })),
    );
  }

  function removeCard(cardId: string) {
    setLists((prev) =>
      prev.map((list) => ({ ...list, cards: list.cards.filter((card) => card.id !== cardId) })),
    );
  }

  const totalVisible = lists.reduce((sum, list) => sum + visibleCards(list.cards).length, 0);

  const liveTone =
    live === "live"
      ? "bg-emerald-50 text-emerald-700"
      : live === "connecting"
        ? "bg-amber-50 text-amber-700"
        : "bg-slate-100 text-slate-500";

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: data.project.color }}
              />
              <h1 className="truncate text-lg font-semibold tracking-tight text-slate-950">
                {data.project.name}
              </h1>
            </div>
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
              {data.project.description || "No description yet."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold ${liveTone}`}
              title={
                live === "live"
                  ? "Connected to Supabase Realtime"
                  : live === "connecting"
                    ? "Connecting to Realtime…"
                    : "Realtime unavailable — refresh manually"
              }
            >
              <span className="relative flex h-1.5 w-1.5">
                {live === "live" ? (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                ) : null}
                <span
                  className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                    live === "live" ? "bg-emerald-500" : live === "connecting" ? "bg-amber-500" : "bg-slate-400"
                  }`}
                />
              </span>
              {live === "live" ? "Live" : live === "connecting" ? "Connecting" : "Offline"}
            </span>

            <div className="flex -space-x-1.5">
              {data.members.slice(0, 4).map((member) => (
                <Avatar
                  key={member.id}
                  name={member.name}
                  color={member.avatarColor}
                  size="sm"
                  className="ring-2 ring-white"
                />
              ))}
              {data.members.length > 4 ? (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-600 ring-2 ring-white">
                  +{data.members.length - 4}
                </span>
              ) : null}
            </div>

            <Button variant="secondary" size="sm" onClick={() => setActivityOpen(true)}>
              <Activity className="h-3.5 w-3.5" />
              Activity
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search cards…"
              className="h-8 w-52 rounded-lg border border-slate-200 bg-white pl-8 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10"
            />
            {query ? (
              <button
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <button
            onClick={() => setOnlyMine((value) => !value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition",
              onlyMine
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
            )}
          >
            <Users className="h-3.5 w-3.5" />
            My cards
          </button>

          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as "" | BoardCard["priority"])}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-600 outline-none focus:border-indigo-400"
          >
            <option value="">Any priority</option>
            {(["URGENT", "HIGH", "MEDIUM", "LOW"] as const).map((value) => (
              <option key={value} value={value}>
                {PRIORITY_META[value].label}
              </option>
            ))}
          </select>

          <span className="text-[11px] text-slate-400">
            {filtersActive ? `${totalVisible} matching card${totalVisible === 1 ? "" : "s"}` : `${lists.reduce((sum, list) => sum + list.cards.length, 0)} cards`}
          </span>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          draggingRef.current = false;
          dragOrigin.current = null;
          setActiveCard(null);
          setLists(data.lists);
        }}
      >
        <div className="thin-scroll flex-1 overflow-x-auto overflow-y-hidden px-4 py-4 sm:px-6">
          <div className="flex h-full items-start gap-3">
            {lists.map((list) => (
              <Column
                key={list.id}
                list={list}
                cards={visibleCards(list.cards)}
                allCount={list.cards.length}
                dragDisabled={filtersActive}
                onOpenCard={(cardId) => setOpenCardId(cardId)}
                onAdded={(listId, card) =>
                  setLists((prev) =>
                    prev.map((item) =>
                      item.id === listId ? { ...item, cards: [...item.cards, card] } : item,
                    ),
                  )
                }
                onRename={async (listId, name) => {
                  setLists((prev) =>
                    prev.map((item) => (item.id === listId ? { ...item, name } : item)),
                  );
                  try {
                    await patchJson(`/api/lists/${listId}`, { name });
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not rename list");
                    router.refresh();
                  }
                }}
                onDelete={async (listId) => {
                  if (!window.confirm("Delete this list and all of its cards?")) return;
                  try {
                    await deleteJson(`/api/lists/${listId}`);
                    setLists((prev) => prev.filter((item) => item.id !== listId));
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not delete list");
                  }
                }}
                members={data.members}
                labels={data.labels}
              />
            ))}

            <AddListComposer
              projectId={data.project.id}
              onAdded={(list) => setLists((prev) => [...prev, list])}
            />
          </div>
        </div>

        <DragOverlay dropAnimation={{ duration: 150, easing: "ease" }}>
          {activeCard ? (
            <div className="w-[268px] rotate-2 scale-[1.02] opacity-95 drop-shadow-xl">
              <CardTile card={activeCard} members={data.members} labels={data.labels} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {openCardId ? (
        <CardDialog
          key={openCardId}
          cardId={openCardId}
          onClose={() => setOpenCardId(null)}
          board={data}
          currentUser={currentUser}
          onUpdated={updateCard}
          onDeleted={removeCard}
        />
      ) : null}

      <ActivityDrawer
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        items={activity}
      />
    </div>
  );
}
