"use client";

import { ContractPlainLanguageSummary } from "@/components/contracts/contract-plain-language-summary";
import { ContractSendButton } from "@/components/contracts/contract-send-button";
import { ContractStatusActions } from "@/components/contracts/contract-status-actions";
import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { SigningOptions } from "@/components/contracts/signing-options";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { DocumentEditor } from "@/components/ui/document-editor";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { mdToHtml } from "@/lib/contracts/md-to-html";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { fetchContractDetail, fetchCurrentProfile } from "@/lib/supabase/queries";
import { cn, formatDate } from "@/lib/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Editor } from "@tiptap/react";
import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AiChatPanel } from "./ai-chat-panel";
import { AiContractProvider, useAiContract } from "./ai-contract-provider";
import { SparkleButton } from "./sparkle-button";
import { SparklePopover } from "./sparkle-popover";

interface ContractDetailClientProps {
  id: string;
  userId: string;
}

function StatRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  tone?: "default" | "primary" | "muted";
}) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/30 py-2 last:border-b-0">
      <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
        <span className="text-primary/60">$</span> {label} <span className="opacity-30">→</span>
      </span>
      <span
        className={`font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest ${
          tone === "primary"
            ? "text-primary"
            : tone === "muted"
            ? "text-muted-foreground/70"
            : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

// ─── AI helper components ────────────────────────────────────────────────────

function AiEditorContainer({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAiContract();
  return (
    <div
      className={cn(
        "relative h-full overflow-hidden",
        isLoading && "[&_.tiptap]:pointer-events-none"
      )}
      data-ai-editor
    >
      {children}
    </div>
  );
}

function AiLoadingOverlay() {
  const { isLoading } = useAiContract();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setElapsed(0);
      return;
    }
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isLoading]);

  if (!isLoading) return null;

  const remaining = Math.max(0, 30 - elapsed);

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/60 backdrop-blur-[2px]">
      <div className="size-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-primary">
        generating suggestion...
      </p>
      <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
        timeout in {remaining}s
      </p>
    </div>
  );
}

function AiSparkleManager({ editor }: { editor: Editor | null }) {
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
      <SparkleButton editor={editor} onClickSparkle={handleSparkleClick} />
      <AnimatePresence>
        {sparkleData && (
          <SparklePopover
            key="sparkle-popover"
            selectedText={sparkleData.text}
            position={sparkleData.position}
            onSubmit={(prompt) => {
              sendMessage(prompt, sparkleData.text, sparkleData.range);
              setSparkleData(null);
            }}
            onDismiss={() => setSparkleData(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ContractDetailClient({ id, userId }: ContractDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const editorRef = useRef<Editor | null>(null);
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  const { data: contract } = useQuery({
    queryKey: queryKeys.contracts.detail(id),
    queryFn: () => fetchContractDetail(supabase, id),
  });

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const { data: contractDetails } = useQuery({
    queryKey: [...queryKeys.contracts.detail(id), "details"],
    queryFn: async () => {
      const { data } = await supabase
        .from("contract_details")
        .select("plain_language_summary")
        .eq("contract_id", id)
        .single();
      return data;
    },
  });

  useRealtimeInvalidation(["contracts", "contract_workflow"]);

  const getContractHtml = useCallback(() => {
    if (editorRef.current) return editorRef.current.getHTML();
    if (!contract) return "";
    return contract.content_html ?? mdToHtml(contract.content_md);
  }, [contract]);

  function handleEditorSave(html: string): Promise<void> {
    return fetch(`/api/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content_html: html }),
    }).then((res) => {
      if (!res.ok) throw new Error("Save failed");
      queryClient.setQueryData(
        queryKeys.contracts.detail(id),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (old: any) => (old ? { ...old, content_html: html } : old)
      );
    });
  }

  if (!contract) return null;

  const initialHtml = contract.content_html ?? mdToHtml(contract.content_md);
  const signingProvider = profile?.signing_provider ?? null;
  const slug = contract.title.toLowerCase().replace(/\s+/g, "_");

  return (
    <AiContractProvider editorRef={editorRef} getContractHtml={getContractHtml}>
      <DocumentViewerLayout
        left={
          <AiEditorContainer>
            <DocumentEditor
              initialHtml={initialHtml}
              onSave={handleEditorSave}
              onEditorReady={(editor) => {
                editorRef.current = editor;
                setEditorInstance(editor);
              }}
              canvasBg="bg-surface-low"
              className="h-full"
            />
            <AiSparkleManager editor={editorInstance} />
            <AiChatPanel />
            <AiLoadingOverlay />
          </AiEditorContainer>
        }
        right={
          <div className="flex flex-col gap-5 p-6">
            {/* Breadcrumb strip */}
            <div className="space-y-2 border-b border-dashed border-border/50 pb-3">
              <div className="flex items-center justify-between gap-4">
                <Link
                  href="/contracts"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
                >
                  ← $ back
                </Link>
                <div className="flex items-center gap-3">
                  <ContractStatusBadge status={contract.status} />
                  <ContractStatusActions
                    contractId={contract.id}
                    currentStatus={contract.status}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-0.5">
                <p className="font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/80">
                  ~/payshield/contracts/<span className="text-primary">{slug}</span>
                </p>
                <p className="flex items-center gap-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
                  // created {formatDate(contract.created_at)}
                  {contract.template_used && (
                    <>
                      <span className="opacity-40">·</span>
                      template · {contract.template_used.replace(/-/g, "_")}
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Title + top action */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-[clamp(1.25rem,2.4vw,1.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
                {contract.title}
                <span className="text-muted-foreground">.</span>
              </h1>
              {contract.status === "draft" && contract.client && (
                <ContractSendButton contractId={contract.id} />
              )}
            </div>

            {/* Bento grid */}
            <div className="grid gap-5 lg:grid-cols-6">
              {/* Client - small */}
              <TerminalCard className="lg:col-span-2">
                <WindowChrome title={`~/contracts/${slug}/client`} tag="client" tagTone="primary" />
                <div className="p-5">
                  {contract.client ? (
                    <div className="flex flex-col gap-1.5">
                      <Link
                        href={`/clients/${contract.client.id}`}
                        className="font-[family-name:var(--font-tech-mono)] text-[12px] font-semibold uppercase tracking-wider text-primary/90 hover:text-primary"
                      >
                        {contract.client.name}
                      </Link>
                      <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                        // {contract.client.email}
                      </p>
                    </div>
                  ) : (
                    <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                      // no client linked
                    </p>
                  )}
                </div>
              </TerminalCard>

              {/* Timeline - wide */}
              <TerminalCard className="lg:col-span-4">
                <WindowChrome
                  title={`~/contracts/${slug}/timeline`}
                  tag="timeline"
                  tagTone="tertiary"
                />
                <div className="p-5">
                  {contract.sent_at ||
                  contract.client_signed_at ||
                  contract.user_signed_at ||
                  contract.status === "signing_pending" ? (
                    <div className="rounded-md border border-border/60 bg-background/30 px-4 py-2">
                      {contract.status === "signing_pending" && (
                        <StatRow label="signing" value="awaiting" tone="primary" />
                      )}
                      {contract.sent_at && (
                        <StatRow label="sent" value={formatDate(contract.sent_at)} />
                      )}
                      {contract.client_signed_at && (
                        <StatRow
                          label="client_signed"
                          value={formatDate(contract.client_signed_at)}
                        />
                      )}
                      {contract.user_signed_at && (
                        <StatRow
                          label="you_signed"
                          value={formatDate(contract.user_signed_at)}
                        />
                      )}
                    </div>
                  ) : (
                    <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                      // no activity yet
                    </p>
                  )}
                </div>
              </TerminalCard>

              {/* AI Summary - wide */}
              <div className={contract.notes ? "lg:col-span-4" : "lg:col-span-6"}>
                <ContractPlainLanguageSummary
                  contractId={contract.id}
                  initialSummary={contractDetails?.plain_language_summary ?? null}
                />
              </div>

              {/* Notes - small, only when present */}
              {contract.notes && (
                <TerminalCard className="lg:col-span-2">
                  <WindowChrome
                    title={`~/contracts/${slug}/notes`}
                    tag="notes"
                    tagTone="muted"
                  />
                  <div className="p-5">
                    <p className="whitespace-pre-wrap font-[family-name:var(--font-tech-mono)] text-[11px] text-foreground/80">
                      {contract.notes}
                    </p>
                  </div>
                </TerminalCard>
              )}
            </div>

            {/* Signing Options */}
            <SigningOptions
              signingProvider={signingProvider}
              contractId={contract.id}
              contractStatus={contract.status}
              hasPdf={!!contract.pdf_url}
              clientName={contract.client?.name}
              envelopeId={contract.signing_envelope_id}
            />
          </div>
        }
      />
    </AiContractProvider>
  );
}
