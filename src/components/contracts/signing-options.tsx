"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { DisclaimerBanner } from "@/components/disclaimers/disclaimer-banner";
import { ExternalLink, Send } from "lucide-react";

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
}

export function SigningOptions({
  signingProvider,
  contractId,
}: SigningOptionsProps) {
  const pdfUrl = `/api/contracts/pdf?id=${contractId}`;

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
            <CardTitle>Integrated Signing</CardTitle>
            <CardDescription>
              Send for signing via your connected provider.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button disabled className="bg-primary-container text-primary-foreground hover:bg-primary-container/90">
              <Send className="size-4" data-icon="inline-start" />
              Send for Signing via{" "}
              {signingProvider === "docusign" ? "DocuSign" : "Dropbox Sign"}
              <span className="ml-1 text-xs opacity-70">(Coming in V2)</span>
            </Button>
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
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" />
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
