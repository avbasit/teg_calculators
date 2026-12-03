import { NextResponse, type NextRequest } from "next/server";
import { authSecret, RECHECK_MINUTES, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/config";
import { findCrmUserById } from "@/lib/auth/crm-users";
import { sessionStillValid } from "@/lib/auth/rules";
import { signSession, verifySession } from "@/lib/auth/token";

/**
 * Every page needs a signed-in CRM administrator. The signed cookie is checked on
 * each request; every RECHECK_MINUTES the user is looked up again (read-only), so
 * pausing, archiving, demoting or a password change in the CRM signs them out here.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/login";

  let secret: string;
  try {
    secret = authSecret();
  } catch (err) {
    console.error(err);
    return new NextResponse("Sign-in is not configured on this server (AUTH_SECRET).", { status: 503 });
  }

  const toLogin = () => {
    const url = new URL("/login", request.url);
    if (pathname !== "/") url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    if (request.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
    return res;
  };

  const claims = await verifySession(request.cookies.get(SESSION_COOKIE)?.value, secret);
  if (!claims) return isLogin ? NextResponse.next() : toLogin();
  if (isLogin && request.method === "GET") return NextResponse.redirect(new URL("/", request.url));

  const now = Math.floor(Date.now() / 1000);
  if (now - claims.chk < RECHECK_MINUTES * 60) return NextResponse.next();

  let user;
  try {
    user = await findCrmUserById(claims.sub);
  } catch (err) {
    // CRM database unreachable: keep the session (it still expires on time) and try again next request.
    console.error("Calculator session recheck failed", err);
    return NextResponse.next();
  }
  if (!sessionStillValid(user, claims.iat, new Date())) return toLogin();

  const res = NextResponse.next();
  const refreshed = { ...claims, name: user!.full_name, role: user!.role_key, chk: now };
  res.cookies.set(SESSION_COOKIE, await signSession(refreshed, secret), sessionCookieOptions(claims.exp - now));
  return res;
}

export const config = {
  // Everything except Next's assets and public files (logos, icons, fonts).
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|apple-icon\\.png|brand/|.*\\.(?:png|jpe?g|svg|webp|gif|ico|woff2?)$).*)"],
};
