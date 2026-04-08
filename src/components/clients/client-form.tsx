"use client";

import {
    NumberedFieldLabel,
    TerminalCard,
    TerminalFieldWrap,
    TerminalTextareaWrap,
    WindowChrome,
    terminalInputClass,
    terminalTextareaClass,
} from "@/components/shared/terminal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { queryKeys } from "@/lib/query";
import { createClient } from "@/lib/supabase/client";
import type { Client } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface ClientFormProps {
  client?: Client;
  onSuccess?: () => void;
  /** When true, render the form body without the outer TerminalCard chrome. */
  bare?: boolean;
}

export function ClientForm({ client, onSuccess, bare = false }: ClientFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);

  const isEdit = !!client;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const values = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      company: (formData.get("company") as string) || null,
      phone: (formData.get("phone") as string) || null,
      address_line1: (formData.get("address_line1") as string) || null,
      address_line2: (formData.get("address_line2") as string) || null,
      country: (formData.get("country") as string) || null,
      notes: (formData.get("notes") as string) || null,
    };

    if (isEdit) {
      const { error: updateError } = await supabase
        .from("clients")
        .update(values)
        .eq("id", client.id);

      if (updateError) {
        toast.error(updateError.message);
        setLoading(false);
        return;
      }
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Not authenticated");
        setLoading(false);
        return;
      }
      const { error: insertError } = await supabase
        .from("clients")
        .insert({ ...values, user_id: user.id });

      if (insertError) {
        toast.error(insertError.message);
        setLoading(false);
        return;
      }
    }

    setLoading(false);

    if (onSuccess) {
      onSuccess();
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
      if (isEdit) {
        queryClient.invalidateQueries({ queryKey: queryKeys.clients.detail(client.id) });
      } else {
        router.push("/clients");
      }
    }
  }

  const formBody = (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
      {/* 01 - name / 02 - email */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="01" name="name · required" htmlFor="cf-name" />
          <TerminalFieldWrap>
            <Input
              id="cf-name"
              name="name"
              required
              defaultValue={client?.name ?? ""}
              placeholder="client name"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="02" name="email · required" htmlFor="cf-email" />
          <TerminalFieldWrap>
            <Input
              id="cf-email"
              name="email"
              type="email"
              required
              defaultValue={client?.email ?? ""}
              placeholder="client@example.com"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
      </div>

      {/* 03 - company / 04 - phone */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="03" name="company · optional" htmlFor="cf-company" />
          <TerminalFieldWrap>
            <Input
              id="cf-company"
              name="company"
              defaultValue={client?.company ?? ""}
              placeholder="company name"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="04" name="phone · optional" htmlFor="cf-phone" />
          <TerminalFieldWrap>
            <Input
              id="cf-phone"
              name="phone"
              type="tel"
              defaultValue={client?.phone ?? ""}
              placeholder="+1 (555) 000-0000"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
      </div>

      {/* 05 - address line 1 */}
      <div className="flex flex-col gap-1.5">
        <NumberedFieldLabel index="05" name="address_line1 · optional" htmlFor="cf-addr1" />
        <TerminalFieldWrap>
          <Input
            id="cf-addr1"
            name="address_line1"
            defaultValue={client?.address_line1 ?? ""}
            placeholder="street address"
            className={terminalInputClass}
          />
        </TerminalFieldWrap>
      </div>

      {/* 06 - city/state/zip / 07 - country */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="06" name="city · state · zip" htmlFor="cf-addr2" />
          <TerminalFieldWrap>
            <Input
              id="cf-addr2"
              name="address_line2"
              defaultValue={client?.address_line2 ?? ""}
              placeholder="city, state, zip"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
        <div className="flex flex-col gap-1.5">
          <NumberedFieldLabel index="07" name="country · optional" htmlFor="cf-country" />
          <TerminalFieldWrap>
            <Input
              id="cf-country"
              name="country"
              defaultValue={client?.country ?? ""}
              placeholder="country"
              className={terminalInputClass}
            />
          </TerminalFieldWrap>
        </div>
      </div>

      {/* 08 - notes */}
      <div className="flex flex-col gap-1.5">
        <NumberedFieldLabel index="08" name="notes · optional" htmlFor="cf-notes" />
        <TerminalTextareaWrap>
          <Textarea
            id="cf-notes"
            name="notes"
            defaultValue={client?.notes ?? ""}
            placeholder="any additional notes…"
            rows={3}
            className={terminalTextareaClass}
          />
        </TerminalTextareaWrap>
      </div>

      <div className="flex justify-end gap-2 border-t border-dashed border-border/50 pt-4">
        {!onSuccess && !isEdit && (
          <button
            type="button"
            onClick={() => router.push("/clients")}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            $ cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? isEdit
              ? "$ saving..."
              : "$ adding..."
            : isEdit
            ? "$ save_changes"
            : "$ add_client"}
          <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
      </div>
    </form>
  );

  if (bare) return formBody;

  return (
    <TerminalCard>
      <WindowChrome
        title={isEdit ? `~/payshield/clients/${client.name}.edit` : "~/payshield/clients/new.draft"}
        tag={isEdit ? "edit" : "draft"}
        tagTone={isEdit ? "primary" : "muted"}
        live={loading}
      />
      {formBody}
    </TerminalCard>
  );
}
