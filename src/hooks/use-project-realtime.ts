"use client";

import { useEffect, useRef, useState } from "react";

import { supabaseBrowser } from "@/lib/supabase-browser";

export type LiveStatus = "connecting" | "live" | "offline";

/**
 * Subscribes to the project's RealtimeEvent rows. Every mutation writes one
 * marker row, so we only need to know *that* something changed — the caller
 * refreshes and gets the authoritative board state from the server.
 */
export function useProjectRealtime(projectId: string, onChange: () => void) {
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const callbackRef = useRef(onChange);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    callbackRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const supabase = supabaseBrowser();
    if (!supabase) {
      const timer = setTimeout(() => setStatus("offline"), 0);
      return () => clearTimeout(timer);
    }

    const channel = supabase
      .channel(`project-${projectId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "RealtimeEvent",
          filter: `projectId=eq.${projectId}`,
        },
        () => {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => callbackRef.current(), 350);
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED") setStatus("live");
        else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") setStatus("offline");
      });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      void supabase.removeChannel(channel);
    };
  }, [projectId]);

  return status;
}
