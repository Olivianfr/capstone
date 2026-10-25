'use client';

import {
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Database,
  Droplets,
  Flame,
  Home,
  Menu,
  Settings,
  Thermometer,
  TrendingDown,
  UserCircle2,
  Weight,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import LogoutButton from '../../components/LogoutButton';

// ─── Types ────────────────────────────────────────────────────────────────────

type BatchStatus = 'success' | 'failed' | 'incomplete';

type BatchRecord = {
  id: string;
  batchNumber: number;
  date: string;          // ISO date string
  startTime: string;     // "HH:MM"
  endTime: string;       // "HH:MM"
  durationMinutes: number;
  initialWeight: number; // gram
  finalWeight: number;   // gram
  weightLoss: number;    // gram
  initialMoisture: number; // %
  finalMoisture: number;   // %
  avgTemperature: number;  // °C DS18B20
  maxTemperature: number;  // °C
  avgHumidity: number;     // % RH SHT31
  ssrOnMinutes: number;    // menit SSR aktif
  status: BatchStatus;
  notes?: string;
};

// ─── Mock batch history data ───────────────────────────────────────────────────

const BATCH_HISTORY: BatchRecord[] = [
  {
    id: 'B-009',
    batchNumber: 9,
    date: '2025-05-14',
    startTime: '07:10',
    endTime: '10:38',
    durationMinutes: 208,
    initialWeight: 620,
    finalWeight: 382,
    weightLoss: 238,
    initialMoisture: 65.0,
    finalMoisture: 7.2,
    avgTemperature: 56.8,
    maxTemperature: 61.4,
    avgHumidity: 42.3,
    ssrOnMinutes: 174,
    status: 'success',
  },
  {
    id: 'B-008',
    batchNumber: 8,
    date: '2025-05-12',
    startTime: '08:00',
    endTime: '11:55',
    durationMinutes: 235,
    initialWeight: 680,
    finalWeight: 448,
    weightLoss: 232,
    initialMoisture: 67.4,
    finalMoisture: 6.8,
    avgTemperature: 55.2,
    maxTemperature: 60.7,
    avgHumidity: 44.1,
    ssrOnMinutes: 196,
    status: 'success',
  },
  {
    id: 'B-007',
    batchNumber: 7,
    date: '2025-05-10',
    startTime: '09:30',
    endTime: '12:15',
    durationMinutes: 165,
    initialWeight: 590,
    finalWeight: 421,
    weightLoss: 169,
    initialMoisture: 63.2,
    finalMoisture: 11.5,
    avgTemperature: 48.6,
    maxTemperature: 57.1,
    avgHumidity: 51.7,
    ssrOnMinutes: 140,
    status: 'incomplete',
    notes: 'Proses dihentikan manual — target moisture belum tercapai.',
  },
  {
    id: 'B-006',
    batchNumber: 6,
    date: '2025-05-08',
    startTime: '07:45',
    endTime: '11:30',
    durationMinutes: 225,
    initialWeight: 650,
    finalWeight: 409,
    weightLoss: 241,
    initialMoisture: 66.0,
    finalMoisture: 7.8,
    avgTemperature: 57.3,
    maxTemperature: 62.0,
    avgHumidity: 41.9,
    ssrOnMinutes: 188,
    status: 'success',
  },
  {
    id: 'B-005',
    batchNumber: 5,
    date: '2025-05-06',
    startTime: '10:00',
    endTime: '13:42',
    durationMinutes: 222,
    initialWeight: 700,
    finalWeight: 455,
    weightLoss: 245,
    initialMoisture: 68.1,
    finalMoisture: 7.5,
    avgTemperature: 56.1,
    maxTemperature: 60.8,
    avgHumidity: 43.5,
    ssrOnMinutes: 185,
    status: 'success',
  },
  {
    id: 'B-004',
    batchNumber: 4,
    date: '2025-05-04',
    startTime: '08:15',
    endTime: '09:58',
    durationMinutes: 103,
    initialWeight: 560,
    finalWeight: 478,
    weightLoss: 82,
    initialMoisture: 62.5,
    finalMoisture: 28.4,
    avgTemperature: 41.2,
    maxTemperature: 50.3,
    avgHumidity: 58.9,
    ssrOnMinutes: 70,
    status: 'failed',
    notes: 'Sensor DS18B20 error — heater mati mendadak di menit ke-103.',
  },
  {
    id: 'B-003',
    batchNumber: 3,
    date: '2025-05-01',
    startTime: '07:00',
    endTime: '10:48',
    durationMinutes: 228,
    initialWeight: 630,
    finalWeight: 398,
    weightLoss: 232,
    initialMoisture: 64.8,
    finalMoisture: 7.9,
    avgTemperature: 57.0,
    maxTemperature: 61.9,
    avgHumidity: 42.7,
    ssrOnMinutes: 191,
    status: 'success',
  },
  {
    id: 'B-002',
    batchNumber: 2,
    date: '2025-04-28',
    startTime: '09:00',
    endTime: '12:54',
    durationMinutes: 234,
    initialWeight: 710,
    finalWeight: 460,
    weightLoss: 250,
    initialMoisture: 67.0,
    finalMoisture: 7.1,
    avgTemperature: 56.5,
    maxTemperature: 61.1,
    avgHumidity: 43.0,
    ssrOnMinutes: 193,
    status: 'success',
  },
  {
    id: 'B-001',
    batchNumber: 1,
    date: '2025-04-25',
    startTime: '08:30',
    endTime: '12:18',
    durationMinutes: 228,
    initialWeight: 600,
    finalWeight: 382,
    weightLoss: 218,
    initialMoisture: 64.0,
    finalMoisture: 8.0,
    avgTemperature: 55.8,
    maxTemperature: 60.5,
    avgHumidity: 43.8,
    ssrOnMinutes: 189,
    status: 'success',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h} j ${m} m`;
}

function statusBadge(status: BatchStatus) {
  if (status === 'success')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6ec] px-3 py-1 text-[11px] font-semibold text-[#5d8c54]">
        <CheckCircle2 size={12} /> Berhasil
      </span>
    );
  if (status === 'failed')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecea] px-3 py-1 text-[11px] font-semibold text-[#c0392b]">
        <XCircle size={12} /> Gagal
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef9ec] px-3 py-1 text-[11px] font-semibold text-[#b77c0a]">
      <Clock3 size={12} /> Tidak Selesai
    </span>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

function BatchDetailModal({
  batch,
  onClose,
}: {
  batch: BatchRecord;
  onClose: () => void;
}) {
  const moistureReduction = batch.initialMoisture - batch.finalMoisture;
  const weightLossPct = ((batch.weightLoss / batch.initialWeight) * 100).toFixed(1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3e291d]/30 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[640px] rounded-[28px] border border-[#eadfd5] bg-white shadow-2xl">
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-[#eee3da] px-7 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a27a5c]">
              Detail Batch
            </p>
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#593a27]">
              Batch {batch.id}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-[#765b49] hover:bg-[#f0e8e0]"
            aria-label="Tutup"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-7 py-6">
          {/* Status + date */}
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[13px] text-[#8a6a55]">
              <Calendar size={15} />
              {formatDate(batch.date)} &bull; {batch.startTime} – {batch.endTime}
            </div>
            {statusBadge(batch.status)}
          </div>

          {/* Notes (if any) */}
          {batch.notes && (
            <div className="mb-5 rounded-[14px] border border-[#f5ddd5] bg-[#fff6f3] px-4 py-3 text-[12px] text-[#8b4a3a]">
              ⚠️ {batch.notes}
            </div>
          )}

          {/* Key metrics grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              {
                icon: <Clock3 size={16} />,
                label: 'Durasi',
                value: formatDuration(batch.durationMinutes),
                color: 'text-[#756a8e]',
                bg: 'bg-[#e8e5ef]',
              },
              {
                icon: <Weight size={16} />,
                label: 'Berat Awal',
                value: `${batch.initialWeight} g`,
                color: 'text-[#8b6246]',
                bg: 'bg-[#eee4db]',
              },
              {
                icon: <Weight size={16} />,
                label: 'Berat Akhir',
                value: `${batch.finalWeight} g`,
                color: 'text-[#8b6246]',
                bg: 'bg-[#eee4db]',
              },
              {
                icon: <TrendingDown size={16} />,
                label: 'Penyusutan',
                value: `${batch.weightLoss} g (${weightLossPct}%)`,
                color: 'text-[#5d8c54]',
                bg: 'bg-[#eef6ec]',
              },
              {
                icon: <Droplets size={16} />,
                label: 'Kadar Air Awal',
                value: `${batch.initialMoisture}%`,
                color: 'text-[#4c91c7]',
                bg: 'bg-[#e5eef5]',
              },
              {
                icon: <Droplets size={16} />,
                label: 'Kadar Air Akhir',
                value: `${batch.finalMoisture}%`,
                color: `${batch.finalMoisture <= 8 ? 'text-[#5d8c54]' : 'text-[#c0392b]'}`,
                bg: `${batch.finalMoisture <= 8 ? 'bg-[#eef6ec]' : 'bg-[#fdecea]'}`,
              },
              {
                icon: <TrendingDown size={16} />,
                label: 'Reduksi Kadar Air',
                value: `${moistureReduction.toFixed(1)}%`,
                color: 'text-[#5d8c54]',
                bg: 'bg-[#eef6ec]',
              },
              {
                icon: <Thermometer size={16} />,
                label: 'Suhu Rata-rata',
                value: `${batch.avgTemperature}°C`,
                color: 'text-[#ef7d10]',
                bg: 'bg-[#f9e5cc]',
              },
              {
                icon: <Thermometer size={16} />,
                label: 'Suhu Maksimum',
                value: `${batch.maxTemperature}°C`,
                color: 'text-[#ef7d10]',
                bg: 'bg-[#f9e5cc]',
              },
              {
                icon: <Droplets size={16} />,
                label: 'Kelembapan Rata-rata',
                value: `${batch.avgHumidity}% RH`,
                color: 'text-[#4c91c7]',
                bg: 'bg-[#e5eef5]',
              },
              {
                icon: <Flame size={16} />,
                label: 'SSR Aktif',
                value: formatDuration(batch.ssrOnMinutes),
                color: 'text-[#d94d3f]',
                bg: 'bg-[#fdecea]',
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-[14px] border border-[#eee3da] bg-[#fbf8f4] px-4 py-3"
              >
                <span className={`mt-0.5 shrink-0 ${item.color}`}>{item.icon}</span>
                <div>
                  <p className="text-[10px] text-[#9c8474]">{item.label}</p>
                  <p className="mt-0.5 text-[14px] font-semibold text-[#593a27]">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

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
            className="flex items-center gap-4 rounded-[15px] bg-[#8b6246] px-4 py-3 text-[15px] font-semibold text-white"
          >
            <Clock3 size={20} />
            History
          </a>
          <a
            href="/settings"
            className="flex items-center gap-4 rounded-[15px] px-4 py-3 text-[15px] font-medium text-[#765b49] hover:bg-[#f0e8e0]"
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

// ─── History Page ─────────────────────────────────────────────────────────────

export default function HistoryPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<BatchRecord | null>(null);
  const [filterStatus, setFilterStatus] = useState<BatchStatus | 'all'>('all');
  const [sortDesc, setSortDesc] = useState(true);

  const filtered = BATCH_HISTORY.filter(
    (b) => filterStatus === 'all' || b.status === filterStatus
  ).sort((a, b) =>
    sortDesc
      ? new Date(b.date).getTime() - new Date(a.date).getTime()
      : new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const totalBatches = BATCH_HISTORY.length;
  const successCount = BATCH_HISTORY.filter((b) => b.status === 'success').length;
  const totalWeightLoss = BATCH_HISTORY.reduce((s, b) => s + b.weightLoss, 0);
  const avgFinalMoisture =
    BATCH_HISTORY.filter((b) => b.status === 'success').reduce(
      (s, b) => s + b.finalMoisture,
      0
    ) / successCount;

  return (
    <main className="min-h-screen bg-[#f6f1eb] text-[#593a27]">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      {selectedBatch && (
        <BatchDetailModal
          batch={selectedBatch}
          onClose={() => setSelectedBatch(null)}
        />
      )}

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
            <a
              href="/"
              className="hidden items-center gap-2 text-[13px] text-[#765b49] hover:text-[#593a27] sm:flex"
            >
              <ArrowLeft size={16} />
              Kembali ke Dashboard
            </a>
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
          <div className="mb-6">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#a27a5c]">
              EcoGround
            </p>
            <h1 className="text-[31px] font-semibold tracking-[-0.035em] text-[#593a27] sm:text-[36px]">
              Riwayat Batch Pengeringan
            </h1>
            <p className="mt-1 text-[14px] text-[#927868]">
              Data historis setiap sesi pengeringan ampas kopi per batch
            </p>
          </div>

          {/* Summary stats */}
          <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Total Batch',
                value: `${totalBatches}`,
                sub: 'Sesi pengeringan',
                icon: <Database size={20} />,
                iconClass: 'bg-[#eee4db] text-[#8b6246]',
              },
              {
                label: 'Berhasil',
                value: `${successCount}`,
                sub: `${((successCount / totalBatches) * 100).toFixed(0)}% tingkat keberhasilan`,
                icon: <CheckCircle2 size={20} />,
                iconClass: 'bg-[#eef6ec] text-[#5d8c54]',
              },
              {
                label: 'Total Penyusutan',
                value: `${totalWeightLoss} g`,
                sub: 'Berat air yang diuapkan',
                icon: <TrendingDown size={20} />,
                iconClass: 'bg-[#e5eef5] text-[#4c91c7]',
              },
              {
                label: 'Rata-rata Kadar Air Akhir',
                value: `${avgFinalMoisture.toFixed(1)}%`,
                sub: 'Dari batch berhasil',
                icon: <Droplets size={20} />,
                iconClass: 'bg-[#eee4db] text-[#8b6246]',
              },
            ].map((s, i) => (
              <div
                key={i}
                className="flex items-start gap-4 rounded-[22px] border border-[#eadfd5] bg-white px-5 py-5 shadow-[0_8px_30px_rgba(104,72,48,0.05)]"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${s.iconClass}`}>
                  {s.icon}
                </div>
                <div>
                  <p className="text-[13px] font-medium text-[#8a6a55]">{s.label}</p>
                  <p className="mt-0.5 text-[24px] font-semibold tracking-[-0.03em] text-[#593a27]">
                    {s.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#9b897c]">{s.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Filters & Sort */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#765b49]">
              Filter:
            </div>
            {(['all', 'success', 'failed', 'incomplete'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition-colors ${
                  filterStatus === s
                    ? 'bg-[#8b6246] text-white'
                    : 'border border-[#e8ddd3] bg-white text-[#765b49] hover:bg-[#f0e8e0]'
                }`}
              >
                {s === 'all' ? 'Semua' : s === 'success' ? 'Berhasil' : s === 'failed' ? 'Gagal' : 'Tidak Selesai'}
              </button>
            ))}

            <button
              onClick={() => setSortDesc((p) => !p)}
              className="ml-auto flex items-center gap-1.5 rounded-full border border-[#e8ddd3] bg-white px-4 py-1.5 text-[12px] font-semibold text-[#765b49] hover:bg-[#f0e8e0]"
            >
              <ChevronDown size={14} className={`transition-transform ${sortDesc ? '' : 'rotate-180'}`} />
              {sortDesc ? 'Terbaru' : 'Terlama'}
            </button>
          </div>

          {/* Batch table */}
          <div className="overflow-hidden rounded-[22px] border border-[#eadfd5] bg-white shadow-[0_8px_30px_rgba(104,72,48,0.05)]">
            {/* ── Desktop table ── */}
            <table className="hidden w-full border-collapse text-left sm:table">
              <colgroup>
                <col className="w-[7%]" />
                <col className="w-[17%]" />
                <col className="w-[10%]" />
                <col className="w-[10%]" />
                <col className="w-[10%]" />
                <col className="w-[9%]" />
                <col className="w-[9%]" />
                <col className="w-[10%]" />
                <col className="w-[13%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-[#eee3da] bg-[#fbf8f4]">
                  {['Batch', 'Tanggal & Waktu', 'Berat Awal', 'Berat Akhir', 'Susut', 'MC Awal', 'MC Akhir', 'Durasi', 'Status'].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#9c8474]"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-[14px] text-[#9c8474]">
                      Tidak ada data untuk filter yang dipilih.
                    </td>
                  </tr>
                )}
                {filtered.map((batch, idx) => (
                  <tr
                    key={batch.id}
                    onClick={() => setSelectedBatch(batch)}
                    className={`cursor-pointer transition-colors hover:bg-[#faf5ef] ${
                      idx !== 0 ? 'border-t border-[#eee3da]' : ''
                    }`}
                  >
                    <td className="px-5 py-4 text-[13px] font-bold text-[#8b6246]">
                      {batch.id}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-[13px] font-semibold text-[#593a27]">{formatDate(batch.date)}</p>
                      <p className="text-[11px] text-[#9c8474]">{batch.startTime} – {batch.endTime}</p>
                    </td>
                    <td className="px-5 py-4 text-[13px] text-[#593a27]">{batch.initialWeight} g</td>
                    <td className="px-5 py-4 text-[13px] text-[#593a27]">{batch.finalWeight} g</td>
                    <td className="px-5 py-4 text-[13px] font-semibold text-[#5d8c54]">
                      -{batch.weightLoss} g
                    </td>
                    <td className="px-5 py-4 text-[13px] text-[#593a27]">{batch.initialMoisture}%</td>
                    <td
                      className={`px-5 py-4 text-[13px] font-semibold ${
                        batch.finalMoisture <= 8 ? 'text-[#5d8c54]' : 'text-[#c0392b]'
                      }`}
                    >
                      {batch.finalMoisture}%
                    </td>
                    <td className="px-5 py-4 text-[13px] text-[#593a27]">
                      {formatDuration(batch.durationMinutes)}
                    </td>
                    <td className="px-5 py-4">{statusBadge(batch.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* ── Mobile card list ── */}
            <div className="sm:hidden">
              {filtered.length === 0 && (
                <div className="px-6 py-12 text-center text-[14px] text-[#9c8474]">
                  Tidak ada data untuk filter yang dipilih.
                </div>
              )}
              {filtered.map((batch, idx) => (
                <button
                  key={batch.id}
                  onClick={() => setSelectedBatch(batch)}
                  className={`w-full text-left transition-colors hover:bg-[#faf5ef] ${
                    idx !== 0 ? 'border-t border-[#eee3da]' : ''
                  }`}
                >
                  <div className="flex items-start gap-4 px-5 py-4">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f0e6dc] text-[13px] font-bold text-[#8b6246]">
                      {batch.id}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[#593a27]">{formatDate(batch.date)}</p>
                        {statusBadge(batch.status)}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#9c8474]">
                        {batch.startTime} – {batch.endTime} &bull; {formatDuration(batch.durationMinutes)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-[#765b49]">
                        <span>{batch.initialWeight} g → {batch.finalWeight} g</span>
                        <span>MC: {batch.initialMoisture}% → {batch.finalMoisture}%</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>


          <p className="mt-3 text-center text-[11px] text-[#9c8474]">
            Klik baris untuk melihat detail lengkap batch
          </p>
        </section>
      </div>
    </main>
  );
}
