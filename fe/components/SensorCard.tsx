import React from 'react';

interface SensorCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
}

export default function SensorCard({ title, value, subtitle, icon }: SensorCardProps) {
  return (
    <div className="bg-white p-5 rounded-2xl flex items-center gap-4 shadow-sm border border-gray-100">
      {icon && <div className="p-3 rounded-xl">{icon}</div>}
      <div>
        <p className="text-sm text-gray-500 font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
        {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
      </div>
    </div>
  );
}
