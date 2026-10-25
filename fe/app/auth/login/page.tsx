'use client';

import { createClient } from '@/lib/supabase/client';
import { Database, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError('Email atau password salah. Silakan coba lagi.');
      setLoading(false);
    } else {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f1eb] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[420px]">

        {/* Branding */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#8b6246] text-white shadow-[0_8px_24px_rgba(139,98,70,0.35)] mb-4">
            <Database size={26} strokeWidth={1.8} />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a27a5c]">EcoGround</p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-[#593a27]">
            Smart Drying Chamber
          </h1>
          <p className="mt-1.5 text-[13px] text-[#9a7761]">Masuk ke akun monitoring Anda</p>
        </div>

        {/* Card */}
        <div className="rounded-[28px] border border-[#eadfd5] bg-white px-8 py-8 shadow-[0_12px_45px_rgba(104,72,48,0.09)]">
          <h2 className="mb-6 text-[20px] font-semibold tracking-[-0.02em] text-[#593a27]">Login</h2>

          {/* Error message */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[#f5c6c0] bg-[#fdecea] px-4 py-3 text-[13px] text-[#c0392b]">
              <span className="mt-0.5 shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Alamat Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <Mail size={16} />
                </div>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@ecoground.com"
                  className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] placeholder-[#c0aa99] outline-none transition-all focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <Lock size={16} />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-11 text-[14px] text-[#593a27] placeholder-[#c0aa99] outline-none transition-all focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#a28e81] hover:text-[#765b49] transition-colors"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-full bg-[#8b6246] py-3 text-[15px] font-semibold text-white shadow-sm transition-all hover:bg-[#7a553c] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#8b6246] focus:ring-offset-2 focus:ring-offset-white"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Memproses...
                </span>
              ) : (
                'Masuk'
              )}
            </button>

            {/* Shortcut Bypass ke Dashboard */}
            <a
              href="/"
              className="mt-3 block w-full rounded-full border border-[#eadfd5] bg-white py-2.5 text-center text-[14px] font-medium text-[#765b49] transition-all hover:bg-[#f4eee8]"
            >
              Lewati Login (Langsung ke Dashboard) →
            </a>
          </form>
        </div>

        {/* Register link */}
        <p className="mt-6 text-center text-[13px] text-[#9a7761]">
          Belum punya akun?{' '}
          <a
            href="/auth/register"
            className="font-semibold text-[#8b6246] transition-colors hover:text-[#7a553c] hover:underline"
          >
            Daftar sekarang
          </a>
        </p>
      </div>
    </main>
  );
}
