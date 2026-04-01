"use client";

import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";

interface RealtimeInvalidatorProps {
  tables: string[];
  filter?: string;
}

export function RealtimeInvalidator({ tables, filter }: RealtimeInvalidatorProps) {
  useRealtimeInvalidation(tables, filter);
  return null;
}
