"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { FeedbackCategory, FeedbackStatus } from "@/types";

interface FeedbackRowProps {
  feedback: {
    id: string;
    category: FeedbackCategory;
    title: string;
    description: string;
    screenshot_url: string | null;
    page_url: string;
    status: FeedbackStatus;
    created_at: string;
    email: string | null;
  };
}

const STATUS_STYLES: Record<FeedbackStatus, string> = {
  new: "border-primary/40 bg-primary/10 text-primary",
  reviewed: "border-border bg-surface-low text-muted-foreground",
  resolved: "border-tertiary/40 bg-tertiary/10 text-tertiary",
};

const CATEGORY_STYLES: Record<FeedbackCategory, string> = {
  bug: "border-destructive/40 bg-destructive/10 text-destructive",
  feature: "border-primary/40 bg-primary/10 text-primary",
};

export function FeedbackRow({ feedback }: FeedbackRowProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(feedback.status);
  const [updating, setUpdating] = useState(false);

  async function handleStatusChange(newStatus: FeedbackStatus) {
    setUpdating(true);
    setStatus(newStatus);
    try {
      const res = await fetch(`/api/admin/feedback/${feedback.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        setStatus(feedback.status);
      } else {
        router.refresh();
      }
    } catch {
      setStatus(feedback.status);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <>
      <tr
        className="cursor-pointer bg-background hover:bg-surface-low/50"
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-2.5">
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value as FeedbackStatus)}
            onClick={(e) => e.stopPropagation()}
            disabled={updating}
            className={cn(
              "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest bg-transparent cursor-pointer outline-none",
              STATUS_STYLES[status]
            )}
          >
            <option value="new">new</option>
            <option value="reviewed">reviewed</option>
            <option value="resolved">resolved</option>
          </select>
        </td>
        <td className="px-4 py-2.5">
          <span
            className={cn(
              "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest",
              CATEGORY_STYLES[feedback.category]
            )}
          >
            {feedback.category}
          </span>
        </td>
        <td className="px-4 py-2.5 font-medium">{feedback.title}</td>
        <td className="px-4 py-2.5 font-mono text-[12px] text-muted-foreground">
          {feedback.email ?? "—"}
        </td>
        <td className="px-4 py-2.5">
          <span className="rounded-sm border border-border bg-surface-low px-1.5 py-0.5 font-mono text-[10px] tracking-widest text-muted-foreground">
            {feedback.page_url}
          </span>
        </td>
        <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
          {new Date(feedback.created_at).toLocaleDateString()}
        </td>
      </tr>
      {expanded && (
        <tr className="bg-surface-low/30">
          <td colSpan={6} className="px-4 py-4">
            <div className="space-y-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60 mb-1">
                  Description
                </div>
                <p className="text-sm whitespace-pre-wrap">{feedback.description}</p>
              </div>
              {feedback.screenshot_url && (
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60 mb-1">
                    Screenshot
                  </div>
                  <a
                    href={feedback.screenshot_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <img
                      src={feedback.screenshot_url}
                      alt="Feedback screenshot"
                      className="max-h-48 rounded-md border border-border object-cover hover:opacity-80 transition-opacity"
                    />
                  </a>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
