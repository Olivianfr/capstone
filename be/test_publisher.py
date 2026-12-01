import os
import json
import ssl
import time
import random
from datetime import datetime, timezone
from dotenv import load_dotenv
import paho.mqtt.client as mqtt

load_dotenv()

HIVEMQ_HOST = os.getenv("HIVEMQ_HOST") or os.getenv("MQTT_BROKER")
HIVEMQ_PORT = int(os.getenv("HIVEMQ_PORT") or 8883)
HIVEMQ_USER = os.getenv("HIVEMQ_USER") or os.getenv("MQTT_USER")
HIVEMQ_PASS = os.getenv("HIVEMQ_PASS") or os.getenv("MQTT_PASS")
MQTT_TOPIC = os.getenv("HIVEMQ_TOPIC", "ecoground/sensors")

if HIVEMQ_HOST:
    HIVEMQ_HOST = HIVEMQ_HOST.replace("mqtts://", "").replace("ssl://", "").split(":")[0].strip()

TOTAL_SAMPLES = 120     # Maksimal 120 paket x 5 detik = 10 menit
INTERVAL_SEC = 5
DRY_MASS_G = 35.0       # Berat kering absolut dari 100g ampas kopi (MC awal 65%)
INITIAL_MC = 65.0
TARGET_MC = 8.0         # Target kadar air akhir 5-8%


def main():
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="esp32-simulator-s2")
    client.username_pw_set(HIVEMQ_USER, HIVEMQ_PASS)
    client.tls_set(cert_reqs=ssl.CERT_REQUIRED)

    client.connect(HIVEMQ_HOST, HIVEMQ_PORT, keepalive=60)
    client.loop_start()
    time.sleep(1)

    t_start_wib = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    t_start_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    print(f"=== MULAI UJI SKENARIO 2 (Simulasi Pengeringan 100g Sampel) ===")
    print(f"Waktu Mulai | WIB: {t_start_wib} | UTC: {t_start_utc}\n")

    sent_count = 0
    heater_on = True
    temp_ds = 34.0

    try:
        for i in range(1, TOTAL_SAMPLES + 1):
            progress = min(1.0, i / 110.0)
            moisture = round(max(6.8, INITIAL_MC - (INITIAL_MC - 6.8) * progress + random.uniform(-0.1, 0.1)), 1)
            target_reached = moisture <= TARGET_MC

            # Berat mengikuti persamaan kadar air basis basah: W = W_dry / (1 - MC)
            weight_g = round(DRY_MASS_G / (1.0 - moisture / 100.0) + random.uniform(-0.15, 0.15), 1)
            adc = int(1420 + ((INITIAL_MC - moisture) / 58.0) * 1250 + random.randint(-8, 8))

            # Simulasi kontrol histeresis SSR heater di sekitar setpoint 60°C
            if target_reached:
                heater_on = False
            elif temp_ds >= 61.2:
                heater_on = False
            elif temp_ds <= 58.8:
                heater_on = True

            if heater_on:
                temp_ds = round(min(61.5, temp_ds + random.uniform(1.8, 2.8)), 1)
            else:
                temp_ds = round(max(35.0, temp_ds - random.uniform(0.6, 1.2)), 1)

            temp_sht = round(32.0 + 23.0 * min(1.0, i / 15.0) + random.uniform(-0.4, 0.4), 1)
            hum_sht = round(max(34.0, 68.0 - 32.0 * progress + random.uniform(-0.6, 0.6)), 1)
            exhaust_on = (hum_sht > 45.0) and not target_reached

            payload = {
                "temperature_sht": temp_sht,
                "humidity_sht": hum_sht,
                "temperature_ds18b20": temp_ds,
                "weight_g": weight_g,
                "moisture": moisture,
                "moisture_adc": adc,
                "heater_status": heater_on and not target_reached,
                "blower_status": not target_reached,
                "exhaust_status": exhaust_on,
            }

            info = client.publish(MQTT_TOPIC, json.dumps(payload), qos=1)
            info.wait_for_publish()
            sent_count += 1

            if i % 10 == 0 or i == 1 or target_reached:
                now_wib = datetime.now().strftime("%H:%M:%S")
                print(
                    f"[{now_wib}] Sampel {i:03d} | Berat: {weight_g}g | MC: {moisture}% | "
                    f"DS18B20: {temp_ds}°C | RH: {hum_sht}%"
                )

            if target_reached:
                print("\n[SIMULATOR] Target kadar air <= 8.0% tercapai! Alat otomatis berhenti.")
                break

            if i < TOTAL_SAMPLES:
                time.sleep(INTERVAL_SEC)

    finally:
        t_end_wib = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        t_end_utc = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
        client.loop_stop()
        client.disconnect()
        print("\n=== SELESAI UJI SKENARIO 2 ===")
        print(f"Waktu Selesai | WIB: {t_end_wib} | UTC: {t_end_utc}")
        print(f"Total Paket Terkirim: {sent_count}")


if __name__ == "__main__":
    main()
