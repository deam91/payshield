"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/components/analytics/track";
import { getTemplate } from "@/lib/contracts/templates";
import { TemplateSelector } from "./template-selector";
import { ClauseLibrary } from "./clause-library";
import { ContractMilestoneList } from "./contract-milestone-list";
import { ContractPlainLanguageSummary } from "./contract-plain-language-summary";
import { DocumentEditor } from "@/components/ui/document-editor";
import { mdToHtml } from "@/lib/contracts/md-to-html";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import type { Client, ContractClause, ProposalMilestone, SubscriptionTier } from "@/types";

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
  /** Pre-populated proposal ID — milestones become read-only */
  proposalId?: string | null;
  /** Pre-populated milestones from the proposal */
  initialMilestones?: ProposalMilestone[];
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

// ─── Component ────────────────────────────────────────────────────────────────

export function ContractForm({
  clients,
  tier = "free",
  proposalId = null,
  initialMilestones = [],
}: ContractFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  // Meta
  const [clientId, setClientId] = useState<string>("");
  const [title, setTitle] = useState("");

  // Scope tab
  const [serviceType, setServiceType] = useState<ServiceType>("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [contentMd, setContentMd] = useState("");

  // Milestones tab
  const [milestones, setMilestones] = useState<ProposalMilestone[]>(initialMilestones);

  // Terms tab
  const [revisionLimit, setRevisionLimit] = useState<number | "">(2);
  const [killFeePercentage, setKillFeePercentage] = useState<number | "">(25);
  const [ipTransferTerms, setIpTransferTerms] = useState<IpTransferTerms>("on_payment");
  const [ndaEnabled, setNdaEnabled] = useState(false);

  // Clauses tab
  const [clauses, setClauses] = useState<ContractClause[]>([]);

  // Review tab
  const [savedContractId, setSavedContractId] = useState<string | null>(null);
  const [contentHtml, setContentHtml] = useState<string | null>(null);

  // UI
  const [activeTab, setActiveTab] = useState<TabValue>("scope");
  const [error, setError] = useState<string | null>(null);

  const canUseClauseLibrary = tier === "pro";
  const canUseAiSummary = tier === "pro";

  // ─── Handlers ──────────────────────────────────────────────────────────────

  function handleTemplateChange(id: string) {
    setTemplateId(id);
    setContentMd("");
    setContentHtml(null);
    const t = getTemplate(id);
    if (t && !title) setTitle(t.name);
  }

  function handleClientChange(id: string | null) {
    setClientId(id ?? "");
  }

  function buildFinalContract(): string {
    const t = templateId ? getTemplate(templateId) : null;

    // No template — use scope text as the entire contract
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

    // ── Start from raw template and fill in known values ──
    let final = t.content;
    const selectedClient = clients.find((c) => c.id === clientId);

    const values: Record<string, string> = {
      scope: contentMd || "{{scope}}",
      client_name: selectedClient?.name ?? "{{client_name}}",
      revision_rounds: revisionLimit === "" ? "2" : String(revisionLimit),
      kill_fee_percentage: killFeePercentage === "" ? "25" : String(killFeePercentage),
      late_payment_days: "14",
      late_payment_rate: "1.5",
    };

    // Format milestones from milestone tab
    if (milestones.length > 0) {
      values.milestones = milestones
        .map(
          (m, i) =>
            `${i + 1}. **${m.title}** — ${m.deliverable}${m.amount ? ` (${m.amount})` : ""}`
        )
        .join("\n");
    }

    // Replace known values; leave unknown {{placeholders}} for the user to fill in the editor
    for (const variable of t.variables) {
      if (variable in values) {
        final = final.replaceAll(`{{${variable}}}`, values[variable]);
      }
    }

    // ── Append NDA clause if enabled and not already in template ──
    if (ndaEnabled && !final.includes("Confidentiality")) {
      final = insertBeforeSignatures(
        final,
        `\n\n## Confidentiality\n\nBoth parties agree to keep confidential any proprietary or sensitive information exchanged during the term of this Agreement. This obligation survives termination for a period of two (2) years.`
      );
    }

    // ── Insert protection clauses before signatures ──
    if (clauses.length > 0) {
      let clausesMd = "\n\n## Protection Clauses";
      for (const clause of clauses) {
        clausesMd += `\n\n### ${clause.label}\n\n${clause.text}`;
      }
      final = insertBeforeSignatures(final, clausesMd);
    }

    return final;
  }

  /** Insert content before the --- signature separator, or append if not found. */
  function insertBeforeSignatures(doc: string, content: string): string {
    const sigIndex = doc.lastIndexOf("\n---\n");
    if (sigIndex !== -1) {
      return doc.slice(0, sigIndex) + content + doc.slice(sigIndex);
    }
    return doc + content;
  }

  function handleSubmit() {
    setError(null);

    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be logged in to create a contract.");
        return;
      }

      if (!title.trim()) {
        setError("Please enter a contract title.");
        return;
      }

      // Insert contract — content_md is the fully assembled contract, not scope-only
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
        setError(contractError?.message ?? "Failed to create contract.");
        return;
      }

      // Upsert contract_details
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
          plain_language_summary: null,
          versions: [],
        },
        { onConflict: "contract_id" }
      );

      setSavedContractId(contract.id);

      // Generate PDF in background
      fetch("/api/contracts/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId: contract.id }),
      }).catch(() => {});

      trackEvent("create_contract", "conversion");
      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });
      router.push(`/contracts/${contract.id}`);
    });
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <DisclaimerBanner title="Not Legal Advice">
        PayShield provides contract templates as a convenience tool only. These
        templates are NOT legal advice and may not be suitable for your specific
        situation, jurisdiction, or legal requirements. PayShield is not a law
        firm and does not provide legal services. You are solely responsible for
        reviewing, modifying, and validating any contract before use. We strongly
        recommend having all contracts reviewed by a licensed attorney.
      </DisclaimerBanner>

      {/* Client & Title header */}
      <Card>
        <CardHeader>
          <CardTitle>Contract Details</CardTitle>
          <CardDescription>
            Choose a client and give your contract a title.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client">Client</Label>
              <Select value={clientId} onValueChange={handleClientChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a client">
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
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Contract Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Website Redesign Agreement"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed wizard */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as TabValue)}
      >
        <TabsList className="w-full flex">
          {TAB_VALUES.map((tab) => (
            <TabsTrigger key={tab} value={tab} className="flex-1 capitalize">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Tab 1: Scope ─────────────────────────────────────────────────── */}
        <TabsContent value="scope" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Scope</CardTitle>
              <CardDescription>
                Select your service type and describe what you are delivering.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Service type</Label>
                <Select
                  value={serviceType}
                  onValueChange={(v) => setServiceType(v as ServiceType)}
                >
                  <SelectTrigger className="w-full sm:w-64">
                    <SelectValue placeholder="Select service type">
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
              </div>

              <div className="space-y-2">
                <Label>Template</Label>
                <TemplateSelector
                  selected={templateId}
                  onChange={handleTemplateChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content-md">Deliverables &amp; scope</Label>
                <Textarea
                  id="content-md"
                  value={contentMd}
                  onChange={(e) => setContentMd(e.target.value)}
                  placeholder="Describe what you will deliver..."
                  rows={8}
                  className="font-mono text-sm"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => setActiveTab("milestones")}
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                >
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 2: Milestones ─────────────────────────────────────────────── */}
        <TabsContent value="milestones" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Milestones</CardTitle>
              <CardDescription>
                {proposalId
                  ? "Milestones imported from proposal."
                  : "Break your project into payment milestones."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ContractMilestoneList
                milestones={milestones}
                onChange={setMilestones}
                readOnly={!!proposalId}
                proposalId={proposalId}
              />
              <div className="flex justify-between pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveTab("scope")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => setActiveTab("terms")}
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                >
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 3: Terms ─────────────────────────────────────────────────── */}
        <TabsContent value="terms" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Terms</CardTitle>
              <CardDescription>
                Set your revision policy, kill fee, and IP terms.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="revision-limit">Revision rounds included</Label>
                  <Input
                    id="revision-limit"
                    type="number"
                    min={0}
                    value={revisionLimit}
                    onChange={(e) =>
                      setRevisionLimit(
                        e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      )
                    }
                    placeholder="e.g. 2"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kill-fee">Kill fee (%)</Label>
                  <Input
                    id="kill-fee"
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
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ip-transfer">IP transfer</Label>
                  <Select
                    value={ipTransferTerms}
                    onValueChange={(v) => setIpTransferTerms(v as IpTransferTerms)}
                  >
                    <SelectTrigger id="ip-transfer" className="w-full">
                      <SelectValue placeholder="Select IP transfer terms">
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
                </div>
                <div className="flex items-center gap-3 pt-5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ndaEnabled}
                    onClick={() => setNdaEnabled((v) => !v)}
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      ndaEnabled ? "bg-primary" : "bg-input"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block size-4 rounded-full bg-background shadow-lg ring-0 transition-transform",
                        ndaEnabled ? "translate-x-4" : "translate-x-0"
                      )}
                    />
                  </button>
                  <Label
                    className="cursor-pointer select-none"
                    onClick={() => setNdaEnabled((v) => !v)}
                  >
                    Include NDA / confidentiality clause
                  </Label>
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveTab("milestones")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => setActiveTab("clauses")}
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                >
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 4: Clauses ───────────────────────────────────────────────── */}
        <TabsContent value="clauses" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Protection Clauses</CardTitle>
              <CardDescription>
                Toggle clauses to include in your contract.{" "}
                {!canUseClauseLibrary && (
                  <span className="text-amber-600 dark:text-amber-400">
                    Pro plan required to activate clauses.
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ClauseLibrary
                selected={clauses}
                onChange={setClauses}
                disabled={!canUseClauseLibrary}
              />
              <div className="flex justify-between pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveTab("terms")}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setContentHtml(mdToHtml(buildFinalContract()));
                    setActiveTab("review");
                  }}
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                >
                  Continue
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 5: Review ────────────────────────────────────────────────── */}
        <TabsContent value="review" className="mt-4">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Review &amp; Finalise</CardTitle>
                <CardDescription>
                  Review and edit the final contract before creating it.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-[600px] rounded-lg overflow-hidden border border-border">
                  <DocumentEditor
                    initialHtml={contentHtml ?? mdToHtml(buildFinalContract())}
                    onSave={async (html) => {
                      setContentHtml(html);
                    }}
                    className="h-full"
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}

                <div className="flex justify-between pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveTab("clauses")}
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isPending || !title.trim()}
                    className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                  >
                    {isPending && (
                      <ArrowPathIcon
                        className="size-4 animate-spin"
                        data-icon="inline-start"
                      />
                    )}
                    Create Contract
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* AI plain language summary — only shown after saving */}
            <ContractPlainLanguageSummary
              contractId={savedContractId}
              initialSummary={null}
              disabled={!canUseAiSummary}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
