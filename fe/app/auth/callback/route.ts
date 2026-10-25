import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Auth Callback Route Handler
 * Dipanggil oleh Supabase setelah verifikasi email.
 * URL ini harus dikonfigurasi di Supabase Dashboard:
 *   Authentication → URL Configuration → Redirect URLs → tambahkan:
 *   http://localhost:3000/auth/callback
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Jika error atau tidak ada code, redirect ke login
  return NextResponse.redirect(`${origin}/auth/login?error=auth_callback_error`);
}
