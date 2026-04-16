# AI Contract Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add AI-powered editing to the contract review step — a floating chat panel for general requests and a sparkle button for text-selection edits, with accept/reject controls and Ctrl+Z undo.

**Architecture:** Hybrid popover→panel approach. A React context (`AiContractProvider`) coordinates state between the sparkle button, sparkle popover, and chat panel. All AI suggestions render in the chat panel with Accept/Reject. The API endpoint calls OpenRouter (Gemma 4) with the full contract text + conversation history. TipTap transactions enable single-step undo.

**Tech Stack:** TipTap (existing), React Context, OpenRouter API, Heroicons (`SparklesIcon`, `ArrowRightIcon`, `XMarkIcon`, `ChatBubbleLeftIcon`), existing terminal/mono styling patterns.

**Spec:** `docs/superpowers/specs/2026-04-11-ai-contract-editor-design.md`

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/types/index.ts` | Modify | Add `ChatMessage` type |
| `src/app/api/contracts/ai-edit/route.ts` | Create | AI editing endpoint |
| `src/components/contracts/ai-contract-provider.tsx` | Create | React context coordinating all AI state |
| `src/components/contracts/ai-chat-panel.tsx` | Create | Chat panel UI with message history + accept/reject |
| `src/components/contracts/sparkle-button.tsx` | Create | Selection-anchored ✦ button |
| `src/components/contracts/sparkle-popover.tsx` | Create | Minimal input popover from sparkle |
| `src/components/ui/document-editor.tsx` | Modify | Add `onEditorReady` callback prop |
| `src/components/contracts/contract-form.tsx` | Modify | Wire AI components into review step |

---

### Task 1: Add `ChatMessage` type

**Files:**
- Modify: `src/types/index.ts`

- [ ] **Step 1: Add the ChatMessage type at the end of the file**

```ts
// ─── AI Contract Editor ──────────────────────────────────────────────────────

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  selectedText?: string
  selectedRange?: { from: number; to: number }
  suggestion?: string
  description?: string
  status?: "pending" | "accepted" | "rejected"
  timestamp: number
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types/index.ts
git commit -m "feat(contracts): add ChatMessage type for AI editor"
```

---

### Task 2: Create AI editing API endpoint

**Files:**
- Create: `src/app/api/contracts/ai-edit/route.ts`

- [ ] **Step 1: Create the endpoint**

Follow the exact pattern from `src/app/api/contracts/generate-summary/route.ts` — same auth check, same tier gate (`canUseAiSummary`), same OpenRouter call pattern. Key differences: accepts `contract_html`, `prompt`, optional `selected_text`, and optional `history` array. Returns `{ suggestion, description }`.

```ts
import { createClient } from "@/lib/supabase/server";
import { canUseAiSummary } from "@/lib/tier-limits";
import type { SubscriptionTier } from "@/types";
import { NextResponse } from "next/server";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const AI_MODEL = "google/gemma-4-31b-it:free";
const TIMEOUT_MS = 30_000;

interface RequestBody {
  contract_html: string;
  prompt: string;
  selected_text?: string;
  history?: { role: "user" | "assistant"; content: string }[];
}

function buildSystemPrompt(selectedText?: string): string {
  const base = `You are a contract editing assistant for freelancers. Your job is to suggest precise text changes to contracts.

Rules:
- Keep legal language professional but clear
- Do not change anything the user didn't ask about
- Be concise in your description`;

  if (selectedText) {
    return `${base}

The user has selected specific text they want changed. Return ONLY the replacement text for the selected portion. Do not include surrounding text.

Respond in this exact JSON format:
{"suggestion": "the replacement text", "description": "brief explanation of what changed"}`;
  }

  return `${base}

The user wants a general change to the contract. Return the specific section or paragraph that should be changed, with the change applied.

Respond in this exact JSON format:
{"suggestion": "the updated text for the relevant section", "description": "brief explanation of what changed"}`;
}

