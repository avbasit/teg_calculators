/**
 * Best-effort brake on password guessing. The calculators can't write the CRM's
 * failed-login counter (read-only access), so failures are counted in memory,
 * per server instance.
 */
import { FAILURE_WINDOW_MINUTES, MAX_FAILURES } from "./config";

const failures = new Map<string, { count: number; resetAt: number }>();

export function isThrottled(key: string, now = Date.now()): boolean {
  const f = failures.get(key);
  if (!f) return false;
  if (f.resetAt <= now) {
    failures.delete(key);
    return false;
  }
  return f.count >= MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()): void {
  const f = failures.get(key);
  if (!f || f.resetAt <= now) failures.set(key, { count: 1, resetAt: now + FAILURE_WINDOW_MINUTES * 60_000 });
  else f.count += 1;
  if (failures.size > 10_000) {
    for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
  }
}

export function clearFailures(key: string): void {
  failures.delete(key);
}
