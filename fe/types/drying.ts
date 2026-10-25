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