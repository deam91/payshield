"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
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
import { canCreateExpense } from "@/lib/tier-limits";
import type {
  Project,
  Client,
  ExpenseCategory,
  SubscriptionTier,
} from "@/types";
import { toast } from "sonner";

const categories: { value: ExpenseCategory; label: string }[] = [
  { value: "software", label: "software" },
  { value: "travel", label: "travel" },
  { value: "equipment", label: "equipment" },
  { value: "office", label: "office" },
  { value: "marketing", label: "marketing" },
  { value: "meals", label: "meals" },
  { value: "other", label: "other" },
];

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

export function ExpenseForm({
  projects,
  clients,
}: {
  projects: Project[];
  clients: Client[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("software");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [billable, setBillable] = useState(false);
  const [projectId, setProjectId] = useState<string>("");
  const [clientId, setClientId] = useState<string>("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || !description.trim()) return;

    setSaving(true);

    let receiptUrl: string | null = null;

    // Upload receipt if provided
    if (receiptFile) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const ext = receiptFile.name.split(".").pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { data: uploadData } = await supabase.storage
          .from("receipts")
          .upload(path, receiptFile);
        if (uploadData) {
          const {
            data: { publicUrl },
          } = supabase.storage.from("receipts").getPublicUrl(uploadData.path);
          receiptUrl = publicUrl;
        }
      }
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }

    // Check tier limit before insert
    const [profileRes, countRes] = await Promise.all([
      supabase
        .from("subscription_details")
        .select("subscription_tier")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("expenses")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte(
          "date",
          new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            .toISOString()
            .split("T")[0]
        ),
    ]);
    const tier = (profileRes.data?.subscription_tier ?? "free") as SubscriptionTier;
    if (!canCreateExpense(tier, countRes.count ?? 0)) {
      setSaving(false);
      toast.error(
        "You've reached your monthly expense limit. Upgrade to Pro for unlimited expenses."
      );
      return;
    }

    await supabase.from("expenses").insert({
      user_id: user.id,
      amount: parsedAmount,
      category,
      description: description.trim(),
      date,
      is_billable: billable,
      project_id: projectId || null,
      client_id: clientId || null,
      receipt_url: receiptUrl,
      currency: "USD",
    });

    setSaving(false);
    queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.usage.counts() });
    router.push("/expenses");
  }

  return (
    <TerminalCard>
      <WindowChrome
        title="~/payshield/expenses/new"
        tag="form"
        tagTone="primary"
      />
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="01" name="amount_usd" htmlFor="exp-amount" />
            <TerminalFieldWrap>
              <Input
                id="exp-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
                className={cn(terminalInputClass, "w-full")}
              />
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel index="02" name="date" htmlFor="exp-date" />
            <TerminalFieldWrap>
              <Input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={cn(terminalInputClass, "w-full")}
              />
            </TerminalFieldWrap>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="03" name="category" htmlFor="exp-category" />
          <TerminalFieldWrap>
            <Select
              value={category}
              onValueChange={(v) => {
                if (v) setCategory(v as ExpenseCategory);
              }}
            >
              <SelectTrigger
                id="exp-category"
                className={cn(terminalSelectTriggerClass, "w-full")}
              >
                <SelectValue>
                  {categories.find((c) => c.value === category)?.label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </TerminalFieldWrap>
        </div>

        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="04" name="description" htmlFor="exp-desc" />
          <TerminalTextareaWrap>
            <Textarea
              id="exp-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="what_was_this_expense_for..."
              required
              rows={4}
              className={cn(terminalTextareaClass, "w-full")}
            />
          </TerminalTextareaWrap>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="05"
              name="project_optional"
              htmlFor="exp-project"
            />
            <TerminalFieldWrap>
              <Select
                value={projectId}
                onValueChange={(v) => setProjectId(v ?? "")}
              >
                <SelectTrigger
                  id="exp-project"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="none">
                    {projectId
                      ? projects.find((p) => p.id === projectId)?.name
                      : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">none</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TerminalFieldWrap>
          </div>

          <div className="flex flex-col gap-1.5">
            <NumberedFieldLabel
              index="06"
              name="client_optional"
              htmlFor="exp-client"
            />
            <TerminalFieldWrap>
              <Select
                value={clientId}
                onValueChange={(v) => setClientId(v ?? "")}
              >
                <SelectTrigger
                  id="exp-client"
                  className={cn(terminalSelectTriggerClass, "w-full")}
                >
                  <SelectValue placeholder="none">
                    {clientId
                      ? clients.find((c) => c.id === clientId)?.name
                      : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">none</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TerminalFieldWrap>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel
            index="07"
            name="receipt_optional"
            htmlFor="exp-receipt"
          />
          <TerminalFieldWrap>
            <Input
              id="exp-receipt"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
              className={cn(terminalInputClass, "w-full pl-6 pt-1.5")}
            />
          </TerminalFieldWrap>
        </div>

        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="08" name="billable" htmlFor="exp-billable" />
          <label
            htmlFor="exp-billable"
            className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border/60 bg-background/40 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-colors hover:border-border hover:bg-background/60"
          >
            <Checkbox
              id="exp-billable"
              checked={billable}
              onCheckedChange={(val) => setBillable(val === true)}
            />
            <span className="text-foreground/80">
              // billable_to_client
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border/50 pt-4">
          <button
            type="submit"
            disabled={saving}
            className={primaryBtnClass}
          >
            $ {saving ? "saving..." : "save_expense"}
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </button>
          <button
            type="button"
            onClick={() => router.push("/expenses")}
            className={ghostBtnClass}
          >
            $ cancel
          </button>
        </div>
      </form>
    </TerminalCard>
  );
}
