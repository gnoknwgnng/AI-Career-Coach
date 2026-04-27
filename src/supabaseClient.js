import { createClient } from "@supabase/supabase-js";

// Read environment variables once so the rest of the app can import a ready-to-use client.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // This message helps beginners quickly identify env setup issues.
  console.warn(
    "Supabase environment variables are missing. Check your .env file before running the app."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
