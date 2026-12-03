"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/config";
import { findCrmUserByUsername } from "@/lib/auth/crm-users";
import { checkPassword } from "@/lib/auth/password";
import { REFUSAL_MESSAGES, refusalFor, type CrmUser } from "@/lib/auth/rules";
import { endSession, startSession } from "@/lib/auth/session";
import { clearFailures, isThrottled, recordFailure } from "@/lib/auth/throttle";

export interface SignInState {
  error?: string;
  username?: string;
}

/** Sign in with CRM credentials. Reads the CRM database only; never writes to it. */
export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const username = String(formData.get("username") ?? "").trim().slice(0, 150);
  const password = String(formData.get("password") ?? "").slice(0, 1024);
  const next = safeNextPath(formData.get("next"));
  if (!username || !password) return { error: "Enter your CRM username and password.", username };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}|${username.toLowerCase()}`;
  if (isThrottled(key)) return { error: REFUSAL_MESSAGES.throttled, username };

  let user: CrmUser | null;
  try {
    user = await findCrmUserByUsername(username);
  } catch (err) {
    console.error("Calculator sign-in: CRM database lookup failed", err);
    return { error: REFUSAL_MESSAGES.unavailable, username };
  }

  // Same work whether or not the user exists, so usernames can't be probed by timing.
  const passwordOk = await checkPassword(password, user?.password_hash ?? null);
  if (!user || !passwordOk) {
    recordFailure(key);
    return { error: REFUSAL_MESSAGES.invalid, username };
  }
  clearFailures(key);

  const refusal = refusalFor(user, new Date());
  if (refusal) return { error: REFUSAL_MESSAGES[refusal], username };

  await startSession(user);
  redirect(next);
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/login");
}
