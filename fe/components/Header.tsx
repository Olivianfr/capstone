import React from 'react';

export default function Header() {
  return (
    <header className="flex justify-between items-center px-8 py-6 bg-white border-b border-gray-100">
      <div>
        <h2 className="text-2xl font-bold text-amber-900">DASHBOARD</h2>
        <p className="text-sm text-gray-500">Pemantauan Pengeringan Ampas Kopi</p>
      </div>
    </header>
  );
}
