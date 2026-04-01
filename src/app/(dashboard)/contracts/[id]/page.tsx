import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { ContractStatusActions } from "@/components/contracts/contract-status-actions";
import { SigningOptions } from "@/components/contracts/signing-options";
import { formatDate } from "@/lib/utils";
import type { Contract, Profile } from "@/types";
import { ContractSendButton } from "@/components/contracts/contract-send-button";
import { ContractDownloadButton } from "@/components/contracts/contract-download-button";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { RealtimeRefresher } from "@/components/realtime-refresher";

export default async function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contract, error } = await supabase
    .from("contracts")
    .select("*, client:clients(*)")
    .eq("id", id)
    .single();

  if (error || !contract) {
    notFound();
  }

  const typed = contract as Contract;

  // Fetch profile for signing_provider
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let signingProvider: Profile["signing_provider"] = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("signing_provider")
      .eq("id", user.id)
      .single();
    signingProvider = (profile as Pick<Profile, "signing_provider"> | null)
      ?.signing_provider ?? null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <RealtimeRefresher tables={["contracts"]} />
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href="/contracts" className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
              <ArrowLeftIcon className="size-4" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">
              {typed.title}
            </h1>
            <ContractStatusBadge status={typed.status} />
          </div>
          <p className="text-sm text-muted-foreground mt-1 ml-10">
            Created {formatDate(typed.created_at)}
            {typed.template_used && (
              <>
                {" "}
                &middot; Template:{" "}
                <span className="capitalize">
                  {typed.template_used.replace(/-/g, " ")}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ContractDownloadButton contractId={typed.id} pdfUrl={typed.pdf_url} />
          {typed.status === "draft" && typed.client && (
            <ContractSendButton contractId={typed.id} />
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
            {typed.client ? (
              <div className="space-y-1">
                <Link
                  href={`/clients/${typed.client.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {typed.client.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {typed.client.email}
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
              {typed.status === "signing_pending" && (
                <p>
                  <span className="text-muted-foreground">Sent for signing:</span>{" "}
                  <span className="text-primary">Awaiting signature</span>
                </p>
              )}
              {typed.sent_at && (
                <p>
                  <span className="text-muted-foreground">Sent:</span>{" "}
                  {formatDate(typed.sent_at)}
                </p>
              )}
              {typed.client_signed_at && (
                <p>
                  <span className="text-muted-foreground">Client signed:</span>{" "}
                  {formatDate(typed.client_signed_at)}
                </p>
              )}
              {typed.user_signed_at && (
                <p>
                  <span className="text-muted-foreground">You signed:</span>{" "}
                  {formatDate(typed.user_signed_at)}
                </p>
              )}
              {!typed.sent_at &&
                !typed.client_signed_at &&
                !typed.user_signed_at && (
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
              contractId={typed.id}
              currentStatus={typed.status}
            />
          </CardContent>
        </Card>
      </div>

      {/* Contract Content */}
      <Card>
        <CardHeader>
          <CardTitle>Contract Content</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none whitespace-pre-wrap rounded-lg border bg-muted p-6">
            {typed.content_md}
          </div>
        </CardContent>
      </Card>

      {/* Notes */}
      {typed.notes && (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {typed.notes}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Signing Options */}
      <SigningOptions
        signingProvider={signingProvider}
        contractId={typed.id}
        contractStatus={typed.status}
        hasPdf={!!typed.pdf_url}
        clientName={typed.client?.name}
        envelopeId={typed.signing_envelope_id}
      />
    </div>
  );
}
