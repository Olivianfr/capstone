export type DryingLog = {
    id?: number;
    created_at?: string;
    temperature_ds18b20: number; // Suhu Pemanas (°C)
    temperature_sht: number;     // Suhu Lingkungan / Ruang (°C)
    humidity_sht: number;        // Kelembapan Ruang (% RH)
    weight_g: number;            // Berat Ampas Kopi (gram)
    moisture?: number | null;    // Kadar air (%)
    moisture_adc?: number | null;// Raw ADC sensor kapasitif
    heater_status: boolean;      // Status SSR Pemanas (ON/OFF)
    blower_status: boolean;      // Status Kipas Blower (ON/OFF)
    exhaust_status: boolean;     // Status Kipas Exhaust (ON/OFF)

    // Derived / Computed metrics (Dihitung di frontend atau oleh ML)
    penyusutan?: number;          // Persentase penyusutan berat (%)
    progress?: number;            // Progress pengeringan menuju target (%)
    estimasi_menit?: number;      // Estimasi sisa waktu pengeringan (menit)
};

export type BatchStatus = 'running' | 'success' | 'incomplete' | 'failed';

export type DryingBatch = {
    id: number;
    batch_code: string | null;
    started_at: string;
    ended_at: string | null;
    duration_minutes: number;
    initial_weight: number;
    final_weight: number;
    weight_loss: number;
    initial_moisture: number;
    final_moisture: number;
    avg_temperature: number;
    max_temperature: number;
    avg_humidity: number;
    ssr_on_minutes: number;
    target_moisture: number;
    status: BatchStatus;
    notes?: string | null;
    created_at?: string;
};
