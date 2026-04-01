"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserIcon, Cog6ToothIcon, ArrowRightStartOnRectangleIcon } from "@heroicons/react/24/outline";
import type { Profile } from "@/types";

interface UserMenuProps {
  profile: Profile;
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

export function UserMenu({ profile }: UserMenuProps) {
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

  const displayName = profile.display_name || profile.business_name || "User";
  const email = profile.email || "";

  return (
    <div ref={menuRef} className="relative">
      <button
        id="user-menu-trigger"
        onClick={() => setOpen(!open)}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-medium ring-2 ring-primary/20 hover:ring-primary/40 transition-all cursor-pointer"
        aria-expanded={open}
        aria-haspopup="true"
      >
        {getInitials(profile)}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border bg-card shadow-lg shadow-black/10 animate-in fade-in slide-in-from-top-1 duration-150 z-50">
          {/* User info */}
          <div className="border-b px-4 py-3">
            <p className="text-sm font-medium text-foreground truncate">
              {displayName}
            </p>
            {email && (
              <p className="text-xs text-muted-foreground truncate">{email}</p>
            )}
          </div>

          {/* Menu items */}
          <div className="py-1.5">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <UserIcon className="size-4" />
              Account
            </Link>
            <Link
              href="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
            >
              <Cog6ToothIcon className="size-4" />
              Settings
            </Link>
          </div>

          {/* Sign out */}
          <div className="border-t py-1.5">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <ArrowRightStartOnRectangleIcon className="size-4" />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