export async function POST(request: Request) {
  try {
    const body: RequestBody = await request.json();
    const { contract_html, prompt, selected_text, history } = body;

    if (!contract_html || !prompt) {
      return NextResponse.json(
        { error: "contract_html and prompt are required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check tier
    const { data: sub } = await supabase
      .from("subscription_details")
      .select("subscription_tier")
      .eq("user_id", user.id)
      .single();

    const tier = ((sub as { subscription_tier: string } | null)
      ?.subscription_tier ?? "free") as SubscriptionTier;

    if (!canUseAiSummary(tier)) {
      return NextResponse.json(
        { error: "upgrade_required", feature: "ai_edit" },
        { status: 403 },
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI editing is not configured" },
        { status: 503 },
      );
    }

    // Build messages array
    const messages: { role: string; content: string }[] = [
      { role: "system", content: buildSystemPrompt(selected_text) },
    ];

    // Add conversation history (last 5 exchanges)
    if (history && history.length > 0) {
      const recentHistory = history.slice(-10); // 5 exchanges = 10 messages
      for (const msg of recentHistory) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    // Build the user message
    let userMessage = `Here is the current contract:\n\n${contract_html}\n\n`;
    if (selected_text) {
      userMessage += `The user selected this text: "${selected_text}"\n\n`;
    }
    userMessage += `User request: ${prompt}`;

    messages.push({ role: "user", content: userMessage });

    // Call OpenRouter with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const aiResponse = await fetch(OPENROUTER_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_APP_URL ?? "https://payshield.app",
          "X-Title": "PayShield",
        },
        body: JSON.stringify({ model: AI_MODEL, messages }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!aiResponse.ok) {
        const errText = await aiResponse.text();
        console.error("OpenRouter API error:", errText);
        return NextResponse.json(
          { error: "AI generation failed. Please try again." },
          { status: 502 },
        );
      }

      const aiData = await aiResponse.json();
      const rawContent: string =
        aiData?.choices?.[0]?.message?.content ?? "";

      if (!rawContent) {
        return NextResponse.json(
          { error: "Empty response from AI. Please try again." },
          { status: 502 },
        );
      }

      // Parse JSON response from AI
      try {
        // Extract JSON from potential markdown code fences
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("No JSON found");
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json({
          suggestion: parsed.suggestion ?? rawContent,
          description: parsed.description ?? "Changes applied",
        });
      } catch {
        // If AI didn't return valid JSON, use raw content as suggestion
        return NextResponse.json({
          suggestion: rawContent,
          description: "Changes suggested",
        });
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof DOMException && err.name === "AbortError") {
        return NextResponse.json(
          { error: "Request timed out. Please try again." },
          { status: 504 },
        );
      }
      throw err;
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/contracts/ai-edit/route.ts
git commit -m "feat(contracts): add AI editing API endpoint"
```

---

### Task 3: Add `onEditorReady` prop to DocumentEditor

**Files:**
- Modify: `src/components/ui/document-editor.tsx`

- [ ] **Step 1: Add the callback prop**

In the `DocumentEditorProps` interface (line 9), add:

```ts
interface DocumentEditorProps {
  initialHtml: string
  onSave: (html: string) => Promise<void>
  onEditorReady?: (editor: import("@tiptap/react").Editor) => void
  className?: string
}
```

- [ ] **Step 2: Call the callback when editor is ready**

After the `useEditor` hook (line 25), add an effect that fires the callback:

```ts
useEffect(() => {
  if (editor && onEditorReady) {
    onEditorReady(editor)
  }
}, [editor, onEditorReady])
```

Update the destructured props in the function signature to include `onEditorReady`:

```ts
export function DocumentEditor({ initialHtml, onSave, onEditorReady, className }: DocumentEditorProps) {
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/document-editor.tsx
git commit -m "feat(editor): add onEditorReady callback prop"
```

---

### Task 4: Create `AiContractProvider`

**Files:**
- Create: `src/components/contracts/ai-contract-provider.tsx`

- [ ] **Step 1: Create the provider**

```tsx
"use client";

import type { ChatMessage } from "@/types";
import type { Editor } from "@tiptap/react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface AiContractContextValue {
  messages: ChatMessage[];
  isLoading: boolean;
  isPanelOpen: boolean;
  setIsPanelOpen: (open: boolean) => void;
  sendMessage: (
    text: string,
    selectedText?: string,
    selectedRange?: { from: number; to: number },
  ) => Promise<void>;
  acceptSuggestion: (messageId: string) => void;
  rejectSuggestion: (messageId: string) => void;
}

const AiContractContext = createContext<AiContractContextValue | null>(null);

export function useAiContract() {
  const ctx = useContext(AiContractContext);
  if (!ctx)
    throw new Error("useAiContract must be used within AiContractProvider");
  return ctx;
}

interface AiContractProviderProps {
  children: ReactNode;
  editorRef: React.RefObject<Editor | null>;
  getContractHtml: () => string;
}

const MAX_HISTORY = 10; // 5 exchanges

export function AiContractProvider({
  children,
  editorRef,
  getContractHtml,
}: AiContractProviderProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (
      text: string,
      selectedText?: string,
      selectedRange?: { from: number; to: number },
    ) => {
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        selectedText,
        selectedRange,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsPanelOpen(true);
      setIsLoading(true);

      // Build history for API
      const history = messages.slice(-MAX_HISTORY).map((m) => ({
        role: m.role as "user" | "assistant",
        content:
          m.role === "assistant" ? (m.suggestion ?? m.content) : m.content,
      }));

      try {
        abortRef.current = new AbortController();
        const res = await fetch("/api/contracts/ai-edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contract_html: getContractHtml(),
            prompt: text,
            selected_text: selectedText,
            history,
          }),
          signal: abortRef.current.signal,
        });

        const data = await res.json();

        if (!res.ok) {
          const errorMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.error ?? "Something went wrong. Please try again.",
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, errorMsg]);
          return;
        }

        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.description ?? "Here's my suggestion:",
          suggestion: data.suggestion,
          description: data.description,
          selectedText,
          selectedRange,
          status: "pending",
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const errorMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Request failed. Please try again.",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsLoading(false);
        abortRef.current = null;
      }
    },
    [messages, getContractHtml],
  );

  const acceptSuggestion = useCallback(
    (messageId: string) => {
      const msg = messages.find((m) => m.id === messageId);
      if (!msg?.suggestion || !editorRef.current) return;

      const editor = editorRef.current;

      if (msg.selectedRange) {
        // Selection-based edit: replace the selected range
        editor
          .chain()
          .focus()
          .deleteRange(msg.selectedRange)
          .insertContentAt(msg.selectedRange.from, msg.suggestion)
          .run();
      } else {
        // General edit: replace entire content with suggestion applied
        // The AI returns the changed section — insert at cursor or append
        const currentContent = editor.getHTML();
        // Try to find and replace the relevant section
        if (currentContent.includes(msg.suggestion)) {
          // Already present, skip
        } else {
          // For general edits, set the full content
          // The AI was given the full contract and asked to return the changed section
          // We'll insert the suggestion at the current cursor position
          editor.chain().focus().insertContent(msg.suggestion).run();
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, status: "accepted" as const } : m,
        ),
      );
    },
    [messages, editorRef],
  );

  const rejectSuggestion = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, status: "rejected" as const } : m,
      ),
    );
  }, []);

  return (
    <AiContractContext.Provider
      value={{
        messages,
        isLoading,
        isPanelOpen,
        setIsPanelOpen,
        sendMessage,
        acceptSuggestion,
        rejectSuggestion,
      }}
    >
      {children}
    </AiContractContext.Provider>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/contracts/ai-contract-provider.tsx
git commit -m "feat(contracts): add AiContractProvider context"
```

---

### Task 5: Create `AiChatPanel`

**Files:**
- Create: `src/components/contracts/ai-chat-panel.tsx`

- [ ] **Step 1: Create the chat panel component**

```tsx
"use client";

import { useAiContract } from "@/components/contracts/ai-contract-provider";
import { cn } from "@/lib/utils";
import {
  ArrowRightIcon,
  ChatBubbleLeftIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef, useState } from "react";

const mono =
  "font-[family-name:var(--font-tech-mono)]";
const microMono =
  `${mono} text-[10px] uppercase tracking-widest`;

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

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when panel opens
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
      {/* Floating chat button */}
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

      {/* Chat panel */}
      {isPanelOpen && (
        <div className="absolute bottom-4 right-4 z-20 flex w-[360px] max-h-[480px] flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/60 px-3.5 py-2.5">
            <span
              className={`${microMono} font-semibold text-primary`}
            >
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
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3"
          >
            {messages.length === 0 && (
              <p
                className={`${microMono} text-center text-muted-foreground/50 py-8`}
              >
                // ask about this contract
              </p>
            )}

            {messages.map((msg) => (
              <div key={msg.id}>
                {/* Role label */}
                <p
                  className={`${microMono} mb-1 ${msg.role === "assistant" ? "text-primary/80" : "text-muted-foreground/60"}`}
                >
                  {msg.role === "user" ? "you" : "assistant"}
                  {msg.role === "user" && msg.selectedText && (
                    <span className="ml-1.5 text-primary">
                      • selected text
                    </span>
                  )}
                </p>

                {/* Message bubble */}
                <div
                  className={cn(
                    "rounded-lg border px-2.5 py-2 text-xs",
                    msg.role === "assistant"
                      ? "border-primary/15 bg-background/80"
                      : "border-border/40 bg-background/60",
                  )}
                >
                  {/* Show selected text excerpt for sparkle messages */}
                  {msg.role === "user" && msg.selectedText && (
                    <p className="mb-1.5 border-l-2 border-border/40 pl-2 text-[10px] italic text-muted-foreground/60 line-clamp-2">
                      &ldquo;{msg.selectedText}&rdquo;
                    </p>
                  )}

                  <p className="text-foreground/90">{msg.content}</p>

                  {/* Suggestion block */}
                  {msg.suggestion && (
                    <div className="mt-2 rounded border-l-2 border-primary/30 bg-primary/5 px-2 py-1.5 text-[11px] text-muted-foreground">
                      {msg.suggestion}
                    </div>
                  )}

                  {/* Accept/Reject buttons */}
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

                  {/* Status badges */}
                  {msg.status === "accepted" && (
                    <p
                      className={`${microMono} mt-2 text-tertiary`}
                    >
                      ✓ accepted
                    </p>
                  )}
                  {msg.status === "rejected" && (
                    <p
                      className={`${microMono} mt-2 text-muted-foreground/50`}
                    >
                      ✕ rejected
                    </p>
                  )}
                </div>
              </div>
            ))}

            {/* Loading indicator in chat */}
            {isLoading && (
              <div>
                <p className={`${microMono} mb-1 text-primary/80`}>
                  assistant
                </p>
                <div className="rounded-lg border border-primary/15 bg-background/80 px-2.5 py-2">
                  <p className={`${microMono} text-primary/60 animate-pulse`}>
                    generating...
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-1.5 border-t border-border/60 px-3.5 py-2.5"
          >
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/contracts/ai-chat-panel.tsx
git commit -m "feat(contracts): add AI chat panel component"
```

---

### Task 6: Create `SparkleButton`

**Files:**
- Create: `src/components/contracts/sparkle-button.tsx`

- [ ] **Step 1: Create the sparkle button component**

This listens to TipTap editor selection changes and shows a ✦ button positioned below and at the trailing edge of the selected text.

```tsx
"use client";

import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";

interface SparkleButtonProps {
  editor: Editor | null;
  onClickSparkle: (selectedText: string, range: { from: number; to: number }) => void;
}

interface Position {
  top: number;
  left: number;
}

export function SparkleButton({ editor, onClickSparkle }: SparkleButtonProps) {
  const [position, setPosition] = useState<Position | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!editor) return;

    function handleSelectionUpdate() {
      if (!editor) return;
      const { from, to } = editor.state.selection;
      const text = editor.state.doc.textBetween(from, to, " ");

      if (!text.trim() || from === to) {
        setVisible(false);
        return;
      }

      // Get the bounding rect of the selection end
      const editorView = editor.view;
      const endCoords = editorView.coordsAtPos(to);
      const editorRect = editorView.dom.closest(".ProseMirror")?.getBoundingClientRect();

      if (!editorRect) {
        setVisible(false);
        return;
      }

      setPosition({
        top: endCoords.bottom - editorRect.top + 4,
        left: endCoords.left - editorRect.left,
      });
      setVisible(true);
    }

    editor.on("selectionUpdate", handleSelectionUpdate);

    // Also hide on blur
    function handleBlur() {
      // Delay to allow click on sparkle button
      setTimeout(() => {
        if (!editor?.isFocused) {
          setVisible(false);
        }
      }, 200);
    }

    editor.on("blur", handleBlur);

    return () => {
      editor.off("selectionUpdate", handleSelectionUpdate);
      editor.off("blur", handleBlur);
    };
  }, [editor]);

  if (!visible || !position || !editor) return null;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, " ");
    if (text.trim()) {
      onClickSparkle(text, { from, to });
    }
  }

  return (
    <button
      type="button"
      onMouseDown={handleClick}
      className="absolute z-30 flex size-[26px] items-center justify-center rounded-full bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] text-[12px] shadow-[0_0_14px_rgba(184,195,255,0.4)] transition-transform hover:scale-110"
      style={{ top: position.top, left: position.left }}
      aria-label="AI edit selected text"
    >
      ✦
    </button>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/contracts/sparkle-button.tsx
git commit -m "feat(contracts): add SparkleButton component"
```

---

### Task 7: Create `SparklePopover`

**Files:**
- Create: `src/components/contracts/sparkle-popover.tsx`

- [ ] **Step 1: Create the popover component**

```tsx
"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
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
    <div
      ref={containerRef}
      className="absolute z-40 w-[320px] rounded-xl border border-border/60 bg-surface-low/95 p-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl"
      style={{ top: position.top + 32, left: Math.max(8, position.left - 160) }}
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
        <button
          type="submit"
          disabled={!input.trim()}
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] transition-opacity disabled:opacity-40"
          aria-label="Send"
        >
          <ArrowRightIcon className="size-3.5 text-background" />
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/contracts/sparkle-popover.tsx
git commit -m "feat(contracts): add SparklePopover component"
```

---

### Task 8: Wire everything into the contract form review step

**Files:**
- Modify: `src/components/contracts/contract-form.tsx` (lines 1-40 imports, lines 1007-1051 review tab)

- [ ] **Step 1: Add imports at top of contract-form.tsx**

Add these imports after the existing imports (around line 38):

```ts
import { AiContractProvider } from "./ai-contract-provider";
import { AiChatPanel } from "./ai-chat-panel";
import { SparkleButton } from "./sparkle-button";
import { SparklePopover } from "./sparkle-popover";
```

- [ ] **Step 2: Add AI state inside the ContractForm component**

After the existing state declarations (around line 119, after `useTransition`), add:

```ts
import type { Editor } from "@tiptap/react";

// ... inside the component:
const editorRef = useRef<Editor | null>(null);
const [sparkleData, setSparkleData] = useState<{
  text: string;
  range: { from: number; to: number };
  position: { top: number; left: number };
} | null>(null);
```

Also add `useRef` to the React import at line 35:

```ts
import { useCallback, useRef, useState, useTransition } from "react";
```

- [ ] **Step 3: Add handler functions inside the component**

After the state declarations:

```ts
const getContractHtml = useCallback(() => {
  if (editorRef.current) return editorRef.current.getHTML();
  return contentHtml ?? mdToHtml(buildFinalContract());
}, [contentHtml]);

function handleSparkleClick(
  selectedText: string,
  range: { from: number; to: number },
) {
  if (!editorRef.current) return;
  const view = editorRef.current.view;
  const endCoords = view.coordsAtPos(range.to);
  const editorContainer = view.dom.closest("[data-ai-editor]");
  const containerRect = editorContainer?.getBoundingClientRect();
  if (!containerRect) return;

  setSparkleData({
    text: selectedText,
    range,
    position: {
      top: endCoords.bottom - containerRect.top,
      left: endCoords.left - containerRect.left,
    },
  });
}
```

- [ ] **Step 4: Replace the review TabsContent (lines 1007-1051)**

Replace the entire review tab content:

```tsx
{/* ── Tab 5: Review ───────────────────────────────── */}
<TabsContent value="review" className="mt-4">
  <AiContractProvider
    editorRef={editorRef}
    getContractHtml={getContractHtml}
  >
    <TerminalCard>
      <WindowChrome
        title="~/contracts/new/05.review"
        tag={isPending ? "saving" : "review"}
        tagTone={isPending ? "primary" : "tertiary"}
        live={isPending}
      />
      <div className={sectionBodyClass}>
        <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
          // review and edit the final contract before creating it
        </p>
        <div
          className="relative h-[600px] overflow-hidden rounded-md border border-border/60"
          data-ai-editor
        >
          <DocumentEditor
            initialHtml={contentHtml ?? mdToHtml(buildFinalContract())}
            onSave={async (html) => {
              setContentHtml(html);
            }}
            onEditorReady={(editor) => {
              editorRef.current = editor;
            }}
            className="h-full"
          />

          {/* Sparkle button on selection */}
          <SparkleButton
            editor={editorRef.current}
            onClickSparkle={handleSparkleClick}
          />

          {/* Sparkle popover */}
          {sparkleData && (
            <SparklePopover
              selectedText={sparkleData.text}
              position={sparkleData.position}
              onSubmit={(prompt) => {
                // This triggers sendMessage via the provider
                const ctx = document.querySelector(
                  "[data-ai-editor]",
                );
                // Access the provider via a ref pattern
                setSparkleData(null);
                // We need to call sendMessage from the provider
                // Use a callback ref pattern instead
              }}
              onDismiss={() => setSparkleData(null)}
            />
          )}

          {/* AI Chat Panel */}
          <AiChatPanel />

          {/* Loading overlay */}
          <AiLoadingOverlay />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="button"
            onClick={() => setActiveTab("clauses")}
            className={ghostBtnClass}
          >
            ← $ back
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !title.trim()}
            className={primaryBtnClass}
          >
            {isPending ? "$ creating..." : "$ create_contract"}
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </button>
        </div>
      </div>
    </TerminalCard>
  </AiContractProvider>
