// These two values are public. Validate them only when a client is requested.
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (
    !url ||
    !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) ||
    !key ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
  ) {
    throw new Error("Set the Supabase Cloud project URL and publishable key in .env.local.");
  }
  return { url, key };
}
