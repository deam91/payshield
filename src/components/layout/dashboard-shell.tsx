"use client";

import { usePathname } from "next/navigation";
import { PageTransition } from "@/components/ui/motion";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <PageTransition transitionKey={pathname}>
      {children}
    </PageTransition>
  );
}