</TabsContent>
```

- [ ] **Step 5: Add AiLoadingOverlay inline component**

Add this component inside contract-form.tsx before the `ContractForm` export, or as a small inline component:

```tsx
function AiLoadingOverlay() {
  // Import useAiContract at usage — this component must be inside AiContractProvider
  const { isLoading } = useAiContract();
  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-md bg-background/60 backdrop-blur-[2px]">
      <div className="size-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
        generating suggestion...
      </p>
    </div>
  );
}
```

Add the import for `useAiContract` at the top with the other AI imports:

```ts
import { useAiContract } from "./ai-contract-provider";
```

- [ ] **Step 6: Fix the SparklePopover submit to use the provider**

The sparkle popover needs to call `sendMessage` from the provider. Refactor the sparkle interaction to use a wrapper component inside the provider:

Create `AiSparkleManager` as an inline component in contract-form.tsx:

```tsx
function AiSparkleManager({
  editor,
}: {
  editor: Editor | null;
}) {
  const { sendMessage } = useAiContract();
  const [sparkleData, setSparkleData] = useState<{
    text: string;
    range: { from: number; to: number };
    position: { top: number; left: number };
  } | null>(null);

  function handleSparkleClick(
    selectedText: string,
    range: { from: number; to: number },
  ) {
    if (!editor) return;
    const view = editor.view;
    const endCoords = view.coordsAtPos(range.to);
    const editorContainer = view.dom.closest("[data-ai-editor]");
    const containerRect = editorContainer?.getBoundingClientRect();
    if (!containerRect) return;

    setSparkleData({
      text: selectedText,
      range,
      position: {
        top: endCoords.bottom - containerRect.top,
        left: endCoords.left - containerRect.left,
      },
    });
  }

  return (
    <>
      <SparkleButton
        editor={editor}
        onClickSparkle={handleSparkleClick}
      />
      {sparkleData && (
        <SparklePopover
          selectedText={sparkleData.text}
          position={sparkleData.position}
          onSubmit={(prompt) => {
            sendMessage(prompt, sparkleData.text, sparkleData.range);
            setSparkleData(null);
          }}
          onDismiss={() => setSparkleData(null)}
        />
      )}
    </>
  );
}
```

Then in the review tab, replace the inline SparkleButton/SparklePopover with:

```tsx
<AiSparkleManager editor={editorRef.current} />
```

- [ ] **Step 7: Run typecheck**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npx tsc --noEmit --pretty 2>&1 | head -40
```

