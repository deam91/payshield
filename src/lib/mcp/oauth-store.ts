import { randomBytes } from "crypto";
import { createClient } from "@supabase/supabase-js";

const CODE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface PendingAuth {
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
  clientId: string;
  createdAt: number;
}

interface IssuedCode {
  accessToken: string;
  refreshToken?: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  createdAt: number;
}

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export function generateId(): string {
  return randomBytes(32).toString("hex");
}

export async function storePendingAuth(params: {
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
  clientId: string;
}): Promise<string> {
  const admin = getAdmin();
  // Cleanup expired entries
  await admin.rpc("mcp_oauth_cleanup").then(() => {}, () => {});

  const id = generateId();
  await admin.from("mcp_oauth_pending").insert({
    id,
    redirect_uri: params.redirectUri,
    code_challenge: params.codeChallenge,
    code_challenge_method: params.codeChallengeMethod,
    state: params.state,
    client_id: params.clientId,
  });
  return id;
}

export async function getPendingAuth(id: string): Promise<PendingAuth | undefined> {
  const admin = getAdmin();
  const { data } = await admin
    .from("mcp_oauth_pending")
    .select("*")
    .eq("id", id)
    .single();

  if (!data) return undefined;

  const createdAt = new Date(data.created_at).getTime();
  if (Date.now() - createdAt > CODE_TTL_MS) {
    await admin.from("mcp_oauth_pending").delete().eq("id", id);
    return undefined;
  }

  return {
    redirectUri: data.redirect_uri,
    codeChallenge: data.code_challenge,
    codeChallengeMethod: data.code_challenge_method,
    state: data.state,
    clientId: data.client_id,
    createdAt,
  };
}

export async function consumePendingAuth(id: string): Promise<PendingAuth | undefined> {
  const entry = await getPendingAuth(id);
  if (entry) {
    const admin = getAdmin();
    await admin.from("mcp_oauth_pending").delete().eq("id", id);
  }
  return entry;
}

export async function issueCode(params: {
  accessToken: string;
  refreshToken?: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
}): Promise<string> {
  const admin = getAdmin();
  await admin.rpc("mcp_oauth_cleanup").then(() => {}, () => {});

  const code = generateId();
  await admin.from("mcp_oauth_codes").insert({
    code,
    access_token: params.accessToken,
    refresh_token: params.refreshToken ?? null,
    redirect_uri: params.redirectUri,
    code_challenge: params.codeChallenge,
    code_challenge_method: params.codeChallengeMethod,
  });
  return code;
}

export async function consumeCode(code: string): Promise<IssuedCode | undefined> {
  const admin = getAdmin();
  const { data } = await admin
    .from("mcp_oauth_codes")
    .select("*")
    .eq("code", code)
    .single();

  if (!data) return undefined;

  // Delete immediately (single use)
  await admin.from("mcp_oauth_codes").delete().eq("code", code);

  const createdAt = new Date(data.created_at).getTime();
  if (Date.now() - createdAt > CODE_TTL_MS) return undefined;

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? undefined,
    redirectUri: data.redirect_uri,
    codeChallenge: data.code_challenge,
    codeChallengeMethod: data.code_challenge_method,
    createdAt,
  };
}
