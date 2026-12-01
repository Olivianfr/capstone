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

TOTAL_SAMPLES = 10
INTERVAL_SEC = 5
DRY_MASS_G = 35.0  # 100g ampas kopi basah dengan kadar air awal ~65%


def main():
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="esp32-simulator-s1")
    client.username_pw_set(HIVEMQ_USER, HIVEMQ_PASS)
    client.tls_set(cert_reqs=ssl.CERT_REQUIRED)

    client.connect(HIVEMQ_HOST, HIVEMQ_PORT, keepalive=60)
    client.loop_start()
    time.sleep(1)

    print(f"=== MULAI UJI SKENARIO 1 ({TOTAL_SAMPLES} Paket / Interval {INTERVAL_SEC} Detik, Sampel 100g) ===")

    try:
        for i in range(1, TOTAL_SAMPLES + 1):
            # Simulasi fase pemanasan awal (0 - 50 detik) untuk 100g ampas kopi basah
            moisture = round(65.0 - (i * 0.08) + random.uniform(-0.03, 0.03), 1)
            weight_g = round(DRY_MASS_G / (1.0 - moisture / 100.0) + random.uniform(-0.1, 0.1), 1)
            temp_ds = round(33.5 + (i * 1.4) + random.uniform(-0.2, 0.2), 1)
            temp_sht = round(30.2 + (i * 0.8) + random.uniform(-0.2, 0.2), 1)
            hum_sht = round(58.0 + (i * 0.6) + random.uniform(-0.3, 0.3), 1)
            adc = int(1420 + ((65.0 - moisture) / 58.0) * 1250 + random.randint(-6, 6))

            payload = {
                "temperature_sht": temp_sht,
                "humidity_sht": hum_sht,
                "temperature_ds18b20": temp_ds,
                "weight_g": weight_g,
                "moisture": moisture,
                "moisture_adc": adc,
                "heater_status": True,
                "blower_status": True,
                "exhaust_status": hum_sht >= 60.0,
            }

            t_send_utc = datetime.now(timezone.utc).strftime("%H:%M:%S.%f")[:-3]
            info = client.publish(MQTT_TOPIC, json.dumps(payload), qos=1)
            info.wait_for_publish()
            print(
                f"[Sampel {i:02d}/{TOTAL_SAMPLES}] UTC: {t_send_utc} | "
                f"Berat: {weight_g}g | MC: {moisture}% | Heater: {temp_ds}°C"
            )

            if i < TOTAL_SAMPLES:
                time.sleep(INTERVAL_SEC)
    finally:
        client.loop_stop()
        client.disconnect()
        print("=== SELESAI UJI SKENARIO 1 ===")


if __name__ == "__main__":
    main()
