"use client";

import * as React from "react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * Parse a YYYY-MM-DD string into a local Date (avoids the UTC midnight gotcha
 * of `new Date("2026-04-08")` which can render as the previous day in negative
 * UTC offsets).
 */
function parseISODate(value: string | undefined | null): Date | undefined {
  if (!value) return undefined;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return undefined;
  const [, y, mo, d] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d));
}

/** Format a Date as YYYY-MM-DD using local components. */
function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface DatePickerProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  min?: string;
  max?: string;
}

export function DatePicker({
  id,
  name,
  value,
  defaultValue,
  onChange,
  required,
  disabled,
  placeholder = "yyyy-mm-dd",
  className,
  min,
  max,
}: DatePickerProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<string>(defaultValue ?? "");
  const current = isControlled ? (value ?? "") : internal;
  const [open, setOpen] = React.useState(false);

  const selected = parseISODate(current);
  const minDate = parseISODate(min);
  const maxDate = parseISODate(max);

  function commit(next: string) {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    commit("");
  }

  return (
    <Popover open={open} onOpenChange={(o) => !disabled && setOpen(o)}>
      {/* Hidden input for FormData / native form validation */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={current}
          required={required}
        />
      )}
      <PopoverTrigger
        render={
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(
              "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border/60 bg-background/40 pl-6 pr-2.5 font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-foreground transition-colors hover:border-border focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
              !current && "text-muted-foreground/50",
              className
            )}
          >
            <span className="truncate">{current || placeholder}</span>
            <span className="flex shrink-0 items-center gap-1.5">
              {current && !disabled && !required && (
                <span
                  role="button"
                  tabIndex={-1}
                  onClick={handleClear}
                  className="text-muted-foreground/50 transition-colors hover:text-foreground"
                  aria-label="clear date"
                >
                  ×
                </span>
              )}
              <span aria-hidden className="text-[10px] leading-none text-muted-foreground/60">
                ▾
              </span>
            </span>
          </button>
        }
      />
      <PopoverContent
        align="start"
        className="w-auto overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 text-foreground shadow-lg shadow-black/30 backdrop-blur-xl ring-0"
      >
        <div className="flex items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2">
          <div className="flex gap-1">
            <span className="size-1.5 rounded-full bg-destructive/60" />
            <span className="size-1.5 rounded-full bg-primary/40" />
            <span className="size-1.5 rounded-full bg-tertiary/60" />
          </div>
          <div className="ml-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
            ~/payshield/date
          </div>
        </div>
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => {
            if (!d) {
              commit("");
              return;
            }
            commit(formatISODate(d));
            setOpen(false);
          }}
          disabled={(date) => {
            if (minDate && date < minDate) return true;
            if (maxDate && date > maxDate) return true;
            return false;
          }}
          defaultMonth={selected ?? undefined}
        />
      </PopoverContent>
    </Popover>
  );
}
