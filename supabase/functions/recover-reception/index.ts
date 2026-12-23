import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "private, no-store",
};
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

Deno.serve(async (request) => {
  const reply = (status: number) => Response.json({ ok: status === 200 }, { status, headers });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405);
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return reply(401);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !key) return reply(503);
    const body = await request.json().catch(() => null);
    if (typeof body?.employee !== "string" || !uuid.test(body.employee) ||
        typeof body?.challenge !== "string" || !uuid.test(body.challenge)) return reply(400);

    const caller = createClient(url, anon, { auth, global: { headers: { Authorization: authorization } } });
    const { data, error } = await caller.auth.getUser(authorization.slice(7));
    if (error || !data.user || data.user.id === body.employee) return reply(403);

    const args = { p_employee: body.employee, p_challenge: body.challenge };
    const claim = await caller.rpc("recover_reception", { ...args, p_step: "claim" });
    if (claim.error || claim.data?.employee !== body.employee) return reply(403);

    // Only the database chooses the approved factor. Never forward the caller's
    // Authorization header to the privileged client or return an Auth error.
    const { employee, factor } = claim.data;
    if (factor !== null) {
      if (typeof factor !== "string" || !uuid.test(factor)) return reply(409);
      const admin = createClient(url, key, { auth });
      const removal = await admin.auth.admin.mfa.deleteFactor({ userId: employee, id: factor });
      if (removal.error) return reply(409);
    }
    const result = await caller.rpc("recover_reception", { ...args, p_step: "finish" });
    return reply(result.error ? 409 : 200);
  } catch {
    return reply(503);
  }
});
