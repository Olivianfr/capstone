'use client';

import { createClient } from '@/lib/supabase/client';
import { Database, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        // Setelah verifikasi email, redirect ke callback route
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        setError('Email ini sudah terdaftar. Silakan login.');
      } else {
        setError(error.message);
      }
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
    }
  };

  // Tampilan sukses setelah register
  if (success) {
    return (
      <main className="min-h-screen bg-[#f6f1eb] flex items-center justify-center px-4">
        <div className="w-full max-w-[420px] text-center">
          <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#5d8c54] text-white shadow-[0_8px_24px_rgba(93,140,84,0.35)] mb-6 mx-auto">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-7 w-7">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-[24px] font-semibold text-[#593a27] mb-2">Akun Berhasil Dibuat!</h2>
          <p className="text-[14px] text-[#9a7761] mb-6">
            Kami mengirimkan link verifikasi ke{' '}
            <span className="font-semibold text-[#593a27]">{email}</span>.
            <br />Cek inbox (atau folder spam) Anda.
          </p>
          <a
            href="/auth/login"
            className="inline-block rounded-full bg-[#8b6246] px-8 py-3 text-[14px] font-semibold text-white hover:bg-[#7a553c] transition-colors"
          >
            Kembali ke Login
          </a>
        </div>
      </main>
    );
  }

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
          <p className="mt-1.5 text-[13px] text-[#9a7761]">Buat akun operator baru</p>
        </div>

        {/* Card */}
        <div className="rounded-[28px] border border-[#eadfd5] bg-white px-8 py-8 shadow-[0_12px_45px_rgba(104,72,48,0.09)]">
          <h2 className="mb-6 text-[20px] font-semibold tracking-[-0.02em] text-[#593a27]">Daftar</h2>

          {/* Error message */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[#f5c6c0] bg-[#fdecea] px-4 py-3 text-[13px] text-[#c0392b]">
              <span className="mt-0.5 shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            {/* Nama */}
            <div>
              <label
                htmlFor="register-name"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <User size={16} />
                </div>
                <input
                  id="register-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] placeholder-[#c0aa99] outline-none transition-all focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Alamat Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <Mail size={16} />
                </div>
                <input
                  id="register-email"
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
                htmlFor="register-password"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <Lock size={16} />
                </div>
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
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
              <p className="mt-1.5 text-[11px] text-[#9c8474]">
                Minimal 8 karakter, kombinasi huruf dan angka.
              </p>
            </div>

            {/* Konfirmasi Password */}
            <div>
              <label
                htmlFor="register-confirm"
                className="mb-1.5 block text-[13px] font-medium text-[#765b49]"
              >
                Konfirmasi Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a28e81]">
                  <Lock size={16} />
                </div>
                <input
                  id="register-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className={`w-full rounded-[14px] border bg-[#fbf8f4] py-2.5 pl-10 pr-11 text-[14px] text-[#593a27] placeholder-[#c0aa99] outline-none transition-all focus:ring-1 ${
                    confirmPassword && confirmPassword !== password
                      ? 'border-[#e74c3c] focus:border-[#e74c3c] focus:ring-[#e74c3c]'
                      : 'border-[#e8ddd3] focus:border-[#8b6246] focus:ring-[#8b6246]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#a28e81] hover:text-[#765b49] transition-colors"
                  aria-label={showConfirm ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="mt-1.5 text-[11px] text-[#c0392b]">Password tidak cocok.</p>
              )}
            </div>

            {/* Submit */}
            <button
              id="register-submit"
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
                  Mendaftarkan...
                </span>
              ) : (
                'Buat Akun'
              )}
            </button>
          </form>
        </div>

        {/* Login link */}
        <p className="mt-6 text-center text-[13px] text-[#9a7761]">
          Sudah punya akun?{' '}
          <a
            href="/auth/login"
            className="font-semibold text-[#8b6246] transition-colors hover:text-[#7a553c] hover:underline"
          >
            Masuk di sini
          </a>
        </p>
      </div>
    </main>
  );
}
