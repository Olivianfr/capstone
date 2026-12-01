/*
 * ==============================================================================
 * ECOGROUND - SMART DRYING CHAMBER (CAPSTONE E-03)
 * ESP32 FIRMWARE: HYBRID WIFI (DEFAULT HOTSPOT + AUTOPORTAL CAPTIVE FALLBACK)
 * ==============================================================================
 * Library yang dibutuhkan (Install lewat Arduino IDE -> Manage Libraries):
 * 1. "PubSubClient" by Nick O'Leary
 * 2. "WiFiManager" by tzapu (v2.0.17 atau versi terbaru)
 * ==============================================================================
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <WiFiManager.h> // Library Web Portal Otomatis

// ─── 1. DEFAULT WIFI / HOTSPOT UTAMA (ALTERNATIF 1) ──────────────────────────
// Jika hotspot ini nyala, ESP32 akan LANGSUNG nyambung tanpa buka portal web
const char* DEFAULT_SSID = "liv's"; // Ganti dengan nama Hotspot HP kamu
const char* DEFAULT_PASS = "oliviaaa";         // Ganti dengan password Hotspot HP kamu

// ─── 2. NAMA HOTSPOT CADANGAN UNTUK SETUP PORTAL (ALTERNATIF 3) ───────────────
// Jika Hotspot HP di atas mati/tidak ketemu, ESP32 akan memancarkan WiFi ini
const char* PORTAL_AP_NAME = "EcoGround-Setup";
const char* PORTAL_AP_PASS = "ecoground123";    // Minimal 8 karakter

// ─── 3. KONFIGURASI HIVEMQ CLOUD ──────────────────────────────────────────────
const char* MQTT_SERVER   = "ee48cb7bd06e47e9830621b5e5b92fc1.s1.eu.hivemq.cloud";
const int   MQTT_PORT     = 8883;                  // Port TLS HiveMQ Cloud
const char* MQTT_USER     = "capstone_E03";
const char* MQTT_PASS     = "Capstonenorevisi03";
const char* MQTT_TOPIC    = "ecoground/sensors";
const char* MQTT_CONTROL_TOPIC = "ecoground/control";
const float TARGET_MOISTURE_MAX = 8.0; // Target kadar air akhir 5-8%

// ─── 4. INTERVAL PENGIRIMAN DATA & STATUS PROSES ──────────────────────────────
const unsigned long SEND_INTERVAL_MS = 5000; // Kirim data tiap 5 detik
unsigned long lastSendTime = 0;
bool isDryingActive = true; // Set false otomatis saat target tercapai atau perintah STOP

WiFiClientSecure espClient;
PubSubClient client(espClient);

// ─── 5. HYBRID SMART WIFI CONNECTION ──────────────────────────────────────────
void setupSmartWiFi() {
  Serial.println("\n[WIFI] Mencoba koneksi ke Default Hotspot / WiFi tersimpan...");
  
  WiFi.mode(WIFI_STA);

  // 1. Coba konek ke Default Hotspot HP terlebih dahulu (timeout 10 detik)
  WiFi.begin(DEFAULT_SSID, DEFAULT_PASS);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  // 2. Jika Hotspot HP aktif -> Berhasil!
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WIFI] Sukses terhubung ke Default Hotspot!");
    Serial.print("[WIFI] IP Address: ");
    Serial.println(WiFi.localIP());
    return;
  }

  // 3. Jika Hotspot HP MATI / TIDAK DITEMUKAN -> Buka Captive Portal Web di HP!
  Serial.println("\n[WIFI] Hotspot utama tidak ditemukan.");
  Serial.println("[WIFI] Mengaktifkan Web Captive Portal untuk memilih WiFi lain...");
  Serial.println("[WIFI] Hubungkan HP kamu ke WiFi: " + String(PORTAL_AP_NAME));
  Serial.println("[WIFI] Password: " + String(PORTAL_AP_PASS));

  WiFiManager wm;
  // Timeout portal 3 menit (180 detik). Jika tidak diapa-apain, ESP32 akan reboot
  wm.setConfigPortalTimeout(180);

  // Menjalankan portal web otomatis
  bool res = wm.autoConnect(PORTAL_AP_NAME, PORTAL_AP_PASS);

  if (!res) {
    Serial.println("[WIFI] Gagal terhubung atau portal timeout. Me-restart ESP32...");
    delay(2000);
    ESP.restart();
  } else {
    Serial.println("\n[WIFI] Berhasil terhubung ke WiFi baru via Web Portal!");
    Serial.print("[WIFI] IP Address: ");
    Serial.println(WiFi.localIP());
  }
}

// ─── 6. REKONEKSI MQTT (ANTI-PUTUS) ───────────────────────────────────────────
void reconnectMQTT() {
  while (!client.connected()) {
    if (WiFi.status() != WL_CONNECTED) {
      setupSmartWiFi();
    }

    Serial.print("[MQTT] Menghubungkan ke HiveMQ Cloud...");
    String clientId = "ESP32-EcoGround-" + String((uint32_t)ESP.getEfuseMac(), HEX);

    if (client.connect(clientId.c_str(), MQTT_USER, MQTT_PASS)) {
      Serial.println(" BERHASIL!");
      client.subscribe(MQTT_CONTROL_TOPIC);
      Serial.print("[MQTT] Siap mengirim data ke topik: ");
      Serial.println(MQTT_TOPIC);
    } else {
      Serial.print(" GAGAL, rc=");
      Serial.print(client.state());
      Serial.println(" -> Mencoba lagi dalam 3 detik...");
      delay(3000);
    }
  }
}

// ─── CALLBACK PERINTAH KONTROL MQTT ───────────────────────────────────────────
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) {
    msg += (char)payload[i];
  }
  Serial.print("[MQTT CONTROL] Pesan diterima: ");
  Serial.println(msg);

  if (String(topic) == MQTT_CONTROL_TOPIC) {
    if (msg.indexOf("STOP") >= 0) {
      isDryingActive = false;
      Serial.println("[CONTROL] Proses pengeringan dihentikan (STOP).");
    } else if (msg.indexOf("START") >= 0) {
      isDryingActive = true;
      Serial.println("[CONTROL] Proses pengeringan dimulai kembali (START).");
    }
  }
}

// ─── 7. SETUP ARDUINO ─────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n==========================================");
  Serial.println(" ECOGROUND ESP32 - SMART DRYING CHAMBER");
  Serial.println("==========================================");

  // Bypass verifikasi CA agar hemat RAM
  espClient.setInsecure();

  client.setServer(MQTT_SERVER, MQTT_PORT);
  client.setCallback(mqttCallback);
  client.setBufferSize(512); // Buffer aman untuk JSON panjang
  client.setKeepAlive(60);   // Keep-alive 60 detik

  setupSmartWiFi();
  reconnectMQTT();
}

// ─── 8. LOOP UTAMA (NON-BLOCKING) ─────────────────────────────────────────────
void loop() {
  if (!client.connected()) {
    reconnectMQTT();
  }
  client.loop();

  unsigned long currentMillis = millis();
  if (currentMillis - lastSendTime >= SEND_INTERVAL_MS) {
    lastSendTime = currentMillis;

    /*
     * -------------------------------------------------------------
     * BACA DATA SENSOR FISIK ASLI:
     * Ganti nilai dummy ini dengan pembacaan sensor sebenarnya.
     * -------------------------------------------------------------
     */
    float temp_sht = 31.8;
    float hum_sht = 59.4;
    float temp_ds = 49.2;
    float weight = 95.0;
    int adc = 2030;
    float moisture = 36.5;

    // Auto-stop ketika kadar air sudah mencapai target (<= 8%)
    if (isDryingActive && moisture > 0 && moisture <= TARGET_MOISTURE_MAX) {
      isDryingActive = false;
      Serial.println("[AUTO-STOP] Target kadar air (<= 8%) tercapai. Mematikan aktuator...");
    }

    bool heater = isDryingActive;
    bool blower = isDryingActive;
    bool exhaust = false;

    // Susun String JSON sesuai tabel drying_logs di Supabase
    String json = "{";
    json += "\"temperature_sht\":" + String(temp_sht, 1) + ",";
    json += "\"humidity_sht\":" + String(hum_sht, 1) + ",";
    json += "\"temperature_ds18b20\":" + String(temp_ds, 1) + ",";
    json += "\"weight_g\":" + String(weight, 1) + ",";
    json += "\"moisture\":" + String(moisture, 1) + ",";
    json += "\"moisture_adc\":" + String(adc) + ",";
    json += "\"heater_status\":" + String(heater ? "true" : "false") + ",";
    json += "\"blower_status\":" + String(blower ? "true" : "false") + ",";
    json += "\"exhaust_status\":" + String(exhaust ? "true" : "false");
    json += "}";

    Serial.print("[PUBLISH] Mengirim data: ");
    Serial.println(json);

    boolean sent = client.publish(MQTT_TOPIC, json.c_str());
    if (sent) {
      Serial.println("[PUBLISH] Sukses terkirim ke HiveMQ!");
    } else {
      Serial.println("[PUBLISH] Gagal kirim! Cek koneksi.");
    }
  }
}
