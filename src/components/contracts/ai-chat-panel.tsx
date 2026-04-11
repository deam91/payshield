"use client";

import { useAiContract } from "@/components/contracts/ai-contract-provider";
import { cn } from "@/lib/utils";
import {
  ArrowRightIcon,
  ChatBubbleLeftIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";

const mono = "font-[family-name:var(--font-tech-mono)]";
const microMono = `${mono} text-[10px] uppercase tracking-widest`;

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

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isPanelOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isPanelOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    await sendMessage(text);
  }

  return (
    <>
      {!isPanelOpen && (
        <button
          type="button"
          onClick={() => setIsPanelOpen(true)}
          className="absolute bottom-4 right-4 z-20 flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] shadow-[0_0_24px_rgba(184,195,255,0.3)] transition-transform hover:scale-105"
          aria-label="Open AI assistant"
        >
          <ChatBubbleLeftIcon className="size-5 text-background" />
        </button>
      )}

      {isPanelOpen && (
        <div className="absolute bottom-4 right-4 z-20 flex w-[360px] max-h-[480px] flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl">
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

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {messages.length === 0 && (
              <p className={`${microMono} text-center text-muted-foreground/50 py-8`}>
                // ask about this contract
              </p>
            )}

            {messages.map((msg) => (
              <div key={msg.id}>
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
                    <div className="mt-2 rounded border-l-2 border-primary/30 bg-primary/5 px-2 py-1.5 text-[11px] text-muted-foreground">
                      {msg.suggestion}
                    </div>
                  )}

                  {msg.status === "pending" && (
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => acceptSuggestion(msg.id)}
                        className={`${microMono} rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 font-semibold text-primary transition-colors hover:bg-primary/15`}
                      >
                        ✓ accept
                      </button>
                      <button
                        type="button"
                        onClick={() => rejectSuggestion(msg.id)}
                        className={`${microMono} rounded-md border border-border/40 px-2.5 py-1 text-muted-foreground transition-colors hover:border-border hover:text-foreground`}
                      >
                        ✕ reject
                      </button>
                    </div>
                  )}

                  {msg.status === "accepted" && (
                    <p className={`${microMono} mt-2 text-tertiary`}>✓ accepted</p>
                  )}
                  {msg.status === "rejected" && (
                    <p className={`${microMono} mt-2 text-muted-foreground/50`}>✕ rejected</p>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div>
                <p className={`${microMono} mb-1 text-primary/80`}>assistant</p>
                <div className="rounded-lg border border-primary/15 bg-background/80 px-2.5 py-2">
                  <p className={`${microMono} text-primary/60 animate-pulse`}>generating...</p>
                </div>
              </div>
            )}
          </div>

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
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] transition-opacity disabled:opacity-40"
              aria-label="Send message"
            >
              <ArrowRightIcon className="size-3.5 text-background" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
