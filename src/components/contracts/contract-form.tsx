"use client";

import { trackEvent } from "@/components/analytics/track";
import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";
import {
  NumberedFieldLabel,
  TerminalCard,
  TerminalFieldWrap,
  TerminalTextareaWrap,
  WindowChrome,
  terminalInputClass,
  terminalSelectTriggerClass,
  terminalTextareaClass,
} from "@/components/shared/terminal";
import { DatePicker } from "@/components/ui/date-picker";
import { DocumentEditor } from "@/components/ui/document-editor";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { mdToHtml } from "@/lib/contracts/md-to-html";
import { getTemplate } from "@/lib/contracts/templates";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "framer-motion";
import type { Client, ContractClause, ProposalMilestone, SubscriptionTier } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import type { Editor } from "@tiptap/react";
import { AiContractProvider, useAiContract } from "./ai-contract-provider";
import { AiChatPanel } from "./ai-chat-panel";
import { ClauseLibrary } from "./clause-library";
import { ContractMilestoneList } from "./contract-milestone-list";
import { SparkleButton } from "./sparkle-button";
import { SparklePopover } from "./sparkle-popover";
import { TemplateSelector } from "./template-selector";

// ─── Types ────────────────────────────────────────────────────────────────────

type ServiceType =
  | "development"
  | "design"
  | "copywriting"
  | "consulting"
  | "marketing"
  | "";

type IpTransferTerms = "on_delivery" | "on_payment" | "retained";

interface ContractFormProps {
  clients: Client[];
  tier?: SubscriptionTier;
  proposalId?: string | null;
  initialMilestones?: ProposalMilestone[];
  providerName?: string;
  initialClientId?: string;
  initialTitle?: string;
  onCreated?: (contractId: string) => void;
  /** When true, render body without outer TerminalCard chrome (for use inside dialogs). */
  bare?: boolean;
}

const SERVICE_TYPE_LABELS: Record<string, string> = {
  development: "Software Development",
  design: "Design",
  copywriting: "Copywriting",
  consulting: "Consulting",
  marketing: "Marketing",
  photography: "Photography",
  video: "Video Production",
  translation: "Translation",
  legal: "Legal Services",
  accounting: "Accounting",
  other: "Other",
};

const IP_TRANSFER_LABELS: Record<IpTransferTerms, string> = {
  on_delivery: "On delivery",
  on_payment: "On full payment",
  retained: "Retained by freelancer",
};

const TAB_VALUES = ["scope", "milestones", "terms", "clauses", "review"] as const;
type TabValue = (typeof TAB_VALUES)[number];

const TAB_NUMBERS: Record<TabValue, string> = {
  scope: "01",
  milestones: "02",
  terms: "03",
  clauses: "04",
  review: "05",
};

// Shared mono button styles
const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

// ─── AI helper components ────────────────────────────────────────────────────

