"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SparklesIcon } from "@heroicons/react/24/outline";
import type { Match } from "@/types";
import { toast } from "sonner";

interface MatchesPageClientProps {
  initialMatches: Match[];
}

function matchScoreColor(score: number | null): string {
  if (score === null) return "text-muted-foreground";
  if (score >= 80) return "text-tertiary";
  if (score >= 60) return "text-amber-500";
  return "text-muted-foreground";
}

function StatusBadge({ status }: { status: Match["status"] }) {
  const map: Record<Match["status"], { label: string; className: string }> = {
    pending: { label: "New", className: "bg-primary/10 text-primary" },
    viewed: { label: "Viewed", className: "bg-muted text-muted-foreground" },
    accepted: { label: "Accepted", className: "bg-tertiary/10 text-tertiary" },
    declined: { label: "Declined", className: "bg-destructive/10 text-destructive" },
  };
  const { label, className } = map[status];
  return (
    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", className)}>
      {label}
    </span>
  );
}

export function MatchesPageClient({ initialMatches }: MatchesPageClientProps) {
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [updating, setUpdating] = useState<string | null>(null);

  async function updateStatus(matchId: string, newStatus: "accepted" | "declined") {
    setUpdating(matchId);
    try {
      const res = await fetch(`/api/matches/${matchId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update match");
      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, status: newStatus } : m))
      );
      toast.success(newStatus === "accepted" ? "Match accepted" : "Match declined");
    } catch {
      toast.error("Failed to update match status");
    } finally {
      setUpdating(null);
    }
  }

  if (matches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <SparklesIcon className="size-12 text-muted-foreground/40" />
        <div>
          <p className="text-sm font-medium text-foreground">No matches yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Complete your profile and specialty stack to get matched.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Matches are updated daily. Pro users get priority queue placement.
      </p>

      <div className="space-y-3">
        {matches.map((match) => (
          <div
            key={match.id}
            className="bg-surface-low rounded-xl border p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {match.project?.name ?? "Untitled Project"}
                  </h3>
                  <StatusBadge status={match.status} />
                </div>
                {match.project?.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {match.project.description}
                  </p>
                )}
              </div>
              <div className="shrink-0 text-right">
                <span
                  className={cn(
                    "text-2xl font-bold tabular-nums",
                    matchScoreColor(match.match_score)
                  )}
                >
                  {match.match_score ?? "—"}
                </span>
                <p className="text-xs text-muted-foreground">match</p>
              </div>
            </div>

            {match.match_reasons.length > 0 && (
              <ul className="space-y-1">
                {match.match_reasons.map((reason, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="mt-0.5 size-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                    {reason}
                  </li>
                ))}
              </ul>
            )}

            {(match.status === "pending" || match.status === "viewed") && (
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm"
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                  disabled={updating === match.id}
                  onClick={() => updateStatus(match.id, "accepted")}
                >
                  Accept Match
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={updating === match.id}
                  onClick={() => updateStatus(match.id, "declined")}
                >
                  Decline
                </Button>
              </div>
            )}

            {match.status === "accepted" && (
              <p className="text-xs font-medium text-tertiary">Accepted</p>
            )}
            {match.status === "declined" && (
              <p className="text-xs font-medium text-muted-foreground">Declined</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
