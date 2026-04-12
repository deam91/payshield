"use client";

import type { ChatMessage } from "@/types";
import type { Editor } from "@tiptap/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
  const messagesRef = useRef<ChatMessage[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Strip HTML tags and event handlers for safe TipTap insertion
  function sanitizeHtml(html: string): string {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\bon\w+\s*=\s*\S+/gi, "")
      .replace(/javascript\s*:/gi, "");
  }

  const sendMessage = useCallback(
    async (
      text: string,
      selectedText?: string,
      selectedRange?: { from: number; to: number },
    ) => {
      if (isLoading) return;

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

      // Build history from ref to avoid stale closure
      const history = messagesRef.current.slice(-MAX_HISTORY).map((m) => ({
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

        const hasSuggestion = !!data.suggestion && data.suggestion !== data.description;
        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: hasSuggestion
            ? (data.description ?? "Here's my suggestion:")
            : (data.description || data.suggestion || "No response."),
          suggestion: hasSuggestion ? data.suggestion : undefined,
          description: data.description,
          selectedText,
          selectedRange,
          status: hasSuggestion ? "pending" : undefined,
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
    [isLoading, getContractHtml],
  );

  const acceptSuggestion = useCallback(
    (messageId: string) => {
      const msg = messagesRef.current.find((m) => m.id === messageId);
      if (!msg?.suggestion || !editorRef.current) return;

      const editor = editorRef.current;
      const cleanHtml = sanitizeHtml(msg.suggestion);

      if (msg.selectedRange) {
        // Selection-based edit: replace the selected range
        editor
          .chain()
          .focus()
          .deleteRange(msg.selectedRange)
          .insertContentAt(msg.selectedRange.from, cleanHtml)
          .run();
      } else {
        // General edit: replace entire editor content
        editor
          .chain()
          .focus()
          .setContent(cleanHtml)
          .run();
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, status: "accepted" as const } : m,
        ),
      );
    },
    [editorRef],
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
