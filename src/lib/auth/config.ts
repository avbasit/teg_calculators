/**
 * Sign-in for the calculators uses the TEG CRM's users (same Neon database, read-only).
 * Only CRM administrators may use the calculators.
 */

export const SESSION_COOKIE = "teg_calc_session";

/** A session ends this long after sign-in (the CRM's idle limit). */
export const SESSION_HOURS = 12;

/** How often a session is checked again against the CRM (status, role, password change). */
export const RECHECK_MINUTES = 10;

/** CRM role keys allowed to use the calculators. */
export const ADMIN_ROLE_KEYS: readonly string[] = ["super_admin", "administrator"];

/** CRM user statuses that may sign in (as in the CRM's auth service). */
export const SIGN_IN_STATUSES: readonly string[] = ["active", "invited"];

/** Failed sign-ins allowed per username and address before a pause (per server instance). */
export const MAX_FAILURES = 5;
export const FAILURE_WINDOW_MINUTES = 15;

/** httpOnly, same-site, HTTPS-only outside local development. */
export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.max(0, Math.floor(maxAgeSeconds)),
  };
}

/** Only same-site paths are followed after sign-in (no open redirects). */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value === "/login" || value.startsWith("/login?")) return "/";
  return value.slice(0, 2048);
}

/** HMAC key for the session cookie. Set AUTH_SECRET (32+ random characters) in the environment. */
export function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is missing or shorter than 32 characters. Add it to .env.local (and to the hosting environment).");
  }
  return secret;
}
