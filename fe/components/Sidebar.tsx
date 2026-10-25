import React from 'react';

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-amber-800 rounded-full flex items-center justify-center text-white font-bold">
          EG
        </div>
        <div>
          <h1 className="font-bold text-amber-900 leading-tight">EcoGround</h1>
          <p className="text-xs text-gray-500">Smart Dryer</p>
        </div>
      </div>
    </aside>
  );
}
