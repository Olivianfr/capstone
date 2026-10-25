import json
import os
import ssl
import sys
import time
from datetime import datetime
from dotenv import load_dotenv
import paho.mqtt.client as mqtt
from supabase import create_client, Client

# Load environment variables
load_dotenv()

HIVEMQ_HOST = os.getenv("HIVEMQ_HOST")
HIVEMQ_PORT = int(os.getenv("HIVEMQ_PORT", 8883))
HIVEMQ_USER = os.getenv("HIVEMQ_USER")
HIVEMQ_PASS = os.getenv("HIVEMQ_PASS")
HIVEMQ_TOPIC = os.getenv("HIVEMQ_TOPIC", "ecoground/sensors")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not all([HIVEMQ_HOST, HIVEMQ_USER, HIVEMQ_PASS, SUPABASE_URL, SUPABASE_KEY]):
    print("[ERROR] Environment variable belum lengkap. Cek file .env!")
    sys.exit(1)

# Inisialisasi Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
print(f"[INIT] Supabase Client terhubung ke {SUPABASE_URL}")


def run_ml_inference(sensor_data: dict) -> dict:
    """
    SLOT MACHINE LEARNING:
    Nanti teman ML kamu bisa load model (contoh: joblib.load('model.pkl'))
    dan panggil model.predict(...) di fungsi ini.
    """
    # Jika sensor belum kirim moisture terkalibrasi, atau ingin di-override ML:
    # Contoh implementasi nanti:
    # features = [[sensor_data.get('temperature_sht'), sensor_data.get('humidity_sht'), ...]]
    # sensor_data['moisture'] = float(model.predict(features)[0])
    return sensor_data


def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print(f"[MQTT] Berhasil terhubung ke HiveMQ Broker ({HIVEMQ_HOST}:{HIVEMQ_PORT})")
        client.subscribe(HIVEMQ_TOPIC)
        print(f"[MQTT] Mendengarkan topik: {HIVEMQ_TOPIC}")
    else:
        print(f"[MQTT] Gagal terhubung ke broker, reason code: {reason_code}")


def on_disconnect(client, userdata, disconnect_flags, reason_code, properties=None):
    print(f"[MQTT] Terputus dari broker (code: {reason_code}). Mencoba rekoneksi...")


def on_message(client, userdata, msg):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        raw_payload = msg.payload.decode("utf-8")
        print(f"\n[{timestamp}] [INCOMING MQTT] Topik: {msg.topic}")
        print(f"Data Mentah: {raw_payload}")

        data = json.loads(raw_payload)

        # Jalankan inferensi Machine Learning jika tersedia
        data = run_ml_inference(data)

        # Siapkan payload yang sesuai dengan kolom tabel drying_logs di Supabase
        db_payload = {
            "temperature_sht": float(data.get("temperature_sht", 0.0)),
            "humidity_sht": float(data.get("humidity_sht", 0.0)),
            "temperature_ds18b20": float(data.get("temperature_ds18b20", 0.0)),
            "weight_g": float(data.get("weight_g", 0.0)),
            "moisture": float(data.get("moisture", 0.0)) if data.get("moisture") is not None else None,
            "moisture_adc": int(data.get("moisture_adc", 0)) if data.get("moisture_adc") is not None else None,
            "heater_status": bool(data.get("heater_status", False)),
            "blower_status": bool(data.get("blower_status", False)),
            "exhaust_status": bool(data.get("exhaust_status", False)),
        }

        # Simpan ke tabel drying_logs Supabase
        res = supabase.table("drying_logs").insert(db_payload).execute()
        if res.data:
            inserted_id = res.data[0].get("id")
            print(f"[{timestamp}] [SUPABASE SUCCESS] Data berhasil disimpan! Record ID: {inserted_id}")
        else:
            print(f"[{timestamp}] [SUPABASE WARNING] Data terkirim tanpa return ID: {res}")

    except json.JSONDecodeError:
        print(f"[{timestamp}] [ERROR] Pesan bukan JSON yang valid: {msg.payload}")
    except Exception as e:
        print(f"[{timestamp}] [ERROR] Gagal memproses pesan: {e}")


def main():
    print("=" * 60)
    print(" ECOGROUND - HIVEMQ TO SUPABASE BRIDGE SERVICE")
    print("=" * 60)

    # Inisialisasi MQTT Client (Paho v2 API)
    client_id = f"ecoground-bridge-{int(time.time())}"
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=client_id)
    client.username_pw_set(HIVEMQ_USER, HIVEMQ_PASS)

    # Setup TLS (Wajib untuk HiveMQ Cloud port 8883)
    client.tls_set(cert_reqs=ssl.CERT_REQUIRED)

    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.on_message = on_message

    print(f"[CONNECTING] Menghubungkan ke HiveMQ Cloud ({HIVEMQ_HOST})...")
    client.connect(HIVEMQ_HOST, HIVEMQ_PORT, keepalive=60)

    try:
        # Loop forever (blocking)
        client.loop_forever()
    except KeyboardInterrupt:
        print("\n[STOP] Service dihentikan oleh user.")
        client.disconnect()


if __name__ == "__main__":
    main()
