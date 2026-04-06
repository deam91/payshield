"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { canCreateExpense } from "@/lib/tier-limits";
import type { Project, Client, ExpenseCategory, SubscriptionTier } from "@/types";
import { toast } from "sonner";

const categories: { value: ExpenseCategory; label: string }[] = [
  { value: "software", label: "Software" },
  { value: "travel", label: "Travel" },
  { value: "equipment", label: "Equipment" },
  { value: "office", label: "Office" },
  { value: "marketing", label: "Marketing" },
  { value: "meals", label: "Meals" },
  { value: "other", label: "Other" },
];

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

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Check tier limit before insert
    const [profileRes, countRes] = await Promise.all([
      supabase.from("subscription_details").select("subscription_tier").eq("user_id", user.id).single(),
      supabase.from("expenses").select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("date", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0]),
    ]);
    const tier = (profileRes.data?.subscription_tier ?? "free") as SubscriptionTier;
    if (!canCreateExpense(tier, countRes.count ?? 0)) {
      setSaving(false);
      toast.error("You've reached your monthly expense limit. Upgrade to Pro for unlimited expenses.");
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
    <Card>
      <CardHeader>
        <CardTitle>Log Expense</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exp-amount">Amount (USD)</Label>
              <Input
                id="exp-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-date">Date</Label>
              <Input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-category">Category</Label>
            <Select
              value={category}
              onValueChange={(v) => { if (v) setCategory(v as ExpenseCategory); }}
            >
              <SelectTrigger className="w-full" id="exp-category">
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
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-desc">Description</Label>
            <Textarea
              id="exp-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What was this expense for?"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exp-project">Project (optional)</Label>
              <Select value={projectId} onValueChange={(v) => setProjectId(v ?? "")}>
                <SelectTrigger className="w-full" id="exp-project">
                  <SelectValue placeholder="None">
                    {projectId ? projects.find((p) => p.id === projectId)?.name : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-client">Client (optional)</Label>
              <Select value={clientId} onValueChange={(v) => setClientId(v ?? "")}>
                <SelectTrigger className="w-full" id="exp-client">
                  <SelectValue placeholder="None">
                    {clientId ? clients.find((c) => c.id === clientId)?.name : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-receipt">Receipt (optional)</Label>
            <Input
              id="exp-receipt"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="exp-billable"
              checked={billable}
              onCheckedChange={(val) => setBillable(val === true)}
            />
            <Label htmlFor="exp-billable">Billable to client</Label>
          </div>

          <div className="flex gap-3">
            <Button
              type="submit"
              className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Expense"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/expenses")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
