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
        // General edit: replace entire editor content
        editor
          .chain()
          .focus()
          .setContent(msg.suggestion)
          .run();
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
