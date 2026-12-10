"use client";

import { formatDistanceToNow } from "date-fns";
import { CalendarDays, LoaderCircle, Send, Trash, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { deleteJson, patchJson, postJson } from "@/lib/client-api";
import type { BoardCard, BoardData } from "@/lib/data";
import { PRIORITY_META } from "@/lib/utils";

type CommentItem = {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string; avatarColor: string };
};

type Detail = {
  id: string;
  title: string;
  description: string;
  priority: BoardCard["priority"];
  dueDate: string | null;
  listName: string;
  assigneeId: string | null;
  labelIds: string[];
  createdAt: string;
  comments: CommentItem[];
};

export function CardDialog({
  cardId,
  onClose,
  board,
  currentUser,
  onUpdated,
  onDeleted,
}: {
  cardId: string;
  onClose: () => void;
  board: BoardData;
  currentUser: { id: string; name: string; avatarColor: string };
  onUpdated: (cardId: string, patch: Partial<BoardCard>) => void;
  onDeleted: (cardId: string) => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/cards/${cardId}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load card");
        return (await response.json()) as Detail;
      })
      .then((data) => {
        if (cancelled) return;
        const normalized: Detail = {
          id: data.id,
          title: data.title,
          description: data.description,
          priority: data.priority,
          dueDate: data.dueDate,
          listName: data.listName ?? "",
          assigneeId: data.assigneeId,
          labelIds: data.labelIds,
          createdAt: data.createdAt,
          comments: data.comments,
        };
        setDetail(normalized);
        setTitle(normalized.title);
        setDescription(normalized.description);
        setComments(normalized.comments);
      })
      .catch((error: Error) => toast.error(error.message))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cardId]);

  async function save(patch: Record<string, unknown>, optimistic?: Partial<BoardCard>) {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = (await patchJson(`/api/cards/${detail.id}`, patch)) as Partial<Detail> & {
        labelIds?: string[];
      };
      setDetail((current) => (current ? { ...current, ...updated } : current));
      onUpdated(detail.id, {
        ...(updated.title !== undefined ? { title: updated.title } : {}),
        ...(updated.description !== undefined ? { description: updated.description } : {}),
        ...(updated.priority !== undefined ? { priority: updated.priority } : {}),
        ...(updated.dueDate !== undefined ? { dueDate: updated.dueDate } : {}),
        ...(updated.assigneeId !== undefined ? { assigneeId: updated.assigneeId } : {}),
        ...(updated.labelIds !== undefined ? { labelIds: updated.labelIds } : {}),
        ...optimistic,
      });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save changes");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function submitComment() {
    if (!detail || !comment.trim()) return;
    setPosting(true);
    try {
      const created = await postJson<CommentItem>(`/api/cards/${detail.id}/comments`, {
        body: comment.trim(),
      });
      setComments((current) => [...current, { ...created, author: currentUser }]);
      setComment("");
      onUpdated(detail.id, { commentCount: comments.length + 1 });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not post comment");
    } finally {
      setPosting(false);
    }
  }

  async function remove() {
    if (!detail) return;
    if (!window.confirm("Delete this card? Comments and history for it will be removed.")) return;
    try {
      await deleteJson(`/api/cards/${detail.id}`);
      toast.success("Card deleted");
      onDeleted(detail.id);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete card");
    }
  }

  const toggleLabel = (labelId: string) => {
    if (!detail) return;
    const next = detail.labelIds.includes(labelId)
      ? detail.labelIds.filter((id) => id !== labelId)
      : [...detail.labelIds, labelId];
    setDetail({ ...detail, labelIds: next });
    void save({ labelIds: next });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Task details"
      description={detail?.listName ? `in list ${detail.listName}` : undefined}
      width="lg"
    >
      {loading || !detail ? (
        <div className="flex items-center justify-center py-12 text-slate-400">
          <LoaderCircle className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_190px]">
          <div className="min-w-0">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => {
                if (title.trim() && title !== detail.title) {
                  void save({ title: title.trim() });
                } else if (!title.trim()) {
                  setTitle(detail.title);
                }
              }}
              className="w-full rounded-lg border border-transparent px-2 py-1.5 text-lg font-semibold text-slate-900 transition hover:border-slate-200 focus:border-indigo-300 focus:bg-white focus:outline-none"
            />

            <div className="mt-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Description
              </p>
              <Textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                onBlur={() => {
                  if (description !== detail.description) void save({ description });
                }}
                placeholder="Add context, acceptance criteria, links…"
                className="mt-1.5 min-h-28 border-transparent bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="mt-6">
              <p className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Comments
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                  {comments.length}
                </span>
              </p>

              <ul className="mt-2 space-y-3">
                {comments.map((item) => (
                  <li key={item.id} className="flex gap-2.5">
                    <Avatar name={item.author.name} color={item.author.avatarColor} size="sm" />
                    <div className="min-w-0 flex-1 rounded-lg rounded-tl-none border border-slate-200 bg-slate-50 px-3 py-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800">{item.author.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      <p className="mt-1 text-sm whitespace-pre-wrap text-slate-700">{item.body}</p>
                    </div>
                  </li>
                ))}
                {comments.length === 0 ? (
                  <li className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400">
                    No comments yet — start the thread.
                  </li>
                ) : null}
              </ul>

              <div className="mt-3 flex gap-2">
                <Avatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
                <div className="flex-1">
                  <Textarea
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void submitComment();
                      }
                    }}
                    placeholder="Write a comment… (Enter to send)"
                    className="min-h-16"
                  />
                  <div className="mt-1.5 flex justify-end">
                    <Button size="sm" onClick={submitComment} disabled={posting || !comment.trim()}>
                      {posting ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Comment
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-4 border-slate-100 sm:border-l sm:pl-5">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Assignee
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                {detail.assigneeId ? (
                  (() => {
                    const member = board.members.find((m) => m.id === detail.assigneeId);
                    return member ? (
                      <Avatar name={member.name} color={member.avatarColor} size="sm" />
                    ) : null;
                  })()
                ) : (
                  <span className="grid h-7 w-7 place-items-center rounded-full border border-dashed border-slate-300 text-slate-300">
                    <X className="h-3 w-3" />
                  </span>
                )}
                <select
                  value={detail.assigneeId ?? ""}
                  onChange={(event) => {
                    const value = event.target.value || null;
                    setDetail({ ...detail, assigneeId: value });
                    void save({ assigneeId: value });
                  }}
                  className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {board.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.id === currentUser.id ? `${member.name} (you)` : member.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Due date
              </p>
              <div className="relative mt-1.5">
                <CalendarDays className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  type="date"
                  value={detail.dueDate ? detail.dueDate.slice(0, 10) : ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    const iso = value ? new Date(`${value}T12:00:00`).toISOString() : null;
                    setDetail({ ...detail, dueDate: iso });
                    void save({ dueDate: iso });
                  }}
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Priority
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                {(["LOW", "MEDIUM", "HIGH", "URGENT"] as const).map((priority) => (
                  <button
                    key={priority}
                    onClick={() => {
                      setDetail({ ...detail, priority });
                      void save({ priority });
                    }}
                    className={`rounded-md border px-1.5 py-1 text-[10px] font-semibold transition ${
                      detail.priority === priority
                        ? PRIORITY_META[priority].className
                        : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                    }`}
                  >
                    {PRIORITY_META[priority].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Labels
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {board.labels.map((label) => {
                  const active = detail.labelIds.includes(label.id);
                  return (
                    <button
                      key={label.id}
                      onClick={() => toggleLabel(label.id)}
                      style={
                        active
                          ? { backgroundColor: `${label.color}1a`, color: label.color, borderColor: `${label.color}55` }
                          : undefined
                      }
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        active
                          ? ""
                          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                      }`}
                    >
                      {label.name}
                    </button>
                  );
                })}
                {board.labels.length === 0 ? (
                  <span className="text-[10px] text-slate-400">Workspace has no labels yet</span>
                ) : null}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-[10px] text-slate-400">
                Created {formatDistanceToNow(new Date(detail.createdAt), { addSuffix: true })}
                {saving ? " · saving…" : ""}
              </p>
              <Button variant="ghost" size="sm" onClick={remove} className="mt-2 w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                <Trash className="h-3.5 w-3.5" />
                Delete card
              </Button>
            </div>
          </aside>
        </div>
      )}
    </Modal>
  );
}
