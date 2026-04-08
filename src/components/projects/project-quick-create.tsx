"use client";

import {
    NumberedFieldLabel,
    TerminalFieldWrap,
    WindowChrome,
    terminalInputClass,
    terminalSelectTriggerClass,
} from "@/components/shared/terminal";
import {
    Dialog,
    DialogContent,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import { canCreateProject } from "@/lib/tier-limits";
import type { Client, SubscriptionTier } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface ProjectQuickCreateProps {
  clients: Pick<Client, "id" | "name">[];
  tier: SubscriptionTier;
  projectCount: number;
  triggerLabel?: string;
  /** @deprecated - button is now styled dense-tech; kept for API compatibility. */
  triggerVariant?: "default" | "outline" | "ghost";
  /** @deprecated - button is now styled dense-tech; kept for API compatibility. */
  triggerSize?: "default" | "sm" | "xs" | "icon-xs";
}

const triggerBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground";

export function ProjectQuickCreate({
  clients,
  tier,
  projectCount,
  triggerLabel = "new_project",
}: ProjectQuickCreateProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [saving, setSaving] = useState(false);

  const canCreate = canCreateProject(tier, projectCount);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Not authenticated");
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
      toast.error(insertError.message);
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
          <button type="button" disabled={!canCreate} className={triggerBtnClass}>
            <span className="text-primary/60">›</span>
            <span>$ {triggerLabel}</span>
          </button>
        }
      />
      <DialogContent
        showCloseButton={false}
        className="flex w-[92vw] max-w-md flex-col overflow-hidden rounded-xl border border-border/60 bg-surface-low/95 p-0 backdrop-blur-xl ring-0"
      >
        <WindowChrome
          title="~/payshield/projects/quick_create"
          tag="quick"
          tagTone="primary"
        />

        <div className="p-5">
          {!canCreate ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center font-[family-name:var(--font-tech-mono)]">
              <p className="text-[11px] uppercase tracking-widest text-foreground">
                $ pro_plan_required
              </p>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // {projectCount}-project limit on free plan · upgrade for unlimited
              </p>
              <button
                type="button"
                className={`${primaryBtnClass} mt-2`}
                onClick={() => {
                  setOpen(false);
                  router.push("/upgrade");
                }}
              >
                $ upgrade_to_pro →
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                // draft a project · full details in new_project flow
              </p>

              <div className="space-y-1.5">
                <NumberedFieldLabel index="01" name="project_name" htmlFor="qc-name" />
                <TerminalFieldWrap>
                  <Input
                    id="qc-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. website_redesign"
                    required
                    className={terminalInputClass}
                  />
                </TerminalFieldWrap>
              </div>

              <div className="space-y-1.5">
                <NumberedFieldLabel index="02" name="client" htmlFor="qc-client" />
                <TerminalFieldWrap>
                  <Select
                    value={clientId}
                    onValueChange={(v) => setClientId(v ?? "")}
                  >
                    <SelectTrigger className={`w-full ${terminalSelectTriggerClass}`} id="qc-client">
                      <SelectValue placeholder="no_client">
                        {clientId
                          ? clients.find((c) => c.id === clientId)?.name
                          : undefined}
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
                </TerminalFieldWrap>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className={ghostBtnClass}
                >
                  $ cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className={primaryBtnClass}
                >
                  {saving ? "$ creating..." : "$ create_project →"}
                </button>
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
