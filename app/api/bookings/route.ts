import { publicClient } from "../../../lib/supabase/public";

function reply(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply({ error: "invalid" }, 415);
  if (Number(request.headers.get("content-length")) > 8192) return reply({ error: "invalid" }, 413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return reply({ error: "invalid" }, 400);
  const { requestId, items, day, hour, home, name, phone, address, total } = body;
  if (
    typeof requestId !== "string" ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(requestId) ||
    !Array.isArray(items) ||
    !items.length ||
    items.length > 40 ||
    items.some((x) => typeof x !== "string" || !/^(test|package):[1-9]\d{0,18}$/.test(x)) ||
    typeof day !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !Number.isInteger(hour) ||
    typeof home !== "boolean" ||
    typeof name !== "string" ||
    typeof phone !== "string" ||
    (home && typeof address !== "string") ||
    !Number.isFinite(total)
  )
    return reply({ error: "invalid" }, 400);
  try {
    const { data, error } = await publicClient().rpc("request_booking", {
      p_request: requestId,
      p_items: items,
      p_day: day,
      p_hour: hour,
      p_home: home,
      p_name: name,
      p_phone: phone,
      p_address: home ? address : null,
      p_expected: total,
    });
    if (!error && data?.error) return reply({ error: data.error }, data.error === "limit" ? 429 : 409);
    if (!error && data?.id && (data.status === "pending" || data.status === "confirmed"))
      return reply({ id: data.id, status: data.status, total: data.total }, 200);
    if (data?.status === "cancelled") return reply({ error: "changed" }, 409);
  } catch {
    /* Keep patient data and database error details out of logs and responses. */
  }
  return reply({ error: "unavailable" }, 503);
}
