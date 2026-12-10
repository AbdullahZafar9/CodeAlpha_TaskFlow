"use client";

import { Check, Copy, LoaderCircle, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { postJson } from "@/lib/client-api";

export function CreateWorkspaceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const data = await postJson<{ slug: string }>("/api/workspaces", { name });
      toast.success("Workspace created");
      onClose();
      setName("");
      router.push(`/w/${data.slug}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create workspace");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New workspace"
      description="A workspace groups projects and teammates. It comes with a starter board."
      width="sm"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Workspace name">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Acme design team"
            required
            autoFocus
            minLength={2}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function JoinWorkspaceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const data = await postJson<{ slug: string }>("/api/workspaces/join", { inviteCode });
      toast.success("You joined the workspace");
      onClose();
      setInviteCode("");
      router.push(`/w/${data.slug}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join workspace");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Join a workspace"
      description="Ask a teammate for the invite code shown in the workspace header."
      width="sm"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Invite code">
          <Input
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
            placeholder="A1B2C3"
            required
            autoFocus
            className="font-mono tracking-[0.25em]"
            maxLength={12}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            Join workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CreateProjectDialog({
  open,
  onClose,
  workspaceId,
  workspaceSlug,
}: {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  workspaceSlug: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [pending, setPending] = useState(false);

  const palette = ["#6366f1", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6", "#ef4444"];

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const data = await postJson<{ id: string }>("/api/projects", {
        workspaceId,
        name,
        description,
        color,
      });
      toast.success("Project created");
      onClose();
      setName("");
      setDescription("");
      router.push(`/w/${workspaceSlug}/p/${data.id}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create project");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New project"
      description="Boards start with Backlog, In progress and Done lists."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Project name">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Marketing site refresh"
            required
            autoFocus
            minLength={2}
          />
        </Field>

        <Field label="Description" hint="Optional — one line is enough.">
          <Textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Everything needed to ship the new landing page."
            maxLength={300}
            className="min-h-20"
          />
        </Field>

        <div>
          <span className="text-xs font-semibold tracking-wide text-slate-600 uppercase">Colour</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {palette.map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setColor(tone)}
                style={{ backgroundColor: tone }}
                aria-label={`Use colour ${tone}`}
                className={`h-7 w-7 rounded-full ring-offset-2 transition ${
                  color === tone ? "ring-2 ring-slate-900" : "hover:scale-110"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Create project
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function InviteCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Invite code copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed — select the code manually");
    }
  }

  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
      title="Copy invite code"
    >
      <span className="font-mono tracking-[0.2em]">{code}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-slate-400" />
      )}
    </button>
  );
}
