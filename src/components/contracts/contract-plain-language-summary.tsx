"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import { toast } from "sonner";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";

export interface ContractPlainLanguageSummaryProps {
  contractId: string | null;
  initialSummary: string | null;
  disabled?: boolean;
}

export function ContractPlainLanguageSummary({
  contractId,
  initialSummary,
  disabled = false,
}: ContractPlainLanguageSummaryProps) {
  const [summary, setSummary] = useState<string | null>(initialSummary);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    if (!contractId || disabled) return;
    setLoading(true);
    try {
      const res = await fetch("/api/contracts/generate-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contract_id: contractId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          data?.error === "upgrade_required"
            ? "Upgrade to Pro to use AI summary."
            : data?.error ?? "Failed to generate summary."
        );
        return;
      }
      setSummary(data.summary ?? null);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (disabled) {
    return (
      <TerminalCard>
        <WindowChrome
          title="~/contracts/ai.summary"
          tag="locked"
          tagTone="muted"
        />
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground">
            $ pro_plan_required
          </p>
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // upgrade to generate an ai-powered plain language summary
          </p>
        </div>
      </TerminalCard>
    );
  }

  return (
    <TerminalCard>
      <WindowChrome
        title="~/contracts/ai.summary"
        tag={loading ? "generating" : summary ? "ready" : "empty"}
        tagTone={loading ? "primary" : summary ? "tertiary" : "muted"}
        live={loading}
      />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // plain_language_summary · ai_powered
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || !contractId}
            className="group inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary transition-all hover:border-primary/60 hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "$ generating..."
              : summary
              ? "$ regenerate"
              : "$ generate_summary"}
            <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
              →
            </span>
          </button>
        </div>

        {!contractId && !summary && (
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // save the contract first, then generate a summary
          </p>
        )}

        {summary && (
          <div className="rounded-md border border-border/40 bg-background/30 p-5 text-[13px] leading-relaxed text-foreground/85">
            <Markdown
              components={{
                h1: ({ children }) => (
                  <h1 className="mt-6 mb-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest text-primary first:mt-0">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mt-6 mb-3 font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest text-primary first:mt-0">
                    // {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-5 mb-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-semibold uppercase tracking-widest text-foreground first:mt-0">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="mb-3 last:mb-0">{children}</p>
                ),
                ul: ({ children }) => (
                  <ul className="mb-3 ml-4 list-disc space-y-1 last:mb-0 marker:text-primary/60">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-3 ml-4 list-decimal space-y-1 last:mb-0 marker:text-primary/60">
                    {children}
                  </ol>
                ),
                li: ({ children }) => <li className="pl-1">{children}</li>,
                strong: ({ children }) => (
                  <strong className="font-semibold text-foreground">{children}</strong>
                ),
                em: ({ children }) => <em className="italic">{children}</em>,
                code: ({ children }) => (
                  <code className="rounded-sm border border-border/40 bg-background/60 px-1 py-0.5 font-[family-name:var(--font-tech-mono)] text-[11px]">
                    {children}
                  </code>
                ),
                a: ({ children, href }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    {children}
                  </a>
                ),
                hr: () => <hr className="my-5 border-border/40" />,
              }}
            >
              {summary}
            </Markdown>
          </div>
        )}
      </div>
    </TerminalCard>
  );
}
