import json
import os
import ssl
import sys
import time
from datetime import datetime, timezone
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
HIVEMQ_CONTROL_TOPIC = os.getenv("HIVEMQ_CONTROL_TOPIC", "ecoground/control")
TARGET_MOISTURE_MAX = float(os.getenv("TARGET_MOISTURE_MAX", 8.0))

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
    return sensor_data


class BatchTracker:
    """Melacak sesi pengeringan per batch dan menyimpannya ke tabel drying_batches."""

    def __init__(self, db: Client):
        self.db = db
        self.active_batch: dict | None = None
        self._table_missing_warned = False
        self.load_open_batch()

    def _warn_if_table_missing(self, err: Exception) -> bool:
        msg = str(err)
        if "drying_batches" in msg and ("does not exist" in msg or "42P01" in msg or "PGRST205" in msg):
            if not self._table_missing_warned:
                print(
                    "[BATCH WARNING] Tabel 'drying_batches' belum ada di Supabase. "
                    "Jalankan SQL di be/schema_drying_batches.sql lewat Supabase SQL Editor."
                )
                self._table_missing_warned = True
            return True
        return False

    def load_open_batch(self) -> None:
        try:
            res = (
                self.db.table("drying_batches")
                .select("*")
                .eq("status", "running")
                .order("id", desc=True)
                .limit(1)
                .execute()
            )
            if res.data:
                row = res.data[0]
                started_at = datetime.fromisoformat(row["started_at"].replace("Z", "+00:00"))
                self.active_batch = {
                    "id": row["id"],
                    "batch_code": row.get("batch_code") or f"B-{row['id']:03d}",
                    "started_at": started_at,
                    "initial_weight": float(row.get("initial_weight") or 0.0),
                    "initial_moisture": float(row.get("initial_moisture") or 0.0),
                    "sum_temp": float(row.get("avg_temperature") or 0.0),
                    "max_temp": float(row.get("max_temperature") or 0.0),
                    "sum_humidity": float(row.get("avg_humidity") or 0.0),
                    "sample_count": 1 if row.get("avg_temperature") else 0,
                    "ssr_on_seconds": int(row.get("ssr_on_minutes") or 0) * 60,
                    "last_sample_at": datetime.now(timezone.utc),
                    "last_weight": float(row.get("initial_weight") or 0.0),
                    "last_moisture": float(row.get("initial_moisture") or 0.0),
                }
                print(f"[BATCH] Melanjutkan batch aktif: {self.active_batch['batch_code']}")
        except Exception as e:
            if not self._warn_if_table_missing(e):
                print(f"[BATCH WARNING] Gagal memuat batch aktif: {e}")

    def _is_batch_still_running_in_db(self, batch_id: int) -> bool:
        try:
            res = (
                self.db.table("drying_batches")
                .select("status")
                .eq("id", batch_id)
                .limit(1)
                .execute()
            )
            if not res.data:
                return False
            return res.data[0].get("status") == "running"
        except Exception:
            return True

    def start_batch(self, payload: dict) -> None:
        now = datetime.now(timezone.utc)
        initial_weight = float(payload.get("weight_g") or 0.0)
        initial_moisture = float(payload.get("moisture") or 0.0)
        temp_ds = float(payload.get("temperature_ds18b20") or 0.0)
        hum_sht = float(payload.get("humidity_sht") or 0.0)

        insert_data = {
            "started_at": now.isoformat(),
            "initial_weight": round(initial_weight, 1),
            "final_weight": round(initial_weight, 1),
            "weight_loss": 0.0,
            "initial_moisture": round(initial_moisture, 1),
            "final_moisture": round(initial_moisture, 1),
            "avg_temperature": round(temp_ds, 1),
            "max_temperature": round(temp_ds, 1),
            "avg_humidity": round(hum_sht, 1),
            "ssr_on_minutes": 0,
            "target_moisture": TARGET_MOISTURE_MAX,
            "status": "running",
        }
        try:
            res = self.db.table("drying_batches").insert(insert_data).execute()
            if not res.data:
                return
            row = res.data[0]
            batch_id = row["id"]
            batch_code = f"B-{batch_id:03d}"
            self.db.table("drying_batches").update({"batch_code": batch_code}).eq("id", batch_id).execute()

            self.active_batch = {
                "id": batch_id,
                "batch_code": batch_code,
                "started_at": now,
                "initial_weight": initial_weight,
                "initial_moisture": initial_moisture,
                "sum_temp": temp_ds,
                "max_temp": temp_ds,
                "sum_humidity": hum_sht,
                "sample_count": 1,
                "ssr_on_seconds": 0.0,
                "last_sample_at": now,
                "last_weight": initial_weight,
                "last_moisture": initial_moisture,
            }
            print(f"[BATCH START] Memulai {batch_code} (Berat awal: {initial_weight:.1f}g, Kadar air: {initial_moisture:.1f}%)")
        except Exception as e:
            if not self._warn_if_table_missing(e):
                print(f"[BATCH ERROR] Gagal memulai batch baru: {e}")

    def finalize_batch(self, status: str, notes: str | None = None) -> None:
        if not self.active_batch:
            return
        batch = self.active_batch
        now = datetime.now(timezone.utc)
        duration_minutes = max(1, round((now - batch["started_at"]).total_seconds() / 60))
        count = max(1, batch["sample_count"])

        initial_weight = batch["initial_weight"]
        final_weight = batch["last_weight"]
        weight_loss = max(0.0, round(initial_weight - final_weight, 1))
        avg_temp = round(batch["sum_temp"] / count, 1)
        max_temp = round(batch["max_temp"], 1)
        avg_hum = round(batch["sum_humidity"] / count, 1)
        ssr_on_minutes = round(batch["ssr_on_seconds"] / 60)

        update_data = {
            "ended_at": now.isoformat(),
            "duration_minutes": duration_minutes,
            "final_weight": round(final_weight, 1),
            "weight_loss": weight_loss,
            "final_moisture": round(batch["last_moisture"], 1),
            "avg_temperature": avg_temp,
            "max_temperature": max_temp,
            "avg_humidity": avg_hum,
            "ssr_on_minutes": ssr_on_minutes,
            "status": status,
            "notes": notes,
        }
        try:
            self.db.table("drying_batches").update(update_data).eq("id", batch["id"]).execute()
            print(
                f"[BATCH END] {batch['batch_code']} selesai dengan status '{status}' "
                f"(Kadar air akhir: {batch['last_moisture']:.1f}%, Durasi: {duration_minutes} menit)"
            )
        except Exception as e:
            if not self._warn_if_table_missing(e):
                print(f"[BATCH ERROR] Gagal menyimpan akhir batch {batch['batch_code']}: {e}")
        finally:
            self.active_batch = None

    def process_sample(self, mqtt_client: mqtt.Client, payload: dict) -> None:
        moisture = payload.get("moisture")
        is_running = bool(payload.get("heater_status")) or bool(payload.get("blower_status"))
        target_reached = moisture is not None and 0 < float(moisture) <= TARGET_MOISTURE_MAX

        if self.active_batch is None:
            if is_running and not target_reached:
                self.start_batch(payload)
            return

        # Cek apakah batch sudah ditutup manual dari dashboard
        if not self._is_batch_still_running_in_db(self.active_batch["id"]):
            print(f"[BATCH] {self.active_batch['batch_code']} sudah dihentikan dari luar bridge.")
            self.active_batch = None
            return

        now = datetime.now(timezone.utc)
        batch = self.active_batch
        elapsed_since_last = max(0.0, min(60.0, (now - batch["last_sample_at"]).total_seconds()))
        if payload.get("heater_status"):
            batch["ssr_on_seconds"] += elapsed_since_last

        temp_ds = float(payload.get("temperature_ds18b20") or 0.0)
        hum_sht = float(payload.get("humidity_sht") or 0.0)
        batch["sum_temp"] += temp_ds
        batch["max_temp"] = max(batch["max_temp"], temp_ds)
        batch["sum_humidity"] += hum_sht
        batch["sample_count"] += 1
        batch["last_sample_at"] = now
        batch["last_weight"] = float(payload.get("weight_g") or batch["last_weight"])
        if moisture is not None:
            batch["last_moisture"] = float(moisture)

        if target_reached:
            self.finalize_batch(status="success", notes=None)
            stop_cmd = json.dumps({"command": "STOP", "reason": "target_reached"})
            mqtt_client.publish(HIVEMQ_CONTROL_TOPIC, stop_cmd, qos=1)
            print(f"[CONTROL] Target kadar air <= {TARGET_MOISTURE_MAX}% tercapai. Mengirim STOP ke {HIVEMQ_CONTROL_TOPIC}")
        elif not is_running:
            self.finalize_batch(
                status="incomplete",
                notes=f"Proses dihentikan sebelum target kadar air (≤ {TARGET_MOISTURE_MAX:.0f}%) tercapai.",
            )

    def handle_control_stop(self, reason: str | None = None) -> None:
        if not self.active_batch:
            return
        if not self._is_batch_still_running_in_db(self.active_batch["id"]):
            self.active_batch = None
            return
        final_mc = self.active_batch["last_moisture"]
        if 0 < final_mc <= TARGET_MOISTURE_MAX:
            self.finalize_batch(status="success", notes=None)
        else:
            note = reason or f"Proses dihentikan manual sebelum target kadar air (≤ {TARGET_MOISTURE_MAX:.0f}%) tercapai."
            self.finalize_batch(status="incomplete", notes=note)


