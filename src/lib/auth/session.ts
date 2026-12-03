import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { authSecret, SESSION_COOKIE, SESSION_HOURS, sessionCookieOptions } from "./config";
import type { CrmUser } from "./rules";
import { signSession, verifySession, type SessionClaims } from "./token";

const nowSeconds = () => Math.floor(Date.now() / 1000);

export async function startSession(user: CrmUser): Promise<void> {
  const now = nowSeconds();
  const ttl = SESSION_HOURS * 3600;
  const claims: SessionClaims = { sub: user.id, name: user.full_name, role: user.role_key, iat: now, chk: now, exp: now + ttl };
  (await cookies()).set(SESSION_COOKIE, await signSession(claims, authSecret()), sessionCookieOptions(ttl));
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user's session, or null. The proxy has already rechecked it against the CRM. */
export async function currentSession(): Promise<SessionClaims | null> {
  // The expiry check reads the clock, so this renders at request time only.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    return await verifySession(token, authSecret());
  } catch {
    return null;
  }
}