Expected: No errors. Fix any type issues.

- [ ] **Step 8: Commit**

```bash
git add src/components/contracts/contract-form.tsx
git commit -m "feat(contracts): wire AI editing into review step"
```

---

### Task 9: Change document editor background for review step

**Files:**
- Modify: `src/components/ui/document-editor.tsx`

- [ ] **Step 1: Add a `canvasBg` prop to DocumentEditor**

Update the interface:

```ts
interface DocumentEditorProps {
  initialHtml: string
  onSave: (html: string) => Promise<void>
  onEditorReady?: (editor: import("@tiptap/react").Editor) => void
  canvasBg?: string
  className?: string
}
```

- [ ] **Step 2: Use the prop in the canvas div**

Change line 192 from:

```tsx
<div className="flex-1 overflow-y-auto bg-[#f0f0f0] dark:bg-neutral-700 p-8">
```

To:

```tsx
<div className={cn("flex-1 overflow-y-auto p-8", canvasBg ?? "bg-[#f0f0f0] dark:bg-neutral-700")}>
```

Update the destructured props:

```ts
export function DocumentEditor({ initialHtml, onSave, onEditorReady, canvasBg, className }: DocumentEditorProps) {
```

- [ ] **Step 3: Pass the custom background in contract-form.tsx**

