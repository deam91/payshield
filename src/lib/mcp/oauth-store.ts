import { randomBytes } from "crypto";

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

const pendingAuths = new Map<string, PendingAuth>();
const issuedCodes = new Map<string, IssuedCode>();

function cleanup() {
  const now = Date.now();
  for (const [key, val] of pendingAuths) {
    if (now - val.createdAt > CODE_TTL_MS) pendingAuths.delete(key);
  }
  for (const [key, val] of issuedCodes) {
    if (now - val.createdAt > CODE_TTL_MS) issuedCodes.delete(key);
  }
}

// Run cleanup every minute
if (typeof setInterval !== "undefined") {
  setInterval(cleanup, 60_000).unref?.();
}

export function generateId(): string {
  return randomBytes(32).toString("hex");
}

export function storePendingAuth(params: {
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
  clientId: string;
}): string {
  cleanup();
  const id = generateId();
  pendingAuths.set(id, { ...params, createdAt: Date.now() });
  return id;
}

export function getPendingAuth(id: string): PendingAuth | undefined {
  const entry = pendingAuths.get(id);
  if (!entry) return undefined;
  if (Date.now() - entry.createdAt > CODE_TTL_MS) {
    pendingAuths.delete(id);
    return undefined;
  }
  return entry;
}

export function consumePendingAuth(id: string): PendingAuth | undefined {
  const entry = getPendingAuth(id);
  if (entry) pendingAuths.delete(id);
  return entry;
}

export function issueCode(params: {
  accessToken: string;
  refreshToken?: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
}): string {
  cleanup();
  const code = generateId();
  issuedCodes.set(code, { ...params, createdAt: Date.now() });
  return code;
}

export function consumeCode(code: string): IssuedCode | undefined {
  const entry = issuedCodes.get(code);
  if (!entry) return undefined;
  issuedCodes.delete(code);
  if (Date.now() - entry.createdAt > CODE_TTL_MS) return undefined;
  return entry;
}
