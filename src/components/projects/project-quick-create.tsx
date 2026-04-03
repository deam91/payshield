"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlusIcon } from "@heroicons/react/24/outline";
import { canCreateProject } from "@/lib/tier-limits";
import type { Client, SubscriptionTier } from "@/types";

interface ProjectQuickCreateProps {
  clients: Pick<Client, "id" | "name">[];
  tier: SubscriptionTier;
  projectCount: number;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline" | "ghost";
  triggerSize?: "default" | "sm" | "xs" | "icon-xs";
}

export function ProjectQuickCreate({
  clients,
  tier,
  projectCount,
  triggerLabel = "New Project",
  triggerVariant = "outline",
  triggerSize = "sm",
}: ProjectQuickCreateProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCreate = canCreateProject(tier, projectCount);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Not authenticated");
      setSaving(false);
      return;
    }

    const { error: insertError } = await supabase.from("projects").insert({
      user_id: user.id,
      name: name.trim(),
      client_id: clientId || null,
      rate_type: "hourly",
    });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    setOpen(false);
    setName("");
    setClientId("");
    queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant={triggerVariant} size={triggerSize} disabled={!canCreate}>
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            {triggerLabel}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Create Project</DialogTitle>
        </DialogHeader>
        {!canCreate ? (
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              You&apos;ve reached the {projectCount}-project limit on the free
              plan.
            </p>
            <Button
              className="mt-3 bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              size="sm"
              onClick={() => {
                setOpen(false);
                router.push("/upgrade");
              }}
            >
              Upgrade to Pro
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="qc-name">Project Name *</Label>
              <Input
                id="qc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Website Redesign"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qc-client">Client</Label>
              <Select
                value={clientId}
                onValueChange={(v) => setClientId(v ?? "")}
              >
                <SelectTrigger className="w-full" id="qc-client">
                  <SelectValue placeholder="No client">
                    {(value: string) => value ? clients.find((c) => c.id === value)?.name ?? value : null}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No client</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="submit"
                disabled={saving || !name.trim()}
                className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
              >
                {saving ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
