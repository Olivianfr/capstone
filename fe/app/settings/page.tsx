'use client';

import {
  Bell,
  Clock3,
  Database,
  Home,
  Menu,
  Settings,
  UserCircle2,
  X,
  User,
  Lock,
  Mail,
  Smartphone
} from 'lucide-react';
import { useState } from 'react';
import LogoutButton from '../../components/LogoutButton';

// ─── Shared Sidebar ───────────────────────────────────────────────────────────

function Sidebar({
  sidebarOpen,
  setSidebarOpen,
}: {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}) {
  return (
    <>
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-[#3e291d]/25 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-[#eadfd5] bg-[#fbf8f4] transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[88px] items-center gap-3 border-b border-[#eadfd5] px-7">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8b6246] text-white">
            <Database size={24} strokeWidth={1.8} />
          </div>
          <div className="leading-tight">
            <p className="text-[17px] font-semibold tracking-[-0.02em]">EcoGround</p>
            <p className="text-[12px] font-medium text-[#9a7761]">Smart Drying Chamber</p>
          </div>
          <button
            className="ml-auto rounded-lg p-1 text-[#7e6555] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-2 px-4 py-6">
          <a
            href="/"
            className="flex items-center gap-4 rounded-[15px] px-4 py-3 text-[15px] font-medium text-[#765b49] hover:bg-[#f0e8e0]"
          >
            <Home size={20} />
            Dashboard
          </a>
          <a
            href="/history"
            className="flex items-center gap-4 rounded-[15px] px-4 py-3 text-[15px] font-medium text-[#765b49] hover:bg-[#f0e8e0]"
          >
            <Clock3 size={20} />
            History
          </a>
          <a
            href="/settings"
            className="flex items-center gap-4 rounded-[15px] bg-[#8b6246] px-4 py-3 text-[15px] font-semibold text-white"
          >
            <Settings size={20} />
            Settings
          </a>
        </nav>

        <div className="border-t border-[#eadfd5] p-4">
          <LogoutButton />
        </div>
      </aside>
    </>
  );
}

// ─── Settings Page ────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Simple state for forms (just for UI interaction)
  const [profileData, setProfileData] = useState({
    name: 'Operator',
    email: 'operator@ecoground.com',
    phone: '+62 812 3456 7890',
  });

  return (
    <main className="min-h-screen bg-[#f6f1eb] text-[#593a27]">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="lg:pl-[264px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-[88px] items-center justify-between border-b border-[#eadfd5]/80 bg-[#fbf8f4]/95 px-5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-xl border border-[#eadfd5] bg-white p-2 text-[#765b49] lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <button className="rounded-xl p-2 text-[#765b49] hover:bg-[#f0e8e0]" aria-label="Notifications">
              <Bell size={20} />
            </button>
            <div className="h-7 w-px bg-[#ded1c6]" />
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dedbd7]">
                <UserCircle2 size={25} className="text-[#8b7567]" />
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-[14px] font-semibold text-[#523523]">Operator</p>
                <p className="text-[11px] text-[#9a8373]">Live monitoring</p>
              </div>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-[1450px] px-5 py-6 lg:px-8 lg:py-8">
          {/* Heading */}
          <div className="mb-8">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#a27a5c]">
              Preferensi
            </p>
            <h1 className="text-[31px] font-semibold tracking-[-0.035em] text-[#593a27] sm:text-[36px]">
              Pengaturan Akun
            </h1>
            <p className="mt-1 text-[14px] text-[#927868]">
              Kelola informasi profil dasar dan keamanan akun Anda
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Edit Profile */}
            <div className="rounded-[25px] border border-[#eadfd5] bg-white p-6 shadow-[0_10px_35px_rgba(104,72,48,0.05)] sm:p-8">
              <div className="mb-6 flex items-center gap-3 border-b border-[#eee3da] pb-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e8e0] text-[#8b6246]">
                  <User size={20} />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-[#593a27]">Profil Pengguna</h2>
                  <p className="text-[12px] text-[#9c8474]">Perbarui data diri Anda</p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[#dedbd7]">
                  <UserCircle2 size={50} className="text-[#8b7567]" />
                </div>
                <div className="flex w-full flex-col gap-4">
                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                        <User size={16} />
                      </div>
                      <input
                        type="text"
                        className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                        value={profileData.name}
                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                      Alamat Email
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                        <Mail size={16} />
                      </div>
                      <input
                        type="email"
                        className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                        value={profileData.email}
                        onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                      Nomor Telepon
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                        <Smartphone size={16} />
                      </div>
                      <input
                        type="tel"
                        className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                        value={profileData.phone}
                        onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button className="rounded-full bg-[#8b6246] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#7a553c] focus:outline-none focus:ring-2 focus:ring-[#8b6246] focus:ring-offset-2 focus:ring-offset-white">
                  Simpan Perubahan
                </button>
              </div>
            </div>

            {/* Change Password */}
            <div className="rounded-[25px] border border-[#eadfd5] bg-white p-6 shadow-[0_10px_35px_rgba(104,72,48,0.05)] sm:p-8">
              <div className="mb-6 flex items-center gap-3 border-b border-[#eee3da] pb-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e8e0] text-[#8b6246]">
                  <Lock size={20} />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-[#593a27]">Keamanan</h2>
                  <p className="text-[12px] text-[#9c8474]">Ganti kata sandi akun Anda</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                    Kata Sandi Saat Ini
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                      <Lock size={16} />
                    </div>
                    <input
                      type="password"
                      placeholder="Masukkan kata sandi lama"
                      className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                    />
                  </div>
                </div>

                <div className="h-px bg-[#eee3da]" />

                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                      <Lock size={16} />
                    </div>
                    <input
                      type="password"
                      placeholder="Masukkan kata sandi baru"
                      className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#9c8474]">Minimal 8 karakter, kombinasi huruf dan angka.</p>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#a28e81]">
                      <Lock size={16} />
                    </div>
                    <input
                      type="password"
                      placeholder="Ulangi kata sandi baru"
                      className="w-full rounded-[14px] border border-[#e8ddd3] bg-[#fbf8f4] py-2.5 pl-10 pr-4 text-[14px] text-[#593a27] outline-none focus:border-[#8b6246] focus:ring-1 focus:ring-[#8b6246]"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button className="rounded-full bg-[#593a27] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#432a1b] focus:outline-none focus:ring-2 focus:ring-[#593a27] focus:ring-offset-2 focus:ring-offset-white">
                  Perbarui Kata Sandi
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