In the review step's `DocumentEditor` usage, add:

```tsx
<DocumentEditor
  initialHtml={contentHtml ?? mdToHtml(buildFinalContract())}
  onSave={async (html) => {
    setContentHtml(html);
  }}
  onEditorReady={(editor) => {
    editorRef.current = editor;
  }}
  canvasBg="bg-surface-low"
  className="h-full"
/>
```

- [ ] **Step 4: Commit**

```bash
git add src/components/ui/document-editor.tsx src/components/contracts/contract-form.tsx
git commit -m "feat(contracts): use surface-low background for review step editor"
```

---

### Task 10: Manual end-to-end verification

- [ ] **Step 1: Start the dev server**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield && npm run dev
```

- [ ] **Step 2: Test floating chat**

1. Navigate to `/contracts/new`
2. Fill in basic details through steps 1-4
3. Reach the review step (Tab 05)
4. Verify the document background matches the card (`surface-low`)
5. Click the floating chat button (bottom-right)
6. Type a request (e.g., "make the payment terms more protective")
7. Verify loading overlay appears and editor freezes
8. Verify suggestion appears in chat with Accept/Reject
9. Click Accept → verify text changes in editor
10. Press Ctrl+Z → verify the change is undone

- [ ] **Step 3: Test sparkle flow**

1. Select text in the editor
2. Verify ✦ button appears below the selection at the end of the last word
3. Click ✦ → verify popover appears with the excerpt
4. Type a change request and submit
5. Verify the popover closes and the chat panel opens with the request
6. Accept the suggestion → verify only the selected text is replaced
7. Ctrl+Z → verify undo works

- [ ] **Step 4: Test dismissals**

1. Select text → sparkle appears → click outside → sparkle disappears
2. Select text → sparkle → click ✦ → popover appears → press Escape → popover dismissed
3. Open chat panel → click X → panel closes

- [ ] **Step 5: Test error/timeout**

1. Temporarily set an invalid `OPENROUTER_API_KEY` in `.env.local`
2. Send a chat request → verify error message appears in chat
3. Verify loading overlay clears

- [ ] **Step 6: Test tier gate (if possible)**

1. Use a free-tier account
2. Try using the AI chat → verify a 403 or appropriate error message
