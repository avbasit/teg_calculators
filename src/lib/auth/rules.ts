/** Who may use the calculators: pure rules over a CRM user row, so they can be tested without a database. */
import { ADMIN_ROLE_KEYS, SIGN_IN_STATUSES } from "./config";

/** The columns read from the CRM's users / roles tables. */
export interface CrmUser {
  id: string;
  username: string;
  full_name: string;
  password_hash: string | null;
  status: string;
  must_change_password: boolean;
  locked_until: Date | null;
  archived_at: Date | null;
  password_changed_at: Date | null;
  role_key: string;
}

export type Refusal = "locked" | "inactive" | "set-password" | "not-admin";

export const REFUSAL_MESSAGES: Record<Refusal | "invalid" | "throttled" | "unavailable", string> = {
  invalid: "That username and password don't match. Please try again.",
  locked: "This account is locked in the CRM after too many failed attempts. Try again later.",
  inactive: "This account is not active. Please contact a TEG CRM administrator.",
  "set-password": "Please sign in to the CRM first and set your own password, then come back.",
  "not-admin": "The calculators are available to CRM administrators only.",
  throttled: "Too many failed attempts. Please wait 15 minutes and try again.",
  unavailable: "Sign-in is unavailable right now. Please try again shortly.",
};

/**
 * Checked after the password matched (as in the CRM, so account details aren't
 * revealed to someone without the password). Null means the user may sign in.
 */
export function refusalFor(user: CrmUser, now: Date): Refusal | null {
  if (user.locked_until && user.locked_until > now) return "locked";
  if (user.archived_at || !SIGN_IN_STATUSES.includes(user.status)) return "inactive";
  if (user.status === "invited" || user.must_change_password) return "set-password";
  if (!ADMIN_ROLE_KEYS.includes(user.role_key)) return "not-admin";
  return null;
}

/** Whether a signed-in session (issued at `issuedAt`, seconds) still stands for this user. */
export function sessionStillValid(user: CrmUser | null, issuedAt: number, now: Date): boolean {
  if (!user) return false;
  const refusal = refusalFor(user, now);
  // A CRM lock-out doesn't end a session that is already open.
  if (refusal && refusal !== "locked") return false;
  // Changing the password in the CRM signs the user out here too.
  if (user.password_changed_at && user.password_changed_at.getTime() / 1000 > issuedAt) return false;
  return true;
}
