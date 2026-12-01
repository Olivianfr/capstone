'use client';

import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Database,
  Droplets,
  Flame,
  Gauge,
  Home,
  Menu,
  Settings,
  Thermometer,
  UserCircle2,
  Weight,
  Wifi,
  Wind,
  Fan,
  X,
} from 'lucide-react';
import LogoutButton from '../components/LogoutButton';
import { useEffect, useMemo, useState } from 'react';
import { DryingLog } from '../types/drying';
import { createClient } from '@/lib/supabase/client';

type SensorCardProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  meta: string;
  iconClass: string;
};

function SensorCard({
  icon,
  label,
  value,
  unit,
  meta,
  iconClass,
}: SensorCardProps) {
  return (
    <div className="rounded-[22px] border border-[#eadfd5] bg-white px-5 py-5 shadow-[0_8px_30px_rgba(104,72,48,0.05)]">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${iconClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[#8a6a55]">{label}</p>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-[29px] font-semibold tracking-[-0.03em] text-[#593a27]">
              {value}
            </span>
            {unit ? (
              <span className="text-[15px] font-medium text-[#8a6a55]">
                {unit}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-[12px] text-[#9b897c]">{meta}</p>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('Menghubungkan...');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Real-time sensor state connected directly to Supabase
  const [data, setData] = useState<DryingLog>({
    temperature_ds18b20: 0,
    weight_g: 0,
    humidity_sht: 0,
    temperature_sht: 0,
    moisture: 0,
    moisture_adc: 0,
    heater_status: false,
    blower_status: false,
    exhaust_status: false,
  });

  const moistureStart = 65.0;
  const targetMoistureMax = 8.0;

  // Kadar air riil (dari sensor/ML jika ada, atau fallback)
  const moisture = useMemo(() => {
    if (data.moisture !== undefined && data.moisture !== null && Number(data.moisture) > 0) {
      return +Number(data.moisture).toFixed(1);
    }
    // Jika belum ada nilai moisture di database, tampilkan estimasi 65.0%
    return 65.0;
  }, [data.moisture]);

  // Progress pengeringan menuju target (65% -> 8%)
  const progressToTarget = useMemo(() => {
    const raw = ((moistureStart - moisture) / (moistureStart - targetMoistureMax)) * 100;
    return Math.min(100, Math.max(0, +raw.toFixed(1)));
  }, [moisture]);

  const remainingToTarget = Math.max(0, +(moisture - targetMoistureMax).toFixed(1));

  // Elapsed time (target proses 3.5 jam / 210 menit)
  const elapsedMinutes = useMemo(() => {
    if (data.estimasi_menit !== undefined && data.estimasi_menit !== null && data.estimasi_menit > 0) {
      return Math.max(0, 210 - data.estimasi_menit);
    }
    return Math.round((progressToTarget / 100) * 210);
  }, [data.estimasi_menit, progressToTarget]);

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  const elapsedMins = elapsedMinutes % 60;

  // Penyusutan berat dari bobot awal (default referensi batch 100g, atau dari batch aktif)
  const [initialWeightRef, setInitialWeightRef] = useState(100.0);
  const weightLoss = Math.max(0, +(initialWeightRef - (data.weight_g || 0)).toFixed(1));

  // Koneksi Supabase Realtime
  useEffect(() => {
    const supabase = createClient();

    // 1. Initial Fetch: Ambil data log pengeringan terakhir dari database
    const fetchLatestData = async () => {
      try {
        const { data: latest, error } = await supabase
          .from('drying_logs')
          .select('*')
          .order('id', { ascending: false })
          .limit(1)
          .single();

        const { data: activeBatch } = await supabase
          .from('drying_batches')
          .select('initial_weight')
          .eq('status', 'running')
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (activeBatch?.initial_weight && Number(activeBatch.initial_weight) > 0) {
          setInitialWeightRef(Number(activeBatch.initial_weight));
        }

        if (latest && !error) {
          setData(latest);
          if (latest.created_at) {
            const dt = new Date(latest.created_at);
            setLastUpdated(
              new Intl.DateTimeFormat('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              }).format(dt)
            );
          }
        }
      } catch (err) {
        console.error('Error fetching latest drying log:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLatestData();

    // 2. Realtime Subscription: Dengarkan setiap kali ada baris baru di drying_logs
    const channel = supabase
      .channel('realtime_drying_logs')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'drying_logs' },
        (payload) => {
          const newRow = payload.new as DryingLog;
          setData(newRow);
          if (newRow.created_at) {
            const dt = new Date(newRow.created_at);
            setLastUpdated(
              new Intl.DateTimeFormat('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              }).format(dt)
            );
          }
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const today = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <main className="min-h-screen bg-[#f6f1eb] text-[#593a27]">
      {/* Mobile backdrop */}
      {sidebarOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-[#3e291d]/25 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-[#eadfd5] bg-[#fbf8f4] transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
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
            className="flex items-center gap-4 rounded-[15px] bg-[#8b6246] px-4 py-3 text-[15px] font-semibold text-white"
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

      {/* Main app shell */}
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
            <div className="hidden items-center gap-2 text-[13px] sm:flex">
              <span
                className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-[#66a261] animate-pulse' : 'bg-[#e28434]'
                  }`}
              />
              <span className={isConnected ? 'text-[#6e8d68] font-medium' : 'text-[#a27a5c]'}>
                {isConnected ? 'Realtime Connected' : 'Connecting to DB...'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              className="rounded-xl p-2 text-[#765b49] hover:bg-[#f0e8e0]"
              aria-label="Notifications"
            >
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
          <div className="mb-6 flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
            <div>
              <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#a27a5c]">
                EcoGround
              </p>
              <h1 className="text-[31px] font-semibold tracking-[-0.035em] text-[#593a27] sm:text-[36px]">
                Smart Drying Chamber
              </h1>
              <p className="mt-1 text-[14px] text-[#927868]">
                Monitor and optimize the drying process of spent coffee grounds
              </p>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-full border border-[#e8ddd3] bg-white px-4 py-2.5 text-[12px] text-[#765b49] shadow-sm">
              {/* <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f0e6dc]">
                  <Database size={14} className="text-[#8b6246]" />
                </span>
                <span className="font-semibold">Group E-03 / C-251</span>
              </div> */}
              <div className="h-5 w-px bg-[#e4d9d0]" />
              <div className="flex items-center gap-2">
                <CalendarDays size={15} />
                <span>{today}</span>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <span>•</span>
                <span>{lastUpdated}</span>
              </div>
            </div>
          </div>

          {/* Summary cards — desktop only (sm+) */}
          <div className="hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
            <SensorCard
              icon={<Droplets size={22} />}
              label="Current Moisture"
              value={moisture.toFixed(1)}
              unit="%"
              meta="Target 5–8%"
              iconClass="bg-[#eee4db] text-[#8b6246]"
            />
            <SensorCard
              icon={<Thermometer size={23} />}
              label="Heater Temp"
              value={data.temperature_ds18b20 ? data.temperature_ds18b20.toFixed(1) : '0.0'}
              unit="°C"
              meta="Setpoint ~60°C"
              iconClass="bg-[#f9e5cc] text-[#ef7d10]"
            />
            <SensorCard
              icon={<Droplets size={22} />}
              label="Chamber Humidity"
              value={data.humidity_sht ? data.humidity_sht.toFixed(1) : '0.0'}
              unit="%"
              meta="Setpoint ~45%"
              iconClass="bg-[#e5eef5] text-[#4c91c7]"
            />
            <SensorCard
              icon={<Clock3 size={22} />}
              label="Elapsed Time"
              value={`${elapsedHours} h ${elapsedMins} m`}
              meta="Target process 3–4 h"
              iconClass="bg-[#e8e5ef] text-[#756a8e]"
            />
          </div>

          {/* Drying Chamber Status */}
          <div className="mt-4">
            <section className="relative overflow-hidden rounded-[25px] border border-[#eadfd5] bg-white p-6 shadow-[0_10px_35px_rgba(104,72,48,0.05)] lg:p-7">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1e8e0] text-[#8b6246]">
                    <Gauge size={21} />
                  </div>
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#593a27]">
                      Drying Chamber Status
                    </h2>
                    <p className="text-[12px] text-[#9c8474]">
                      Proses pengeringan &amp; pembacaan sensor real-time
                    </p>
                  </div>
                </div>
                <div className="flex w-fit items-center gap-2 rounded-full bg-[#eef6ec] px-3 py-1.5 text-[12px] font-semibold text-[#5d8c54]">
                  <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-[#68a960] animate-pulse' : 'bg-amber-500'}`} />
                  {isConnected ? 'Live Supabase' : 'Standby'}
                </div>
              </div>

              {/* Content Grid */}
              <div className="mt-8 flex flex-col gap-10 xl:flex-row xl:items-center xl:justify-between">

                {/* LEFT: Circular Progress Bar */}
                <div className="flex flex-1 flex-col items-center justify-center">
                  <div className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[320px] sm:w-[320px]">
                    <div className="absolute inset-0 rounded-full border-[22px] border-[#ece6e1]" />
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(#8b6246 ${progressToTarget}%, #ece6e1 ${progressToTarget}% 100%)`,
                        WebkitMask:
                          'radial-gradient(farthest-side, transparent calc(100% - 22px), #000 calc(100% - 21px))',
                        mask: 'radial-gradient(farthest-side, transparent calc(100% - 22px), #000 calc(100% - 21px))',
                      }}
                      aria-hidden="true"
                    />
                    <div className="relative z-10 flex h-[210px] w-[210px] flex-col items-center justify-center rounded-full bg-[#fffdfb] text-center shadow-[0_8px_35px_rgba(104,72,48,0.08)] sm:h-[240px] sm:w-[240px]">
                      <p className="text-[12px] font-medium text-[#907969]">Current Moisture</p>
                      <div className="mt-1 flex items-end gap-1">
                        <span className="text-[55px] font-semibold leading-none tracking-[-0.05em] text-[#593a27] sm:text-[65px]">
                          {moisture.toFixed(1)}
                        </span>
                        <span className="mb-2 text-[18px] font-medium text-[#896f5d]">%</span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5 rounded-full bg-[#eef6ec] px-3 py-1.5 text-[11px] font-semibold text-[#5f8d59]">
                        <CheckCircle2 size={13} />
                        Target 5–8%
                      </div>
                    </div>
                  </div>

                  {/* Linear Progress */}
                  <div className="mt-6 w-full max-w-[320px]">
                    <div className="mb-2 flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[#876e5e]">Progress to target</span>
                      <span className="font-semibold text-[#6b8e61]">
                        {progressToTarget.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#e7ded7]">
                      <div
                        className="h-full rounded-full bg-[#8b6246] transition-all duration-500"
                        style={{ width: `${progressToTarget}%` }}
                      />
                    </div>
                  </div>

                  {/* Mobile-only 2x2 summary grid */}
                  <div className="mt-5 grid w-full max-w-[320px] grid-cols-2 gap-2.5 sm:hidden">
                    <div className="rounded-[14px] border border-[#eadfd5] bg-white px-3 py-3 shadow-sm">
                      <p className="text-[10px] font-medium text-[#8a6a55]">Moisture</p>
                      <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#593a27]">
                        {moisture.toFixed(1)}<span className="text-[12px] font-medium text-[#8a6a55]"> %</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9b897c]">Target 5–8%</p>
                    </div>
                    <div className="rounded-[14px] border border-[#eadfd5] bg-white px-3 py-3 shadow-sm">
                      <p className="text-[10px] font-medium text-[#8a6a55]">Heater Temp</p>
                      <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#593a27]">
                        {data.temperature_ds18b20 ? data.temperature_ds18b20.toFixed(1) : '0.0'}<span className="text-[12px] font-medium text-[#8a6a55]"> °C</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9b897c]">Setpoint 60°C</p>
                    </div>
                    <div className="rounded-[14px] border border-[#eadfd5] bg-white px-3 py-3 shadow-sm">
                      <p className="text-[10px] font-medium text-[#8a6a55]">Humidity</p>
                      <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#593a27]">
                        {data.humidity_sht ? data.humidity_sht.toFixed(1) : '0.0'}<span className="text-[12px] font-medium text-[#8a6a55]"> %</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9b897c]">Setpoint 45%</p>
                    </div>
                    <div className="rounded-[14px] border border-[#eadfd5] bg-white px-3 py-3 shadow-sm">
                      <p className="text-[10px] font-medium text-[#8a6a55]">Elapsed Time</p>
                      <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-[#593a27]">
                        {elapsedHours}h {elapsedMins}m
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9b897c]">Target 3–4 h</p>
                    </div>
                  </div>
                </div>

                {/* RIGHT: Real-time Sensor Readings & Actuators */}
                <div className="w-full shrink-0 rounded-[22px] border border-[#eee3da] bg-[#fbf8f4] p-5 sm:p-7 xl:w-[500px]">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#593a27]">Real-time Sensors &amp; Actuators</h3>
                      <p className="text-[11px] text-[#9c8474]">Pembacaan telemetri dari drying chamber</p>
                    </div>
                    <Wifi size={18} className={isConnected ? "text-[#5d8c54]" : "text-[#8b6246] opacity-40"} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
                    {/* SHT31 */}
                    <div className="rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-center gap-2 text-[#8b6246]">
                        <Thermometer size={15} />
                        <span className="text-[11px] font-bold">SHT31</span>
                      </div>
                      <p className="mt-2 text-[20px] font-semibold text-[#593a27]">
                        {data.temperature_sht ? data.temperature_sht.toFixed(1) : '0.0'}°C
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8e7665]">
                        {data.humidity_sht ? data.humidity_sht.toFixed(1) : '0.0'}% RH
                      </p>
                    </div>

                    {/* DS18B20 */}
                    <div className="rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-center gap-2 text-[#ef7d10]">
                        <Thermometer size={15} />
                        <span className="text-[11px] font-bold">DS18B20</span>
                      </div>
                      <p className="mt-2 text-[20px] font-semibold text-[#593a27]">
                        {data.temperature_ds18b20 ? data.temperature_ds18b20.toFixed(1) : '0.0'}°C
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8e7665]">Heater Zone</p>
                    </div>

                    {/* Capacitive Moisture */}
                    <div className="rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-center gap-2 text-[#4c91c7]">
                        <Droplets size={15} />
                        <span className="text-[11px] font-bold">Capacitive</span>
                      </div>
                      <p className="mt-2 text-[20px] font-semibold text-[#593a27]">
                        {moisture.toFixed(1)}%
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8e7665]">
                        ADC: {data.moisture_adc ?? '-'}
                      </p>
                    </div>

                    {/* Load Cell */}
                    <div className="rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-center gap-2 text-[#8b6246]">
                        <Weight size={15} />
                        <span className="text-[11px] font-bold">Load Cell</span>
                      </div>
                      <p className="mt-2 text-[20px] font-semibold text-[#593a27]">
                        {data.weight_g ? data.weight_g.toFixed(0) : '0'} g
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8e7665]">Weight</p>
                    </div>

                    {/* SSR Heater */}
                    <div className="col-span-2 flex items-center justify-between rounded-[16px] border border-[#e8ded5] bg-white px-5 py-3.5 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff0e1] text-[#d94d3f]">
                          <Flame size={18} />
                        </div>
                        <div>
                          <p className="text-[12px] font-bold text-[#593a27]">SSR HEATER</p>
                          <p className="text-[11px] text-[#8e7665]">Pemanas Chamber</p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-4 py-1 text-[13px] font-bold ${data.heater_status
                          ? 'bg-[#fff0e1] text-[#d94d3f]'
                          : 'bg-[#f0e8e0] text-[#8e7665]'
                          }`}
                      >
                        {data.heater_status ? 'ON' : 'OFF'}
                      </span>
                    </div>

                    {/* Blower Fan & Exhaust Fan Grid */}
                    <div className="flex items-center justify-between rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm">
                      <div className="flex items-center gap-2 text-[#2e7d32]">
                        <Wind size={16} />
                        <span className="text-[11px] font-bold text-[#593a27]">BLOWER</span>
                      </div>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${data.blower_status
                          ? 'bg-[#eef6ec] text-[#2e7d32]'
                          : 'bg-[#f0e8e0] text-[#8e7665]'
                          }`}
                      >
                        {data.blower_status ? 'ON' : 'OFF'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-[16px] border border-[#e8ded5] bg-white px-4 py-3 shadow-sm">
                      <div className="flex items-center gap-2 text-[#5c6bc0]">
                        <Fan size={16} />
                        <span className="text-[11px] font-bold text-[#593a27]">EXHAUST</span>
                      </div>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${data.exhaust_status
                          ? 'bg-[#ede7f6] text-[#5c6bc0]'
                          : 'bg-[#f0e8e0] text-[#8e7665]'
                          }`}
                      >
                        {data.exhaust_status ? 'ON' : 'OFF'}
                      </span>
                    </div>

                  </div>
                </div>
              </div>

              {/* Bottom Summary Boxes */}
              <div className="mt-8 grid gap-3 border-t border-[#eee3da] pt-6 sm:grid-cols-3">
                <div className="rounded-xl bg-[#fbf8f4] px-4 py-3">
                  <p className="text-[11px] text-[#9b8678]">Penyusutan Berat</p>
                  <p className="mt-1 text-[18px] font-semibold text-[#593a27]">
                    {weightLoss.toFixed(1)} g ({((weightLoss / initialWeightRef) * 100).toFixed(1)}%)
                  </p>
                </div>
                <div className="rounded-xl bg-[#fbf8f4] px-4 py-3">
                  <p className="text-[11px] text-[#9b8678]">Remaining Moisture</p>
                  <p className="mt-1 text-[18px] font-semibold text-[#593a27]">
                    {remainingToTarget.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#fbf8f4] px-4 py-3">
                  <p className="text-[11px] text-[#9b8678]">Status Proses</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-[#5f8d59]">
                    <CheckCircle2 size={16} />
                    {moisture <= 8
                      ? 'Target Tercapai'
                      : data.heater_status || data.blower_status
                      ? 'Sedang Mengeringkan'
                      : 'Siaga / Berhenti'}
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Footer status */}
          <section className="mt-4 flex flex-col gap-3 rounded-[20px] border border-[#e7dacc] bg-[#fbf8f4] px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8b6246] text-white">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-[#684833]">System Connected via Supabase Realtime</p>
              <p className="text-[11px] text-[#9a8272]">
                Data sensor dan status aktuator diperbarui secara instan saat data telemetri masuk.
              </p>
            </div>
            <div className="ml-auto hidden items-center gap-2 text-[11px] text-[#8b7666] sm:flex">
              <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-[#68a960] animate-pulse' : 'bg-gray-400'}`} />
              Terakhir update: {lastUpdated}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}