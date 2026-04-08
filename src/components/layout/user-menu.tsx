"use client";

import type { Profile } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface UserMenuProps {
  profile: Profile;
  trigger?: (open: boolean) => React.ReactNode;
}

function getInitials(profile: Profile): string {
  const name = profile.display_name || profile.business_name || profile.email;
  if (!name) return "?";
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function UserMenu({ profile, trigger }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const res = await fetch("/api/auth/signout", { method: "POST" });
      if (res.redirected) {
        window.location.href = res.url;
      } else {
        router.push("/login");
      }
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div ref={menuRef} className="relative">
      {trigger ? (
        <div
          role="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-haspopup="true"
          className="cursor-pointer"
        >
          {trigger(open)}
        </div>
      ) : (
        <button
          id="user-menu-trigger"
          onClick={() => setOpen(!open)}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-medium ring-2 ring-primary/20 hover:ring-primary/40 transition-all cursor-pointer"
          aria-expanded={open}
          aria-haspopup="true"
        >
          {getInitials(profile)}
        </button>
      )}

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 shadow-lg shadow-black/30 backdrop-blur-xl animate-in fade-in slide-in-from-top-1 duration-150">
          {/* Window chrome */}
          <div className="flex items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2">
            <div className="flex gap-1">
              <span className="size-1.5 rounded-full bg-destructive/60" />
              <span className="size-1.5 rounded-full bg-primary/40" />
              <span className="size-1.5 rounded-full bg-tertiary/60" />
            </div>
            <div className="ml-1 truncate font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
              ~/payshield/user
            </div>
            <span className="ml-auto rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-[1px] font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-primary">
              session
            </span>
          </div>

          {/* Menu items */}
          <div className="flex flex-col gap-0.5 p-1.5">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
            >
              <span className="text-primary/60">›</span>
              <span>$ account</span>
              <span aria-hidden className="ml-auto opacity-0 transition-opacity group-hover:opacity-100">→</span>
            </Link>
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
            >
              <span className="text-primary/60">›</span>
              <span>$ settings</span>
            </Link>
          </div>

          {/* Sign out */}
          <div className="border-t border-dashed border-border/60 p-1.5">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-destructive/70">›</span>
              <span>$ {signingOut ? "signing_out..." : "sign_out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
