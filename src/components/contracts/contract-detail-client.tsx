"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import { fetchContractDetail, fetchCurrentProfile } from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { ContractStatusActions } from "@/components/contracts/contract-status-actions";
import { SigningOptions } from "@/components/contracts/signing-options";
import { ContractSendButton } from "@/components/contracts/contract-send-button";
import { ContractPlainLanguageSummary } from "@/components/contracts/contract-plain-language-summary";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { formatDate } from "@/lib/utils";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { DocumentEditor } from "@/components/ui/document-editor";
import { mdToHtml } from "@/lib/contracts/md-to-html";

interface ContractDetailClientProps {
  id: string;
  userId: string;
}

export function ContractDetailClient({ id, userId }: ContractDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();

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

  function handleEditorSave(html: string): Promise<void> {
    return fetch(`/api/contracts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content_html: html }),
    }).then((res) => {
      if (!res.ok) throw new Error("Save failed")
      queryClient.setQueryData(
        queryKeys.contracts.detail(id),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (old: any) => old ? { ...old, content_html: html } : old
      )
    })
  }

  if (!contract) return null;

  const initialHtml = contract.content_html ?? mdToHtml(contract.content_md);

  const signingProvider = profile?.signing_provider ?? null;

  return (
    <DocumentViewerLayout
      left={
        <DocumentEditor
          initialHtml={initialHtml}
          onSave={handleEditorSave}
          className="h-full"
        />
      }
      right={
        <div className="p-6 space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Link
                  href="/contracts"
                  className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ArrowLeftIcon className="size-4" />
                </Link>
                <h1 className="text-2xl font-bold tracking-tight">
                  {contract.title}
                </h1>
                <ContractStatusBadge status={contract.status} />
              </div>
              <p className="text-sm text-muted-foreground mt-1 ml-10">
                Created {formatDate(contract.created_at)}
                {contract.template_used && (
                  <>
                    {" "}
                    &middot; Template:{" "}
                    <span className="capitalize">
                      {contract.template_used.replace(/-/g, " ")}
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {contract.status === "draft" && contract.client && (
                <ContractSendButton contractId={contract.id} />
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Client Info */}
            <Card size="sm">
              <CardHeader>
                <CardTitle>Client</CardTitle>
              </CardHeader>
              <CardContent>
                {contract.client ? (
                  <div className="space-y-1">
                    <Link
                      href={`/clients/${contract.client.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {contract.client.name}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {contract.client.email}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No client linked</p>
                )}
              </CardContent>
            </Card>

            {/* Status & Dates */}
            <Card size="sm">
              <CardHeader>
                <CardTitle>Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm">
                  {contract.status === "signing_pending" && (
                    <p>
                      <span className="text-muted-foreground">Sent for signing:</span>{" "}
                      <span className="text-primary">Awaiting signature</span>
                    </p>
                  )}
                  {contract.sent_at && (
                    <p>
                      <span className="text-muted-foreground">Sent:</span>{" "}
                      {formatDate(contract.sent_at)}
                    </p>
                  )}
                  {contract.client_signed_at && (
                    <p>
                      <span className="text-muted-foreground">Client signed:</span>{" "}
                      {formatDate(contract.client_signed_at)}
                    </p>
                  )}
                  {contract.user_signed_at && (
                    <p>
                      <span className="text-muted-foreground">You signed:</span>{" "}
                      {formatDate(contract.user_signed_at)}
                    </p>
                  )}
                  {!contract.sent_at &&
                    !contract.client_signed_at &&
                    !contract.user_signed_at && (
                      <p className="text-muted-foreground">No activity yet</p>
                    )}
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card size="sm">
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <ContractStatusActions
                  contractId={contract.id}
                  currentStatus={contract.status}
                />
              </CardContent>
            </Card>
          </div>

          {/* Notes */}
          {contract.notes && (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {contract.notes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* AI Plain Language Summary */}
          <ContractPlainLanguageSummary
            contractId={contract.id}
            initialSummary={contractDetails?.plain_language_summary ?? null}
          />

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
  );
}