function AiEditorContainer({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAiContract();
  return (
    <div
      className={cn(
        "relative h-[calc(100dvh-22rem)] min-h-[320px] overflow-hidden rounded-md border border-border/60",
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
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-md bg-background/60 backdrop-blur-[2px]">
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

export function ContractForm({
  clients,
  tier = "free",
  proposalId = null,
  initialMilestones = [],
  providerName: initialProviderName = "",
  initialClientId = "",
  initialTitle = "",
  onCreated,
  bare = false,
}: ContractFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const editorRef = useRef<Editor | null>(null);
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  // Meta
  const [clientId, setClientId] = useState<string>(initialClientId);
  const [title, setTitle] = useState(initialTitle);

  // Scope tab
  const [serviceType, setServiceType] = useState<ServiceType>("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [contentMd, setContentMd] = useState("");

  // Scope tab - template variable fields
  const [providerName, setProviderName] = useState(initialProviderName);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rate, setRate] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("");
  const [hoursIncluded, setHoursIncluded] = useState("");
  const [overageRate, setOverageRate] = useState("");
  const [ndaDiscloser, setNdaDiscloser] = useState("");
  const [ndaRecipient, setNdaRecipient] = useState("");
  const [ndaPurpose, setNdaPurpose] = useState("");
  const [ndaDuration, setNdaDuration] = useState("");
  const [subcontractorName, setSubcontractorName] = useState("");
  const [subCompensation, setSubCompensation] = useState("");

  // Milestones tab
  const [milestones, setMilestones] = useState<ProposalMilestone[]>(initialMilestones);

  // Terms tab
  const [revisionLimit, setRevisionLimit] = useState<number | "">(2);
  const [killFeePercentage, setKillFeePercentage] = useState<number | "">(25);
  const [ipTransferTerms, setIpTransferTerms] = useState<IpTransferTerms>("on_payment");
  const [ndaEnabled, setNdaEnabled] = useState(false);
  const [latePaymentLimitDays, setLatePaymentLimitDays] = useState<number>(14);
  const [demandLetterOffsetDays, setDemandLetterOffsetDays] = useState<number>(3);

  // Clauses tab
  const [clauses, setClauses] = useState<ContractClause[]>([]);

  // Review tab
  const [contentHtml, setContentHtml] = useState<string | null>(null);

  // UI
  const [activeTab, setActiveTab] = useState<TabValue>("scope");
  const canUseClauseLibrary = tier === "pro";

  const getContractHtml = useCallback(() => {
    if (editorRef.current) return editorRef.current.getHTML();
    return contentHtml ?? mdToHtml(buildFinalContract());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- buildFinalContract is unstable; editorRef.current is the primary path
  }, [contentHtml]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  function handleTemplateChange(id: string) {
    setTemplateId(id);
    setContentMd("");
    setContentHtml(null);
    const t = getTemplate(id);
    if (t && !title) setTitle(t.name);

    if (id === "nda") {
      setNdaDiscloser(providerName);
      const selectedClient = clients.find((c) => c.id === clientId);
      setNdaRecipient(selectedClient?.name ?? "");
    }
  }

  function handleClientChange(id: string | null) {
    setClientId(id ?? "");
  }

  function validateStep(tab: TabValue): string | null {
    if (!clientId) return "Please select a client.";
    if (!title.trim()) return "Please enter a contract title.";

    if (tab === "scope") {
      if (!templateId) return "Please select a template.";
      if (templateId !== "nda" && !providerName.trim())
        return "Please enter your name or business name.";

      if (templateId === "freelance-service" || templateId === "project-based") {
        if (!startDate) return "Please enter a start date.";
        if (!endDate) return "Please enter an end date.";
        if (!rate.trim()) return "Please enter the rate.";
        if (!paymentTerms.trim()) return "Please enter payment terms.";
        if (templateId === "project-based" && !deliverables.trim())
          return "Please enter the deliverables.";
      }
      if (templateId === "retainer") {
        if (!startDate) return "Please enter a start date.";
        if (!endDate) return "Please enter an end date.";
        if (!monthlyFee.trim()) return "Please enter the monthly fee.";
        if (!hoursIncluded.trim()) return "Please enter the hours included.";
        if (!overageRate.trim()) return "Please enter the overage rate.";
        if (!paymentTerms.trim()) return "Please enter payment terms.";
      }
      if (templateId === "nda") {
        if (!ndaDiscloser.trim()) return "Please enter the discloser name.";
        if (!ndaRecipient.trim()) return "Please enter the recipient name.";
        if (!ndaPurpose.trim()) return "Please enter the purpose.";
        if (!ndaDuration.trim()) return "Please enter the duration.";
      }
      if (templateId === "subcontractor") {
        if (!startDate) return "Please enter a start date.";
        if (!endDate) return "Please enter an end date.";
        if (!subcontractorName.trim()) return "Please enter the subcontractor name.";
        if (!subCompensation.trim()) return "Please enter the compensation.";
      }
    }

    if (tab === "milestones") {
      if (templateId === "project-based" && milestones.length === 0)
        return "Please add at least one milestone for a project-based contract.";
    }

    if (tab === "terms") {
      if (revisionLimit === "") return "Please set the revision limit.";
      if (killFeePercentage === "") return "Please set the kill fee percentage.";
    }

    return null;
  }

  function handleContinue(currentTab: TabValue, nextTab: TabValue) {
    const validationError = validateStep(currentTab);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setActiveTab(nextTab);
  }

  function buildFinalContract(): string {
    const t = templateId ? getTemplate(templateId) : null;

    if (!t) {
      let final = contentMd;
      if (clauses.length > 0) {
        final += "\n\n## Protection Clauses";
        for (const clause of clauses) {
          final += `\n\n### ${clause.label}\n\n${clause.text}`;
        }
      }
      return final;
    }

    let final = t.content;
    const selectedClient = clients.find((c) => c.id === clientId);

    const values: Record<string, string> = {
      scope: contentMd || "{{scope}}",
      client_name: selectedClient?.name ?? "{{client_name}}",
      revision_rounds: revisionLimit === "" ? "2" : String(revisionLimit),
      kill_fee_percentage: killFeePercentage === "" ? "25" : String(killFeePercentage),
      late_payment_days: "14",
      late_payment_rate: "1.5",
      provider_name: providerName,
      start_date: startDate,
      end_date: endDate,
      rate,
      payment_terms: paymentTerms,
      deliverables,
      monthly_fee: monthlyFee,
      hours_included: hoursIncluded,
      overage_rate: overageRate,
      discloser: ndaDiscloser,
      recipient: ndaRecipient,
      purpose: ndaPurpose,
      duration: ndaDuration,
      prime_contractor: providerName,
      subcontractor: subcontractorName,
      tasks: contentMd || "{{tasks}}",
      compensation: subCompensation,
    };

    if (milestones.length > 0) {
      values.milestones = milestones
        .map(
          (m, i) =>
            `${i + 1}. **${m.title}** - ${m.deliverable}${m.amount ? ` (${m.amount})` : ""}`
        )
        .join("\n");
    }

    for (const variable of t.variables) {
      if (variable in values) {
        final = final.replaceAll(`{{${variable}}}`, values[variable]);
      }
    }

    if (ndaEnabled && !final.includes("Confidentiality")) {
      final = insertBeforeSignatures(
        final,
        `\n\n## Confidentiality\n\nBoth parties agree to keep confidential any proprietary or sensitive information exchanged during the term of this Agreement. This obligation survives termination for a period of two (2) years.`
      );
    }

    if (clauses.length > 0) {
      let clausesMd = "\n\n## Protection Clauses";
      for (const clause of clauses) {
        clausesMd += `\n\n### ${clause.label}\n\n${clause.text}`;
      }
      final = insertBeforeSignatures(final, clausesMd);
    }

    return final;
  }

  function insertBeforeSignatures(doc: string, content: string): string {
    const sigIndex = doc.lastIndexOf("\n---\n");
    if (sigIndex !== -1) {
      return doc.slice(0, sigIndex) + content + doc.slice(sigIndex);
    }
    return doc + content;
  }

  function handleSubmit() {
    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("You must be logged in to create a contract.");
        return;
      }

      if (!title.trim()) {
        toast.error("Please enter a contract title.");
        return;
      }

      const finalMd = buildFinalContract();
      const { data: contract, error: contractError } = await supabase
        .from("contracts")
        .insert({
          user_id: user.id,
          client_id: clientId || null,
          title: title.trim(),
          template_used: templateId ?? null,
          content_md: finalMd,
          content_html: contentHtml,
        })
        .select("id")
        .single();

      if (contractError || !contract) {
        toast.error(contractError?.message ?? "Failed to create contract.");
        return;
      }

      await supabase.from("contract_details").upsert(
        {
          contract_id: contract.id,
          user_id: user.id,
          proposal_id: proposalId ?? null,
          milestones,
          clauses,
          revision_limit: revisionLimit === "" ? null : revisionLimit,
          kill_fee_percentage: killFeePercentage === "" ? null : killFeePercentage,
          ip_transfer_terms: ipTransferTerms,
          late_payment_limit_days: latePaymentLimitDays,
          demand_letter_offset_days: demandLetterOffsetDays,
          plain_language_summary: null,
          versions: [],
        },
        { onConflict: "contract_id" }
      );

      if (proposalId) {
        const linkRes = await fetch(
          `/api/proposals/${proposalId}/link-contract`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contract_id: contract.id }),
          }
        );
        if (!linkRes.ok) {
          const body = await linkRes.json().catch(() => ({}));
          toast.error(body.error ?? "Contract created, but failed to link to proposal.");
        } else {
          queryClient.invalidateQueries({ queryKey: queryKeys.proposals.all });
          queryClient.invalidateQueries({
            queryKey: queryKeys.proposals.detail(proposalId),
          });
        }
      }

      fetch("/api/contracts/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId: contract.id }),
      }).catch(() => {});

      trackEvent("create_contract", "conversion");
      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });

      if (onCreated) {
        onCreated(contract.id);
      } else {
        router.push(`/contracts/${contract.id}`);
      }
    });
  }

  // ─── Render helpers ────────────────────────────────────────────────────────

  const sectionBodyClass = "flex flex-col gap-5 p-5";

  function NavRow({
    onBack,
    onContinue,
    continueLabel = "continue",
    showBack = true,
  }: {
    onBack?: () => void;
    onContinue: () => void;
    continueLabel?: string;
    showBack?: boolean;
  }) {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-dashed border-border/50 pt-4">
        {showBack ? (
          <button type="button" onClick={onBack} className={ghostBtnClass}>
            ← $ back
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={onContinue} className={primaryBtnClass}>
          $ {continueLabel}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      </div>
    );
  }

  // ─── Main render ───────────────────────────────────────────────────────────

  const body = (
    <div className="flex flex-col gap-5">
      <DisclaimerBanner title="Not Legal Advice" dismissKey="payshield:contracts-disclaimer-dismissed">
        PayShield provides contract templates as a convenience tool only. These
        templates are NOT legal advice and may not be suitable for your specific
        situation, jurisdiction, or legal requirements. PayShield is not a law
        firm and does not provide legal services. You are solely responsible for
        reviewing, modifying, and validating any contract before use. We strongly
        recommend having all contracts reviewed by a licensed attorney.
      </DisclaimerBanner>

      {/* Client & Title header card */}
      <TerminalCard>
        <WindowChrome title="~/payshield/contracts/new.meta" tag="draft" tagTone="muted" />
        <div className={sectionBodyClass}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <NumberedFieldLabel index="00" name="client · required" htmlFor="cf-client" />
              <TerminalFieldWrap>
                <Select value={clientId} onValueChange={handleClientChange}>
                  <SelectTrigger id="cf-client" className={cn(terminalSelectTriggerClass, "w-full")}>
                    <SelectValue placeholder="select a client">
                      {clientId ? clients.find((c) => c.id === clientId)?.name : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TerminalFieldWrap>
            </div>
            <div className="flex flex-col gap-1.5">
              <NumberedFieldLabel index="00" name="title · required" htmlFor="cf-title" />
              <TerminalFieldWrap>
                <Input
                  id="cf-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. website_redesign_agreement"
                  className={terminalInputClass}
                />
              </TerminalFieldWrap>
            </div>
          </div>
        </div>
      </TerminalCard>

      {/* Tabbed wizard */}
      <AiContractProvider editorRef={editorRef} getContractHtml={getContractHtml}>
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)}>
        <TabsList className="flex w-full gap-1 rounded-md border border-border/60 bg-background/40 p-1">
          {TAB_VALUES.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex-1 rounded-sm font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70 data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
            >
              <span className="text-primary/60">{TAB_NUMBERS[tab]}</span>
              <span className="mx-1 opacity-30">/</span>
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Tab 1: Scope ─────────────────────────────────────── */}
        <TabsContent value="scope" className="mt-4">
          <TerminalCard>
            <WindowChrome title="~/contracts/new/01.scope" tag="scope" tagTone="primary" />
            <div className={sectionBodyClass}>
              <div className="flex flex-col gap-1.5">
                <NumberedFieldLabel index="01" name="service_type" htmlFor="cf-service" />
                <TerminalFieldWrap className="sm:max-w-xs">
                  <Select value={serviceType} onValueChange={(v) => setServiceType(v as ServiceType)}>
                    <SelectTrigger id="cf-service" className={cn(terminalSelectTriggerClass, "w-full")}>
                      <SelectValue placeholder="select service type">
                        {serviceType ? SERVICE_TYPE_LABELS[serviceType] : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SERVICE_TYPE_LABELS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TerminalFieldWrap>
              </div>

              <div className="flex flex-col gap-2">
                <NumberedFieldLabel index="02" name="template · required" />
                <TemplateSelector selected={templateId} onChange={handleTemplateChange} />
              </div>

              {templateId && templateId !== "nda" && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel
                      index="03"
                      name={
                        templateId === "subcontractor"
                          ? "prime_contractor · required"
                          : "provider_name · required"
                      }
                      htmlFor="cf-provider"
                    />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-provider"
                        value={providerName}
                        onChange={(e) => setProviderName(e.target.value)}
                        placeholder="your name or business name"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <NumberedFieldLabel index="04" name="start_date" htmlFor="cf-start" />
                      <DatePicker
                        id="cf-start"
                        value={startDate}
                        onChange={setStartDate}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <NumberedFieldLabel index="05" name="end_date" htmlFor="cf-end" />
                      <DatePicker
                        id="cf-end"
                        value={endDate}
                        onChange={setEndDate}
                      />
                    </div>
                  </div>
                </div>
              )}

              {(templateId === "freelance-service" || templateId === "project-based") && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel
                      index="06"
                      name={templateId === "project-based" ? "project_fee" : "rate"}
                      htmlFor="cf-rate"
                    />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-rate"
                        value={rate}
                        onChange={(e) => setRate(e.target.value)}
                        placeholder={templateId === "project-based" ? "e.g. $5,000" : "e.g. $150/hr"}
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="07" name="payment_terms" htmlFor="cf-payment" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-payment"
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        placeholder="e.g. net_30, 50% upfront"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                </div>
              )}

              {templateId === "project-based" && (
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="08" name="deliverables" htmlFor="cf-deliverables" />
                  <TerminalTextareaWrap>
                    <Textarea
                      id="cf-deliverables"
                      value={deliverables}
                      onChange={(e) => setDeliverables(e.target.value)}
                      placeholder="list the deliverables..."
                      rows={4}
                      className={terminalTextareaClass}
                    />
                  </TerminalTextareaWrap>
                </div>
              )}

              {templateId === "retainer" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="06" name="monthly_fee" htmlFor="cf-monthly" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-monthly"
                        value={monthlyFee}
                        onChange={(e) => setMonthlyFee(e.target.value)}
                        placeholder="e.g. $3,000/month"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="07" name="hours_included" htmlFor="cf-hours" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-hours"
                        value={hoursIncluded}
                        onChange={(e) => setHoursIncluded(e.target.value)}
                        placeholder="e.g. 20"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="08" name="overage_rate" htmlFor="cf-overage" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-overage"
                        value={overageRate}
                        onChange={(e) => setOverageRate(e.target.value)}
                        placeholder="e.g. $175/hr"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="09" name="payment_terms" htmlFor="cf-pay-ret" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-pay-ret"
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        placeholder="e.g. due on 1st of each month"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                </div>
              )}

              {templateId === "nda" && (
                <div className="flex flex-col gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <NumberedFieldLabel index="03" name="discloser · required" htmlFor="cf-nda-d" />
                      <TerminalFieldWrap>
                        <Input
                          id="cf-nda-d"
                          value={ndaDiscloser}
                          onChange={(e) => setNdaDiscloser(e.target.value)}
                          placeholder="disclosing party"
                          className={terminalInputClass}
                        />
                      </TerminalFieldWrap>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <NumberedFieldLabel index="04" name="recipient · required" htmlFor="cf-nda-r" />
                      <TerminalFieldWrap>
                        <Input
                          id="cf-nda-r"
                          value={ndaRecipient}
                          onChange={(e) => setNdaRecipient(e.target.value)}
                          placeholder="receiving party"
                          className={terminalInputClass}
                        />
                      </TerminalFieldWrap>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="05" name="purpose · required" htmlFor="cf-nda-p" />
                    <TerminalTextareaWrap>
                      <Textarea
                        id="cf-nda-p"
                        value={ndaPurpose}
                        onChange={(e) => setNdaPurpose(e.target.value)}
                        placeholder="describe the business purpose..."
                        rows={3}
                        className={terminalTextareaClass}
                      />
                    </TerminalTextareaWrap>
                  </div>
                  <div className="flex max-w-xs flex-col gap-1.5">
                    <NumberedFieldLabel index="06" name="duration · required" htmlFor="cf-nda-dur" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-nda-dur"
                        value={ndaDuration}
                        onChange={(e) => setNdaDuration(e.target.value)}
                        placeholder="e.g. 2 years"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                </div>
              )}

              {templateId === "subcontractor" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="06" name="subcontractor · required" htmlFor="cf-sub-name" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-sub-name"
                        value={subcontractorName}
                        onChange={(e) => setSubcontractorName(e.target.value)}
                        placeholder="subcontractor name"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <NumberedFieldLabel index="07" name="compensation · required" htmlFor="cf-sub-comp" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-sub-comp"
                        value={subCompensation}
                        onChange={(e) => setSubCompensation(e.target.value)}
                        placeholder="e.g. $50/hr, $2,000 flat"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <NumberedFieldLabel index="08" name="payment_terms" htmlFor="cf-sub-pay" />
                    <TerminalFieldWrap>
                      <Input
                        id="cf-sub-pay"
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        placeholder="e.g. net_15 upon milestone completion"
                        className={terminalInputClass}
                      />
                    </TerminalFieldWrap>
                  </div>
                </div>
              )}

              {templateId && templateId !== "nda" && (
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel
                    index="10"
                    name={templateId === "subcontractor" ? "tasks" : "scope_of_work"}
                    htmlFor="cf-content"
                  />
                  <TerminalTextareaWrap>
                    <Textarea
                      id="cf-content"
                      value={contentMd}
                      onChange={(e) => setContentMd(e.target.value)}
                      placeholder={
                        templateId === "subcontractor"
                          ? "describe the tasks to be performed..."
                          : "describe the overall project scope..."
                      }
                      rows={8}
                      className={terminalTextareaClass}
                    />
                  </TerminalTextareaWrap>
                </div>
              )}

              {!templateId && (
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="10" name="deliverables_and_scope" htmlFor="cf-content" />
                  <TerminalTextareaWrap>
                    <Textarea
                      id="cf-content"
                      value={contentMd}
                      onChange={(e) => setContentMd(e.target.value)}
                      placeholder="describe what you will deliver..."
                      rows={8}
                      className={terminalTextareaClass}
                    />
                  </TerminalTextareaWrap>
                </div>
              )}

              <NavRow
                showBack={false}
                onContinue={() => handleContinue("scope", "milestones")}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 2: Milestones ───────────────────────────── */}
        <TabsContent value="milestones" className="mt-4">
          <TerminalCard>
            <WindowChrome
              title="~/contracts/new/02.milestones"
              tag={`${milestones.length}`}
              tagTone={milestones.length > 0 ? "primary" : "muted"}
            />
            <div className={sectionBodyClass}>
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                //{" "}
                {proposalId
                  ? "milestones imported from proposal"
                  : "break your project into payment milestones"}
              </p>
              <ContractMilestoneList
                milestones={milestones}
                onChange={setMilestones}
                readOnly={!!proposalId}
                proposalId={proposalId}
              />
              <NavRow
                onBack={() => setActiveTab("scope")}
                onContinue={() => handleContinue("milestones", "terms")}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 3: Terms ────────────────────────────────── */}
        <TabsContent value="terms" className="mt-4">
          <TerminalCard>
            <WindowChrome title="~/contracts/new/03.terms" tag="terms" tagTone="primary" />
            <div className={sectionBodyClass}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="01" name="revision_rounds" htmlFor="cf-rev" />
                  <TerminalFieldWrap>
                    <Input
                      id="cf-rev"
                      type="number"
                      min={0}
                      value={revisionLimit}
                      onChange={(e) =>
                        setRevisionLimit(
                          e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        )
                      }
                      placeholder="e.g. 2"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="02" name="kill_fee_percent" htmlFor="cf-kill" />
                  <TerminalFieldWrap>
                    <Input
                      id="cf-kill"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={killFeePercentage}
                      onChange={(e) =>
                        setKillFeePercentage(
                          e.target.value === "" ? "" : parseFloat(e.target.value)
                        )
                      }
                      placeholder="e.g. 25"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="03" name="ip_transfer" htmlFor="cf-ip" />
                  <TerminalFieldWrap>
                    <Select
                      value={ipTransferTerms}
                      onValueChange={(v) => setIpTransferTerms(v as IpTransferTerms)}
                    >
                      <SelectTrigger id="cf-ip" className={cn(terminalSelectTriggerClass, "w-full")}>
                        <SelectValue placeholder="select ip transfer">
                          {ipTransferTerms ? IP_TRANSFER_LABELS[ipTransferTerms] : undefined}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.entries(IP_TRANSFER_LABELS) as [IpTransferTerms, string][]).map(
                          ([val, label]) => (
                            <SelectItem key={val} value={val}>
                              {label}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                  </TerminalFieldWrap>
                </div>
                <div className="flex items-end gap-3 pb-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ndaEnabled}
                    onClick={() => setNdaEnabled((v) => !v)}
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-sm border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      ndaEnabled ? "border-primary/60 bg-primary/20" : "border-border/60 bg-background/40"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none absolute top-[2px] inline-block size-3.5 rounded-[2px] transition-transform",
                        ndaEnabled
                          ? "translate-x-[18px] bg-primary"
                          : "translate-x-[2px] bg-muted-foreground/50"
                      )}
                    />
                  </button>
                  <label
                    onClick={() => setNdaEnabled((v) => !v)}
                    className="cursor-pointer select-none font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80"
                  >
                    include_nda_clause
                  </label>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="05" name="late_payment_limit · days" htmlFor="cf-late-limit" />
                  <TerminalFieldWrap>
                    <Input
                      id="cf-late-limit"
                      type="number"
                      min={1}
                      max={90}
                      value={latePaymentLimitDays}
                      onChange={(e) => setLatePaymentLimitDays(parseInt(e.target.value, 10) || 14)}
                      placeholder="14"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
                <div className="flex flex-col gap-1.5">
                  <NumberedFieldLabel index="06" name="demand_letter_offset · days" htmlFor="cf-demand-offset" />
                  <TerminalFieldWrap>
                    <Input
                      id="cf-demand-offset"
                      type="number"
                      min={1}
                      max={30}
                      value={demandLetterOffsetDays}
                      onChange={(e) => setDemandLetterOffsetDays(parseInt(e.target.value, 10) || 3)}
                      placeholder="3"
                      className={terminalInputClass}
                    />
                  </TerminalFieldWrap>
                </div>
              </div>
              <NavRow
                onBack={() => setActiveTab("milestones")}
                onContinue={() => handleContinue("terms", "clauses")}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 4: Clauses ──────────────────────────────── */}
        <TabsContent value="clauses" className="mt-4">
          <TerminalCard>
            <WindowChrome
              title="~/contracts/new/04.clauses"
              tag={`${clauses.length}`}
              tagTone={clauses.length > 0 ? "primary" : "muted"}
            />
            <div className={sectionBodyClass}>
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // toggle clauses to include in your contract
                {!canUseClauseLibrary && (
                  <span className="ml-1 text-amber-400">· pro_plan_required</span>
                )}
              </p>
              <ClauseLibrary
                selected={clauses}
                onChange={setClauses}
                disabled={!canUseClauseLibrary}
              />
              <NavRow
                onBack={() => setActiveTab("terms")}
                onContinue={() => {
                  setContentHtml(mdToHtml(buildFinalContract()));
                  setActiveTab("review");
                }}
              />
            </div>
          </TerminalCard>
        </TabsContent>

        {/* ── Tab 5: Review ───────────────────────────────── */}
        <TabsContent value="review" className="mt-4">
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
                <AiEditorContainer>
                  <DocumentEditor
                    initialHtml={contentHtml ?? mdToHtml(buildFinalContract())}
                    onSave={async (html) => {
                      setContentHtml(html);
                    }}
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
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </button>
                </div>
              </div>
            </TerminalCard>
        </TabsContent>
      </Tabs>
      </AiContractProvider>
    </div>
  );

  if (bare) return body;
  return body;
}
