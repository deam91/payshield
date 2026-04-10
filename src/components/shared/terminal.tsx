import { cn } from "@/lib/utils";

/**
 * Shared dense-tech class helpers + atoms used across the authenticated
 * platform surfaces (profile, invoices, etc.). Scoped via className overrides
 * at call sites so the underlying UI primitives stay untouched.
 */

export const terminalInputClass =
  "h-9 rounded-md border-border/60 bg-background/40 pl-6 pr-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground placeholder:text-muted-foreground/50 focus-visible:border-primary/50 focus-visible:ring-primary/20";

export const terminalTextareaClass =
  "rounded-md border-border/60 bg-background/40 p-2.5 pl-6 font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground placeholder:text-muted-foreground/50 focus-visible:border-primary/50 focus-visible:ring-primary/20";

export const terminalSelectTriggerClass =
  "h-9 rounded-md border-border/60 bg-background/40 pl-6 pr-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground data-[placeholder]:text-muted-foreground/50";

/** Monospace section label used as numbered field headers (e.g. "01 / bio"). */
export function NumberedFieldLabel({
  index,
  name,
  htmlFor,
}: {
  index: string;
  name: string;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-1.5 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/70"
    >
      <span className="text-primary/60">{index}</span>
      <span className="opacity-30">/</span>
      <span className="text-foreground/80">{name}</span>
    </label>
  );
}

/** Relative wrapper that paints a `›` marker before an input/select trigger. */
export function TerminalFieldWrap({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 font-[family-name:var(--font-tech-mono)] text-[13px] leading-none text-primary/60"
      >
        ›
      </span>
      {children}
    </div>
  );
}

/** Textarea marker sits at the top-left, not vertically centered. */
export function TerminalTextareaWrap({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute left-2.5 top-2.5 z-10 font-[family-name:var(--font-tech-mono)] text-[13px] leading-none text-primary/60"
      >
        ›
      </span>
      {children}
    </div>
  );
}

/** Reusable terminal window chrome header (dots + file path + optional right tag). */
export function WindowChrome({
  title,
  tag,
  tagTone = "muted",
  live,
}: {
  title: string;
  tag?: string;
  tagTone?: "muted" | "primary" | "tertiary" | "destructive";
  live?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2">
      <div className="flex gap-1">
        <span className="size-1.5 rounded-full bg-destructive/60" />
        <span className="size-1.5 rounded-full bg-primary/40" />
        <span className="size-1.5 rounded-full bg-tertiary/60" />
      </div>
      <div className="ml-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
        {title}
      </div>
      {tag && (
        <span
          className={cn(
            "ml-auto rounded-sm border px-1.5 py-[1px] font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest",
            tagTone === "primary" && "border-primary/40 bg-primary/10 text-primary",
            tagTone === "tertiary" && "border-tertiary/40 bg-tertiary/10 text-tertiary",
            tagTone === "destructive" &&
              "border-destructive/40 bg-destructive/10 text-destructive",
            tagTone === "muted" && "border-border/60 bg-background/60 text-muted-foreground"
          )}
        >
          {tag}
        </span>
      )}
      {live && (
        <span className="ml-auto flex items-center gap-1 font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-muted-foreground">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          live
        </span>
      )}
    </div>
  );
}

/** Bordered terminal card that wraps window chrome + body content. */
export function TerminalCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border/60 bg-surface-low/80 backdrop-blur-xl",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Section label used above tab panels: "// profile.details". */
export function SectionLabel({
  code,
  description,
  tag,
}: {
  code: string;
  description?: string;
  tag?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
        <span className="text-primary/60">//</span>
        <span className="text-foreground/80">{code}</span>
        {tag && (
          <span className="ml-1 rounded-sm border border-border/60 bg-background/60 px-1.5 py-[1px] text-[8px] text-muted-foreground">
            {tag}
          </span>
        )}
      </div>
      {description && (
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
          <span className="text-muted-foreground/40">//</span> {description}
        </p>
      )}
    </div>
  );
}
