"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest`;

interface SparklePopoverProps {
  selectedText: string;
  position: { top: number; left: number };
  onSubmit: (prompt: string) => void;
  onDismiss: () => void;
}

export function SparklePopover({
  selectedText,
  position,
  onSubmit,
  onDismiss,
}: SparklePopoverProps) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  // Dismiss on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onDismiss();
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") onDismiss();
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onDismiss]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    onSubmit(text);
  }

  // Truncate long selections
  const excerpt =
    selectedText.length > 80
      ? `${selectedText.slice(0, 80)}...`
      : selectedText;

  return (
    <motion.div
      ref={containerRef}
      className="absolute z-40 w-[320px] rounded-xl border border-border/60 bg-surface-low/95 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl"
      style={{ top: position.top + 32, left: Math.max(8, position.left - 160) }}
      initial={{ opacity: 0, y: -6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      <p className={`${microMono} mb-2 text-muted-foreground/60`}>
        // edit selected text
      </p>
      <p className="mb-2.5 border-l-2 border-primary/30 pl-2 text-[11px] italic text-muted-foreground/60 line-clamp-2">
        &ldquo;{excerpt}&rdquo;
      </p>
      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="describe the change..."
          className="flex-1 rounded-md border border-border/40 bg-background/80 px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40"
        />
        <motion.button
          type="submit"
          disabled={!input.trim()}
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] disabled:opacity-40"
          aria-label="Send"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.85 }}
        >
          <ArrowRightIcon className="size-3.5 text-background" />
        </motion.button>
      </form>
    </motion.div>
  );
}
