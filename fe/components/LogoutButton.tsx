'use client';

import { createClient } from '@/lib/supabase/client';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

/**
 * Tombol Logout yang bisa dipakai di semua halaman.
 * Handle signOut Supabase + redirect ke halaman login.
 */
export default function LogoutButton() {
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className="flex w-full items-center gap-4 rounded-[15px] px-4 py-3 text-[15px] font-medium text-[#765b49] hover:bg-[#f0e8e0] transition-colors"
    >
      <LogOut size={20} />
      Logout
    </button>
  );
}
