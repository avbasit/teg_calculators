/**
 * Read-only access to the CRM's users (Neon, over HTTP). Nothing here writes to
 * the CRM database. Imported by the proxy and server actions only.
 */
import { neon } from "@neondatabase/serverless";
import type { CrmUser } from "./rules";

let client: ReturnType<typeof neon> | null = null;
function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Add the CRM's Neon connection string to .env.local (and to the hosting environment).");
    client = neon(url);
  }
  return client;
}

const date = (v: unknown): Date | null => (v == null ? null : v instanceof Date ? v : new Date(String(v)));

function toUser(row: Record<string, unknown> | undefined): CrmUser | null {
  if (!row) return null;
  return {
    id: String(row.id),
    username: String(row.username),
    full_name: String(row.full_name),
    password_hash: row.password_hash == null ? null : String(row.password_hash),
    status: String(row.status),
    must_change_password: row.must_change_password === true,
    locked_until: date(row.locked_until),
    archived_at: date(row.archived_at),
    password_changed_at: date(row.password_changed_at),
    role_key: String(row.role_key),
  };
}

/** Usernames are case-insensitive in the CRM (citext). */
export async function findCrmUserByUsername(username: string): Promise<CrmUser | null> {
  const rows = (await db()`
    SELECT u.id, u.username, u.full_name, u.password_hash, u.status::text AS status, u.must_change_password,
           u.locked_until, u.archived_at, u.password_changed_at, r.key AS role_key
    FROM users u JOIN roles r ON r.id = u.role_id
    WHERE u.username = ${username}::citext
    LIMIT 1`) as Record<string, unknown>[];
  return toUser(rows[0]);
}

export async function findCrmUserById(id: string): Promise<CrmUser | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const rows = (await db()`
    SELECT u.id, u.username, u.full_name, u.password_hash, u.status::text AS status, u.must_change_password,
           u.locked_until, u.archived_at, u.password_changed_at, r.key AS role_key
    FROM users u JOIN roles r ON r.id = u.role_id
    WHERE u.id = ${id}::uuid
    LIMIT 1`) as Record<string, unknown>[];
  return toUser(rows[0]);
}