batch_tracker = BatchTracker(supabase)


def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print(f"[MQTT] Berhasil terhubung ke HiveMQ Broker ({HIVEMQ_HOST}:{HIVEMQ_PORT})")
        client.subscribe(HIVEMQ_TOPIC)
        client.subscribe(HIVEMQ_CONTROL_TOPIC)
        print(f"[MQTT] Mendengarkan topik: {HIVEMQ_TOPIC} & {HIVEMQ_CONTROL_TOPIC}")
    else:
        print(f"[MQTT] Gagal terhubung ke broker, reason code: {reason_code}")


def on_disconnect(client, userdata, disconnect_flags, reason_code, properties=None):
    print(f"[MQTT] Terputus dari broker (code: {reason_code}). Mencoba rekoneksi...")


def on_message(client, userdata, msg):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        raw_payload = msg.payload.decode("utf-8")
        data = json.loads(raw_payload)

        if msg.topic == HIVEMQ_CONTROL_TOPIC:
            if str(data.get("command", "")).upper() == "STOP":
                print(f"\n[{timestamp}] [CONTROL STOP] Diterima di {msg.topic}: {raw_payload}")
                batch_tracker.handle_control_stop(data.get("notes"))
            return

        print(f"\n[{timestamp}] [INCOMING MQTT] Topik: {msg.topic}")
        print(f"Data Mentah: {raw_payload}")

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

        # Lacak sesi batch & simpan otomatis ke drying_batches saat selesai/berhenti
        batch_tracker.process_sample(client, db_payload)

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
        client.loop_forever()
    except KeyboardInterrupt:
        print("\n[STOP] Service dihentikan oleh user.")
        client.disconnect()


if __name__ == "__main__":
    main()
