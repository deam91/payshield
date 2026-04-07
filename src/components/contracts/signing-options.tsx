"use client";

import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { queryKeys } from "@/lib/query";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

const externalSigningLinks = [
  {
    name: "docusign_free",
    url: "https://www.docusign.com/products/electronic-signature",
    description: "send up to 3 documents free",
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

const primaryBtnClass =
  "group glow-primary inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 font-[family-name:var(--font-tech-mono)] text-[10px] font-medium uppercase tracking-widest text-primary-foreground transition-all hover:bg-primary/90 hover:shadow-[0_0_32px_-6px] hover:shadow-primary disabled:cursor-not-allowed disabled:opacity-60";
const ghostBtnClass =
  "inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";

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
  const isSigned =
    contractStatus === "signed_by_both" || contractStatus === "signed_by_client";

  async function handleUploadToDocuSign() {
    if (
      !confirm(
        "Upload this contract to your DocuSign account? You'll be able to add signers and send it from DocuSign."
      )
    ) {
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
    <div className="flex flex-col gap-5">
      <DisclaimerBanner title="Signing Disclaimer">
        Electronic signatures may have different legal validity depending on your
        jurisdiction. PayShield does not provide e-signing services directly.
        Please verify that your chosen signing method complies with applicable
        laws and regulations.
      </DisclaimerBanner>

      <div className={`grid gap-5 ${signingProvider ? "md:grid-cols-2" : "md:grid-cols-1"}`}>
      {signingProvider && (
        <TerminalCard>
          <WindowChrome
            title={`~/contracts/signing/${signingProvider}`}
            tag={isSigned ? "signed" : isSigningPending ? "pending" : "ready"}
            tagTone={isSigned ? "tertiary" : isSigningPending ? "primary" : "muted"}
            live={isSigningPending}
          />
          <div className="flex flex-col gap-3 p-5">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
              //{" "}
              {isSigned
                ? "this contract has been signed"
                : isSigningPending
                ? "this contract was uploaded to docusign"
                : "upload to docusign, then send it from there"}
            </p>

            {isSigned ? (
              <p className="font-[family-name:var(--font-tech-mono)] text-[11px] font-semibold uppercase tracking-widest text-tertiary">
                $ signed_by_all_parties ✓
              </p>
            ) : isSigningPending ? (
              <div className="flex flex-col gap-3">
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/80">
                  // open docusign to add signers and send to{" "}
                  <span className="text-primary">{clientName || "your_client"}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {envelopeId && (
                    <button
                      type="button"
                      onClick={() => {
                        const appBase = (process.env.NEXT_PUBLIC_DOCUSIGN_BASE_URL ?? "").includes(
                          "demo"
                        )
                          ? "https://appdemo.docusign.com"
                          : "https://app.docusign.com";
                        window.open(
                          `${appBase}/documents/details/${envelopeId}`,
                          "_blank"
                        );
                      }}
                      className={ghostBtnClass}
                    >
                      $ open_in_docusign ↗
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleMarkAsSigned}
                    disabled={markingDone}
                    className={ghostBtnClass}
                  >
                    {markingDone ? "$ updating..." : "$ mark_as_signed ✓"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleUploadToDocuSign}
                  disabled={uploading || !hasPdf}
                  className={primaryBtnClass}
                >
                  {uploading ? "$ uploading..." : "$ upload_to_docusign"}
                  <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </button>
                {!hasPdf && (
                  <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
                    // generate a pdf first to enable signing
                  </p>
                )}
                <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/60">
                  // uploads as draft · add signers and send from docusign
                </p>
              </div>
            )}
          </div>
        </TerminalCard>
      )}

      <TerminalCard>
        <WindowChrome
          title="~/contracts/signing/external"
          tag="external"
          tagTone="muted"
        />
        <div className="flex flex-col gap-4 p-5">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // download the pdf and use a free external service to collect signatures
          </p>

          <a href={pdfUrl} download className={ghostBtnClass}>
            $ download_pdf ↓
          </a>

        </div>
      </TerminalCard>
      </div>
    </div>
  );
}
