import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

// Anonymous catalog and booking operations never inherit a staff session.
export function publicClient() {
  const { url, key } = supabaseConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(10000) }),
    },
  });
}
