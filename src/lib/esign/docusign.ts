interface UploadToDraftParams {
  accessToken: string;
  accountId: string;
  baseUrl: string;
  pdfBuffer: Buffer;
  contractTitle: string;
}

interface UploadToDraftResult {
  envelopeId: string;
  docusignUrl: string;
}

/**
 * Uploads a contract PDF to DocuSign as a draft envelope.
 * The user can then open DocuSign, add signers, and send it themselves.
 */
export async function uploadToDraft({
  accessToken,
  accountId,
  baseUrl,
  pdfBuffer,
  contractTitle,
}: UploadToDraftParams): Promise<UploadToDraftResult> {
  const documentBase64 = pdfBuffer.toString("base64");

  const envelopeDefinition = {
    emailSubject: `Please sign: ${contractTitle}`,
    documents: [
      {
        documentBase64,
        name: `${contractTitle}.pdf`,
        fileExtension: "pdf",
        documentId: "1",
      },
    ],
    status: "created",
  };

  const apiBase = baseUrl.replace(/\/$/, "");
  const url = `${apiBase}/restapi/v2.1/accounts/${accountId}/envelopes`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(envelopeDefinition),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DocuSign API error (${response.status}): ${errorText}`);
  }

  const result = await response.json();
  const envelopeId = result.envelopeId;

  // Build URL to DocuSign where user can manage and send the envelope
  const appBase = baseUrl.includes("demo.docusign.net")
    ? "https://appdemo.docusign.com"
    : "https://app.docusign.com";
  const docusignUrl = `${appBase}/documents/details/${envelopeId}`;

  return { envelopeId, docusignUrl };
}
