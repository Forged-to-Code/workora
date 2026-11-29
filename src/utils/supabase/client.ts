import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export const createClient = (url: string, publishableKey: string): SupabaseClient | null => {
  if (!url || !publishableKey) return null;

  if (!client) {
    client = createSupabaseClient(url, publishableKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  }

  return client;
};
