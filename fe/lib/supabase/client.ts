import { createBrowserClient } from '@supabase/ssr';

/**
 * Supabase client untuk dipakai di Client Components ('use client')
 * Gunakan ini di halaman login, register, settings, dll.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
