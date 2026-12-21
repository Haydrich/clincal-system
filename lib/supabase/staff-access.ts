import type { SupabaseClient } from "@supabase/supabase-js";

export type StaffAccess =
  | { state: "ready"; role: "owner" | "receptionist" }
  | { state: "setup"; until: string }
  | { state: "challenge"; factor: string; until: string | null }
  | { state: "pending"; match: string; until: string }
  | { state: "submit" | "expired" | "renew" | "recovery" };

export async function staffAccess(db: SupabaseClient): Promise<StaffAccess | null> {
  const { data, error } = await db.rpc("staff_access");
  if (error) throw error;
  return data;
}
