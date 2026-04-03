"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";
import { ArrowTopRightOnSquareIcon, ArrowUpTrayIcon, ArrowPathIcon, ClockIcon, CheckIcon } from "@heroicons/react/24/outline";
import { toast } from "sonner";

const externalSigningLinks = [
  {
    name: "DocuSign Free",
    url: "https://www.docusign.com/products/electronic-signature",
    description: "Send up to 3 documents free",
  },
  {
    name: "Smallpdf eSign",
    url: "https://smallpdf.com/sign-pdf",
    description: "Free online PDF signing",
  },
  {
    name: "Adobe Acrobat Sign",
    url: "https://www.adobe.com/acrobat/online/sign-pdf.html",
    description: "Free e-signature from Adobe",
  },
];

interface SigningOptionsProps {
  signingProvider: "docusign" | "dropbox_sign" | null;
  contractId: string;
  contractStatus?: string;
  hasPdf?: boolean;
  clientName?: string;
  envelopeId?: string | null;
}

export function SigningOptions({
  signingProvider,
  contractId,
  contractStatus,
  hasPdf,
  clientName,
  envelopeId,
}: SigningOptionsProps) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [markingDone, setMarkingDone] = useState(false);
  const pdfUrl = `/api/contracts/pdf?id=${contractId}`;

  const isSigningPending = contractStatus === "signing_pending";
  const isSigned = contractStatus === "signed_by_both" || contractStatus === "signed_by_client";

  async function handleUploadToDocuSign() {
    if (!confirm("Upload this contract to your DocuSign account? You'll be able to add signers and send it from DocuSign.")) {
      return;
    }

    setUploading(true);
    try {
      const res = await fetch("/api/contracts/send-for-signing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to upload to DocuSign");
      }
      const data = await res.json();
      toast.success("Contract uploaded to DocuSign — opening DocuSign...");
      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });

      // Open DocuSign in a new tab so user can add signers and send
      if (data.docusignUrl) {
        window.open(data.docusignUrl, "_blank");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload to DocuSign");
    } finally {
      setUploading(false);
    }
  }

  async function handleMarkAsSigned() {
    if (!confirm("Mark this contract as signed? This means all parties have signed.")) {
      return;
    }

    setMarkingDone(true);
    try {
      const res = await fetch("/api/contracts/send-for-signing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId, action: "mark_signed" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Failed to update status");
      }
      toast.success("Contract marked as signed");
      queryClient.invalidateQueries({ queryKey: queryKeys.contracts.all });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setMarkingDone(false);
    }
  }

  return (
    <div className="space-y-4">
      <DisclaimerBanner title="Signing Disclaimer">
        Electronic signatures may have different legal validity depending on your
        jurisdiction. PayShield does not provide e-signing services directly.
        Please verify that your chosen signing method complies with applicable
        laws and regulations.
      </DisclaimerBanner>

      {signingProvider && (
        <Card size="sm">
          <CardHeader>
            <CardTitle>
              {signingProvider === "docusign" ? "DocuSign" : "Dropbox Sign"}
            </CardTitle>
            <CardDescription>
              {isSigned
                ? "This contract has been signed."
                : isSigningPending
                  ? "This contract was uploaded to DocuSign."
                  : "Upload to your DocuSign account, then send it from there."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {isSigned ? (
              <div className="flex items-center gap-2 text-sm text-tertiary">
                <CheckIcon className="size-4" />
                <span className="font-medium">Signed by all parties</span>
              </div>
            ) : isSigningPending ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ClockIcon className="size-4 text-primary" />
                  <span>
                    Uploaded to DocuSign — open DocuSign to add signers and send to {clientName || "your client"}
                  </span>
                </div>
                <div className="flex gap-2">
                  {envelopeId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const appBase = (process.env.NEXT_PUBLIC_DOCUSIGN_BASE_URL ?? "").includes("demo")
                          ? "https://appdemo.docusign.com"
                          : "https://app.docusign.com";
                        window.open(`${appBase}/documents/details/${envelopeId}`, "_blank");
                      }}
                    >
                      <ArrowTopRightOnSquareIcon className="size-3.5" data-icon="inline-start" />
                      Open in DocuSign
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleMarkAsSigned}
                    disabled={markingDone}
                  >
                    <CheckIcon className="size-3.5" data-icon="inline-start" />
                    {markingDone ? "Updating..." : "Mark as Signed"}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <Button
                  className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                  onClick={handleUploadToDocuSign}
                  disabled={uploading || !hasPdf}
                >
                  {uploading ? (
                    <ArrowPathIcon className="size-4 animate-spin" data-icon="inline-start" />
                  ) : (
                    <ArrowUpTrayIcon className="size-4" data-icon="inline-start" />
                  )}
                  {uploading ? "Uploading..." : "Upload to DocuSign"}
                </Button>
                {!hasPdf && (
                  <p className="text-xs text-muted-foreground">
                    Generate a PDF first to enable signing.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  The contract will be uploaded as a draft. You can add signers, review, and send it from your DocuSign account.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle>Sign Externally</CardTitle>
          <CardDescription>
            Download the PDF and use a free external service to collect
            signatures.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <a
            href={pdfUrl}
            download
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            Download PDF
          </a>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Free e-signing services:
            </p>
            {externalSigningLinks.map((link) => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border p-3 text-sm transition-colors hover:bg-muted"
              >
                <ArrowTopRightOnSquareIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <div>
                  <span className="font-medium">{link.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {link.description}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
