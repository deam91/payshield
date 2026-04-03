"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { getTemplate, renderTemplate } from "@/lib/contracts/templates";
import { TemplateSelector } from "./template-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import type { Client } from "@/types";
import { ArrowLeftIcon, ArrowRightIcon, EyeIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

const variableLabels: Record<string, string> = {
  client_name: "Client Name",
  provider_name: "Your Name / Business Name",
  scope: "Scope of Services",
  rate: "Rate / Fee",
  payment_terms: "Payment Terms",
  start_date: "Start Date",
  end_date: "End Date",
  deliverables: "Deliverables",
  milestones: "Milestones",
  monthly_fee: "Monthly Fee",
  hours_included: "Hours Included",
  overage_rate: "Overage Rate",
  discloser: "Disclosing Party",
  recipient: "Receiving Party",
  purpose: "Purpose",
  duration: "Duration",
  prime_contractor: "Prime Contractor",
  subcontractor: "Subcontractor",
  tasks: "Tasks",
  compensation: "Compensation",
};

const textareaVariables = new Set([
  "scope",
  "deliverables",
  "milestones",
  "tasks",
  "compensation",
  "purpose",
  "payment_terms",
]);

interface ContractFormProps {
  clients: Client[];
}

export function ContractForm({ clients }: ContractFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [step, setStep] = useState<1 | 2>(1);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const template = templateId ? getTemplate(templateId) : null;

  function handleTemplateChange(id: string) {
    setTemplateId(id);
    const t = getTemplate(id);
    if (t) {
      const initial: Record<string, string> = {};
      for (const v of t.variables) {
        initial[v] = values[v] ?? "";
      }
      // Auto-fill client_name if a client is selected
      if (clientId) {
        const client = clients.find((c) => c.id === clientId);
        if (client && t.variables.includes("client_name")) {
          initial.client_name = client.name;
        }
      }
      setValues(initial);
      if (!title) {
        setTitle(t.name);
      }
    }
  }

  function handleClientChange(id: string | null) {
    const val = id ?? "";
    setClientId(val);
    const client = clients.find((c) => c.id === val);
    if (client && template?.variables.includes("client_name")) {
      setValues((prev) => ({ ...prev, client_name: client.name }));
    }
  }

  function handleValueChange(variable: string, value: string) {
    setValues((prev) => ({ ...prev, [variable]: value }));
  }

  function handleSubmit() {
    if (!template) return;

    setError(null);
    const rendered = renderTemplate(template, values);

    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be logged in to create a contract.");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("contracts")
        .insert({
          user_id: user.id,
          client_id: clientId || null,
          title,
          template_used: template.id,
          content_md: rendered,
          status: "draft",
        })
        .select("id")
        .single();

      if (insertError || !data) {
        setError(insertError?.message ?? "Failed to create contract.");
        return;
      }

      // Generate PDF in background
      fetch("/api/contracts/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId: data.id }),
      }).catch(() => {});

      router.push(`/contracts/${data.id}`);
    });
  }

  const renderedPreview = template
    ? renderTemplate(template, values)
    : "";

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

      {/* Client & Title */}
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
                    {(value: string) => value ? clients.find((c) => c.id === value)?.name ?? value : null}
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

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Choose a Template</CardTitle>
            <CardDescription>
              Select a contract template to get started.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <TemplateSelector
              selected={templateId}
              onChange={handleTemplateChange}
            />
            <div className="flex justify-end">
              <Button
                disabled={!templateId}
                onClick={() => setStep(2)}
                className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              >
                Continue
                <ArrowRightIcon className="size-4" data-icon="inline-end" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && template && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Step 2: Fill in Details</CardTitle>
              <CardDescription>
                Complete the fields below to customize your{" "}
                {template.name.toLowerCase()}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {template.variables.map((variable) => (
                  <div
                    key={variable}
                    className={cn(
                      "space-y-2",
                      textareaVariables.has(variable) && "sm:col-span-2"
                    )}
                  >
                    <Label htmlFor={variable}>
                      {variableLabels[variable] ?? variable}
                    </Label>
                    {textareaVariables.has(variable) ? (
                      <Textarea
                        id={variable}
                        value={values[variable] ?? ""}
                        onChange={(e) =>
                          handleValueChange(variable, e.target.value)
                        }
                        placeholder={`Enter ${(variableLabels[variable] ?? variable).toLowerCase()}...`}
                      />
                    ) : (
                      <Input
                        id={variable}
                        value={values[variable] ?? ""}
                        onChange={(e) =>
                          handleValueChange(variable, e.target.value)
                        }
                        placeholder={`Enter ${(variableLabels[variable] ?? variable).toLowerCase()}...`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeftIcon className="size-4" data-icon="inline-start" />
                  Back
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  <EyeIcon className="size-4" data-icon="inline-start" />
                  {showPreview ? "Hide Preview" : "Preview"}
                </Button>
                <div className="flex-1" />
                <Button
                  onClick={handleSubmit}
                  disabled={isPending || !title}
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

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </CardContent>
          </Card>

          {showPreview && (
            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none whitespace-pre-wrap rounded-lg border bg-muted p-6">
                  {renderedPreview}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

