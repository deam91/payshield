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
import type { Client } from "@/types";

interface ClientFormProps {
  client?: Client;
  onSuccess?: () => void;
}

export function ClientForm({ client, onSuccess }: ClientFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!client;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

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
        setError(updateError.message);
        setLoading(false);
        return;
      }
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("Not authenticated");
        setLoading(false);
        return;
      }
      const { error: insertError } = await supabase
        .from("clients")
        .insert({ ...values, user_id: user.id });

      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }
    }

    setLoading(false);

    if (onSuccess) {
      onSuccess();
    } else {
      queryClient.invalidateQueries({ queryKey: queryKeys.clients.all });
      router.push("/clients");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Name *</Label>
        <Input
          id="name"
          name="name"
          required
          defaultValue={client?.name ?? ""}
          placeholder="Client name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email *</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          defaultValue={client?.email ?? ""}
          placeholder="client@example.com"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="company">Company</Label>
        <Input
          id="company"
          name="company"
          defaultValue={client?.company ?? ""}
          placeholder="Company name"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={client?.phone ?? ""}
          placeholder="+1 (555) 000-0000"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address_line1">Address</Label>
        <Input
          id="address_line1"
          name="address_line1"
          defaultValue={client?.address_line1 ?? ""}
          placeholder="Street address"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address_line2">City, State, Zip</Label>
        <Input
          id="address_line2"
          name="address_line2"
          defaultValue={client?.address_line2 ?? ""}
          placeholder="City, State, ZIP"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="country">Country</Label>
        <Input
          id="country"
          name="country"
          defaultValue={client?.country ?? ""}
          placeholder="Country"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={client?.notes ?? ""}
          placeholder="Any additional notes..."
          rows={3}
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" disabled={loading} className="bg-primary-container text-on-primary-container hover:bg-primary-container/90">
          {loading ? (isEdit ? "Saving..." : "Adding...") : (isEdit ? "Save Changes" : "Add Client")}
        </Button>
        {!onSuccess && (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/clients")}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
