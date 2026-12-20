import { publicClient } from "../../../lib/supabase/public";

export async function GET() {
  try {
    const { data, error } = await publicClient().rpc("available_slots");
    if (!error && Array.isArray(data))
      return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    /* The catalog is still usable while the scheduling service is unavailable. */
  }
  return Response.json(
    { error: "unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
