/**
 * Signed session token: base64url(JSON claims) + "." + base64url(HMAC-SHA256).
 * Web Crypto only, so it runs in the proxy, server actions and tests alike.
 */

export interface SessionClaims {
  /** CRM user id */
  sub: string;
  /** Full name, shown in the header */
  name: string;
  /** CRM role key */
  role: string;
  /** Issued at (seconds) */
  iat: number;
  /** Last checked against the CRM (seconds) */
  chk: number;
  /** Expires at (seconds) */
  exp: number;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

const keys = new Map<string, Promise<CryptoKey>>();
function hmacKey(secret: string): Promise<CryptoKey> {
  let key = keys.get(secret);
  if (!key) {
    key = crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
    keys.set(secret, key);
  }
  return key;
}

export async function signSession(claims: SessionClaims, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(claims)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body)));
  return `${body}.${toBase64Url(sig)}`;
}

function isClaims(v: unknown): v is SessionClaims {
  if (!v || typeof v !== "object") return false;
  const c = v as Record<string, unknown>;
  return (
    typeof c.sub === "string" &&
    typeof c.name === "string" &&
    typeof c.role === "string" &&
    typeof c.iat === "number" &&
    typeof c.chk === "number" &&
    typeof c.exp === "number"
  );
}

/** The claims when the signature is valid and the token hasn't expired; otherwise null. */
export async function verifySession(token: string | undefined, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): Promise<SessionClaims | null> {
  if (!token || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sigText] = parts;
  const sig = fromBase64Url(sigText);
  if (!sig) return null;
  // crypto.subtle.verify compares in constant time.
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), sig, encoder.encode(body));
  if (!ok) return null;
  const json = fromBase64Url(body);
  if (!json) return null;
  let claims: unknown;
  try {
    claims = JSON.parse(new TextDecoder().decode(json));
  } catch {
    return null;
  }
  if (!isClaims(claims) || claims.exp <= nowSeconds) return null;
  return claims;
}
