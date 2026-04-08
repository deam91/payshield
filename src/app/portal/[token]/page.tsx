import type { Metadata } from "next";
import ClientPortalPage from "./_client";

// Token-gated route — the URL contains a secret. Must never be indexed.
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
  },
};

export default function Page() {
  return <ClientPortalPage />;
}
