"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

interface RealtimeOptions<T> {
  event?: "INSERT" | "UPDATE" | "DELETE" | "*";
  filter?: string;
  onInsert?: (row: T) => void;
  onUpdate?: (row: T) => void;
  onDelete?: (old: { id: string }) => void;
  onChange?: () => void;
}

export function useRealtimeSubscription<T = unknown>(
  table: string,
  options: RealtimeOptions<T>
) {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const supabase = createClient();
    const channelName = `realtime-${table}-${Math.random().toString(36).slice(2)}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: options.event ?? "*",
          schema: "public",
          table,
          ...(options.filter ? { filter: options.filter } : {}),
        },
        (payload) => {
          const opts = optionsRef.current;
          opts.onChange?.();

          if (payload.eventType === "INSERT") {
            opts.onInsert?.(payload.new as T);
          } else if (payload.eventType === "UPDATE") {
            opts.onUpdate?.(payload.new as T);
          } else if (payload.eventType === "DELETE") {
            opts.onDelete?.(payload.old as { id: string });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, options.event, options.filter]);
}
