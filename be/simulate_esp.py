import json
import os
import ssl
import sys
import time
from dotenv import load_dotenv
import paho.mqtt.client as mqtt

load_dotenv()

HIVEMQ_HOST = os.getenv("HIVEMQ_HOST")
HIVEMQ_PORT = int(os.getenv("HIVEMQ_PORT", 8883))
HIVEMQ_USER = os.getenv("HIVEMQ_USER")
HIVEMQ_PASS = os.getenv("HIVEMQ_PASS")
HIVEMQ_TOPIC = os.getenv("HIVEMQ_TOPIC", "ecoground/sensors")

def main():
    print("[SIMULATOR] Menyiapkan simulasi pengiriman data ESP32 ke HiveMQ...")
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"esp32-sim-{int(time.time())}")
    client.username_pw_set(HIVEMQ_USER, HIVEMQ_PASS)
    client.tls_set(cert_reqs=ssl.CERT_REQUIRED)

    client.connect(HIVEMQ_HOST, HIVEMQ_PORT, keepalive=60)
    client.loop_start()
    time.sleep(1)

    # Contoh payload telemetri ESP32
    test_payload = {
        "temperature_sht": 32.4,
        "humidity_sht": 58.6,
        "temperature_ds18b20": 48.5,
        "weight_g": 475.0,
        "moisture": 38.0,
        "moisture_adc": 2050,
        "heater_status": True,
        "blower_status": True,
        "exhaust_status": False
    }

    payload_str = json.dumps(test_payload)
    print(f"[SIMULATOR] Mengirim payload ke topik '{HIVEMQ_TOPIC}':\n{payload_str}")

    info = client.publish(HIVEMQ_TOPIC, payload_str, qos=1)
    info.wait_for_publish()

    if info.is_published():
        print("[SIMULATOR] SUKSES! Pesan berhasil terkirim ke HiveMQ Cloud!")
    else:
        print("[SIMULATOR] Gagal mengirim pesan ke HiveMQ!")

    time.sleep(1)
    client.loop_stop()
    client.disconnect()

if __name__ == "__main__":
    main()
