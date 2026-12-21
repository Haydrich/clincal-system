import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "./lib/supabase/server";
import { staffAccess, type StaffAccess } from "./lib/supabase/staff-access";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "");
  const login = path === "/staff/login";
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  let access: StaffAccess | null = null;
  try {
    const db = createClient(request, response);
    const { data, error } = await db.auth.getClaims();
    if (!error && data?.claims.sub) {
      access = await staffAccess(db);
    }
  } catch {
    /* An unavailable identity provider must never grant access. */
  }
  const verify = path === "/staff/verify";
  const destination = !access
    ? "/staff/login"
    : access.state === "ready"
      ? "/staff"
      : "/staff/verify";
  if (path === destination) return response;
  if (access?.state === "ready" && access.role === "owner" && !login && !verify) return response;
  const redirect = NextResponse.redirect(new URL(destination, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}
export const config = { matcher: ["/staff/:path*"] };
