"use client";

import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";

interface RealtimeRefresherProps {
  tables: string[];
  filter?: string;
}

export function RealtimeRefresher({ tables, filter }: RealtimeRefresherProps) {
  useRealtimeRefresh(tables, filter);
  return null;
}
