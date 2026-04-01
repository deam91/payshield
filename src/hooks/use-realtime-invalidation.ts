"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useRealtimeInvalidation(tables: string[], filter?: string) {
  const queryClient = useQueryClient();
  const tablesKey = tables.join(",");

  useEffect(() => {
    const supabase = createClient();
    const channels = tables.map((table) => {
      const channelName = `invalidate-${table}-${Math.random().toString(36).slice(2)}`;
      return supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table,
            ...(filter ? { filter } : {}),
          },
          () => {
            queryClient.invalidateQueries({ queryKey: [table] });
          }
        )
        .subscribe();
    });

    return () => {
      channels.forEach((ch) => supabase.removeChannel(ch));
    };
  }, [tablesKey, filter, queryClient]);
}
