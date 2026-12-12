import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = "";

export const SUPABASE_STORAGE_BUCKET = "edusource-resources";

export function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  const apiKey = serviceRoleKey || publishableKey;

  return {
    url,
    apiKey,
    publishableKey,
    hasServiceRole: Boolean(serviceRoleKey),
    configured: Boolean(url && apiKey),
  };
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const { url, apiKey, configured } = getSupabaseConfig();
  if (!configured) return null;

  const configKey = `${url}::${apiKey}`;
  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = createClient(url, apiKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedConfigKey = configKey;
  }
  return cachedClient;
}

/**
 * Creates a stateless per-request Supabase Auth client so signUp/signInWithPassword
 * never mutates the shared server DB/Storage client's auth headers across users.
 */
export function createEphemeralSupabaseAuthClient(): SupabaseClient | null {
  const { url, publishableKey, apiKey, configured } = getSupabaseConfig();
  if (!configured) return null;

  return createClient(url, publishableKey || apiKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
