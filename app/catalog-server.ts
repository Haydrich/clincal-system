import { publicClient } from "../lib/supabase/public";
import type { Item } from "./catalog";

export async function loadCatalog(): Promise<Item[] | null> {
  try {
    const { data, error } = await publicClient()
      .from("lab_catalog")
      .select("*")
      .order("kind", { ascending: false })
      .order("id");
    if (error || !data) return null;
    return data.map((row) => ({ ...row, key: row.kind + ":" + row.id }));
  } catch {
    return null;
  }
}
