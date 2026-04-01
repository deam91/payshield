import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OAuthConsentForm } from "@/components/settings/oauth-consent-form";

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string }>;
}) {
  const { authorization_id } = await searchParams;

  if (!authorization_id) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <OAuthConsentForm authorizationId={authorization_id} />
    </div>
  );
}
