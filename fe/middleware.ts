import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Middleware — dijalankan di setiap request.
 * Tugasnya:
 * 1. Refresh sesi Supabase di cookie
 * 2. Redirect ke /auth/login jika belum login
 * 3. Redirect ke / jika sudah login tapi buka /auth/*
 */
export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh sesi — JANGAN hapus ini!
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute = request.nextUrl.pathname.startsWith('/auth');

  // Setel ke true jika ingin bypass autentikasi selama development/testing
  const BYPASS_AUTH = true;

  if (BYPASS_AUTH) {
    return supabaseResponse;
  }

  // Belum login → redirect ke /auth/login
  if (!user && !isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  // Sudah login tapi buka /auth/* → redirect ke dashboard
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Jalankan middleware di semua route kecuali:
    // - _next/static (file statis Next.js)
    // - _next/image (optimasi gambar)
    // - favicon.ico
    // - File gambar (svg, png, jpg, dll)
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
