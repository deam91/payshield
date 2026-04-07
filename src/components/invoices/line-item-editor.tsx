"use client";

import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import { duration, easing } from "@/lib/motion";
import { PlusIcon, XMarkIcon } from "@heroicons/react/16/solid";
import type { LineItem } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { TerminalFieldWrap, terminalInputClass } from "@/components/shared/terminal";

interface LineItemEditorProps {
  items: LineItem[];
  onChange: (items: LineItem[]) => void;
}

export function LineItemEditor({ items, onChange }: LineItemEditorProps) {
  function addRow() {
    onChange([...items, { description: "", quantity: 1, rate: 0, amount: 0 }]);
  }

  function removeRow(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof LineItem, value: string) {
    const updated = items.map((item, i) => {
      if (i !== index) return item;
      const next = { ...item };
      if (field === "description") {
        next.description = value;
      } else if (field === "quantity") {
        next.quantity = Math.max(0, Number(value) || 0);
      } else if (field === "rate") {
        next.rate = Math.max(0, Number(value) || 0);
      }
      next.amount = next.quantity * next.rate;
      return next;
    });
    onChange(updated);
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="overflow-hidden rounded-md border border-border/60 bg-background/30">
        {/* Header */}
        <div className="grid grid-cols-[1fr_70px_90px_100px_28px] items-center gap-2 border-b border-border/60 bg-background/40 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          <span>› description</span>
          <span>› qty</span>
          <span>› rate</span>
          <span className="text-right">› amount</span>
          <span />
        </div>

        {/* Rows */}
        <div>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
              // no line items · click $ add_line_item
            </p>
          ) : (
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: duration.normal, ease: easing.smooth }}
                  className="grid grid-cols-[1fr_70px_90px_100px_28px] items-center gap-2 border-b border-border/30 px-3 py-2 last:border-b-0"
                >
                  <TerminalFieldWrap>
                    <Input
                      placeholder="service description"
                      value={item.description}
                      onChange={(e) => updateItem(index, "description", e.target.value)}
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, "quantity", e.target.value)}
                    className={`${terminalInputClass} pl-2.5`}
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.rate}
                    onChange={(e) => updateItem(index, "rate", e.target.value)}
                    className={`${terminalInputClass} pl-2.5`}
                  />
                  <div className="text-right font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold text-foreground">
                    {formatCurrency(item.amount)}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    aria-label="Remove line item"
                    className="rounded-sm border border-transparent p-1 text-muted-foreground/60 transition-all hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                  >
                    <XMarkIcon className="size-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Footer */}
        <div className="grid grid-cols-[1fr_70px_90px_100px_28px] items-center gap-2 border-t border-border/60 bg-background/40 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest">
          <span className="col-span-3 text-right text-muted-foreground/70">$ subtotal →</span>
          <span className="text-right font-semibold text-primary">{formatCurrency(total)}</span>
          <span />
        </div>
      </div>

      <button
        type="button"
        onClick={addRow}
        className="group inline-flex items-center gap-1.5 self-start font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary/80 transition-colors hover:text-primary"
      >
        <PlusIcon className="size-3" />
        $ add_line_item
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </button>
    </div>
  );
}
