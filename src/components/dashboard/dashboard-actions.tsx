"use client";

import { CheckCheck, LoaderCircle, Plus, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CreateWorkspaceDialog, JoinWorkspaceDialog } from "@/components/workspace/workspace-dialogs";
import { postJson } from "@/lib/client-api";

export function DashboardActions() {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" size="sm" onClick={() => setJoinOpen(true)}>
        <UserPlus className="h-4 w-4" />
        Join with code
      </Button>
      <Button size="sm" onClick={() => setCreateOpen(true)}>
        <Plus className="h-4 w-4" />
        New workspace
      </Button>

      <CreateWorkspaceDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <JoinWorkspaceDialog open={joinOpen} onClose={() => setJoinOpen(false)} />
    </div>
  );
}

export function MarkAllReadButton({ unread }: { unread: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  if (unread === 0) return null;

  async function markAll() {
    setPending(true);
    try {
      await postJson("/api/notifications/read", {});
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update notifications");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={markAll} disabled={pending}>
      {pending ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
      Mark all read
    </Button>
  );
}
