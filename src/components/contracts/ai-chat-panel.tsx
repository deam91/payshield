"use client";

import { useAiContract } from "@/components/contracts/ai-contract-provider";
import { cn } from "@/lib/utils";
import {
  ArrowRightIcon,
  ChatBubbleLeftIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest`;

function sanitizeForDisplay(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/\bon\w+\s*=\s*\S+/gi, "")
    .replace(/javascript\s*:/gi, "");
}

export function AiChatPanel() {
  const {
    messages,
    isLoading,
    isPanelOpen,
    setIsPanelOpen,
    sendMessage,
    acceptSuggestion,
    rejectSuggestion,
  } = useAiContract();

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isPanelOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isPanelOpen]);

  // Close on click outside
  useEffect(() => {
    if (!isPanelOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node)
      ) {
        setIsPanelOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isPanelOpen, setIsPanelOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    await sendMessage(text);
  }

  return (
    <>
      {/* Floating chat button */}
      <AnimatePresence>
        {!isPanelOpen && (
          <motion.button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            className="absolute bottom-4 right-4 z-20 flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] shadow-[0_0_24px_rgba(184,195,255,0.3)]"
            aria-label="Open AI assistant"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <ChatBubbleLeftIcon className="size-5 text-background" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {isPanelOpen && (
          <motion.div
            ref={panelRef}
            className="absolute bottom-4 right-4 z-20 flex w-[360px] max-h-[480px] flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/60 px-3.5 py-2.5">
              <span className={`${microMono} font-semibold text-primary`}>
                ✦ contract assistant
              </span>
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <span className={`${microMono} text-muted-foreground/60`}>
                    {messages.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsPanelOpen(false)}
                  className="rounded-md p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Close panel"
                >
                  <XMarkIcon className="size-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
              {messages.length === 0 && (
                <p className={`${microMono} text-center text-muted-foreground/50 py-8`}>
                  // ask about this contract
                </p>
              )}

              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  >
                    <p className={`${microMono} mb-1 ${msg.role === "assistant" ? "text-primary/80" : "text-muted-foreground/60"}`}>
                      {msg.role === "user" ? "you" : "assistant"}
                      {msg.role === "user" && msg.selectedText && (
                        <span className="ml-1.5 text-primary">• selected text</span>
                      )}
                    </p>

                    <div className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs",
                      msg.role === "assistant"
                        ? "border-primary/15 bg-background/80"
                        : "border-border/40 bg-background/60",
                    )}>
                      {msg.role === "user" && msg.selectedText && (
                        <p className="mb-1.5 border-l-2 border-border/40 pl-2 text-[10px] italic text-muted-foreground/60 line-clamp-2">
                          &ldquo;{msg.selectedText}&rdquo;
                        </p>
                      )}

                      <p className="text-foreground/90">{msg.content}</p>

                      {msg.suggestion && (
                        <motion.div
                          className="mt-2 rounded border-l-2 border-primary/30 bg-primary/5 px-2 py-1.5 text-[11px] text-muted-foreground prose prose-xs prose-invert max-w-none [&_*]:text-muted-foreground [&_*]:m-0"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          transition={{ duration: 0.2 }}
                          // Content is sanitized via sanitizeForDisplay (strips scripts, event handlers, javascript: URIs)
                          dangerouslySetInnerHTML={{ __html: sanitizeForDisplay(msg.suggestion) }}
                        />
                      )}

                      {msg.status === "pending" && (
                        <motion.div
                          className="mt-2 flex gap-1.5"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.15 }}
                        >
                          <motion.button
                            type="button"
                            onClick={() => acceptSuggestion(msg.id)}
                            className={`${microMono} rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 font-semibold text-primary`}
                            whileHover={{ scale: 1.04, backgroundColor: "rgba(184,195,255,0.15)" }}
                            whileTap={{ scale: 0.96 }}
                          >
                            ✓ accept
                          </motion.button>
                          <motion.button
                            type="button"
                            onClick={() => rejectSuggestion(msg.id)}
                            className={`${microMono} rounded-md border border-border/40 px-2.5 py-1 text-muted-foreground`}
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.96 }}
                          >
                            ✕ reject
                          </motion.button>
                        </motion.div>
                      )}

                      {msg.status === "accepted" && (
                        <motion.p
                          className={`${microMono} mt-2 text-tertiary`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                        >
                          ✓ accepted
                        </motion.p>
                      )}
                      {msg.status === "rejected" && (
                        <motion.p
                          className={`${microMono} mt-2 text-muted-foreground/50`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                        >
                          ✕ rejected
                        </motion.p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  <p className={`${microMono} mb-1 text-primary/80`}>assistant</p>
                  <div className="rounded-lg border border-primary/15 bg-background/80 px-2.5 py-2">
                    <p className={`${microMono} text-primary/60 animate-pulse`}>generating...</p>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="flex items-center gap-1.5 border-t border-border/60 px-3.5 py-2.5">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                placeholder="ask about this contract..."
                className="flex-1 bg-background/80 border border-border/40 rounded-md px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/40 outline-none focus:border-primary/40 disabled:opacity-50"
              />
              <motion.button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] disabled:opacity-40"
                aria-label="Send message"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.85 }}
              >
                <ArrowRightIcon className="size-3.5 text-background" />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
