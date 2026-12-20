import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "./lib/supabase/server";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "");
  const login = path === "/staff/login";
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  let role: "owner" | "receptionist" | null = null;
  try {
    const db = createClient(request, response);
    const { data, error } = await db.auth.getClaims();
    if (!error && data?.claims.sub) {
      const { data: member } = await db
        .from("staff")
        .select("role")
        .eq("user_id", data.claims.sub)
        .eq("active", true)
        .maybeSingle();
      if (member?.role === "owner" || member?.role === "receptionist") role = member.role;
    }
  } catch {
    /* An unavailable identity provider must never grant access. */
  }
  if (!role && login) return response;
  if (role && !login && (path === "/staff" || role === "owner")) return response;
  const redirect = NextResponse.redirect(new URL(role ? "/staff" : "/staff/login", request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}
export const config = { matcher: ["/staff/:path*"] };
