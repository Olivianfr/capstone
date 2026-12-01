import argparse
import os
import sys
from datetime import datetime
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
TARGET_MOISTURE_MAX = float(os.getenv("TARGET_MOISTURE_MAX", 8.0))
SESSION_GAP_SECONDS = 300  # Jeda > 5 menit dianggap batch baru

if not SUPABASE_URL or not SUPABASE_KEY:
    print("[ERROR] SUPABASE_URL / SUPABASE_KEY belum diatur di .env")
    sys.exit(1)

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


def parse_ts(ts_str: str) -> datetime:
    return datetime.fromisoformat(ts_str.replace("Z", "+00:00"))


def fetch_all_logs(db: Client) -> list[dict]:
    """Ambil seluruh baris drying_logs secara berurutan (pagination per 1000 baris)."""
    rows: list[dict] = []
    page_size = 1000
    offset = 0

    while True:
        res = (
            db.table("drying_logs")
            .select("*")
            .order("created_at", desc=False)
            .range(offset, offset + page_size - 1)
            .execute()
        )
        batch = res.data or []
        rows.extend(batch)
        if len(batch) < page_size:
            break
        offset += page_size

    return rows


def group_into_sessions(logs: list[dict], gap_seconds: int) -> list[list[dict]]:
    """Kelompokkan log menjadi sesi/batch berdasarkan jarak waktu antar data."""
    if not logs:
        return []

    sessions: list[list[dict]] = []
    current_session: list[dict] = [logs[0]]
    prev_ts = parse_ts(logs[0]["created_at"])

    for row in logs[1:]:
        curr_ts = parse_ts(row["created_at"])
        gap = (curr_ts - prev_ts).total_seconds()
        if gap > gap_seconds:
            sessions.append(current_session)
            current_session = [row]
        else:
            current_session.append(row)
        prev_ts = curr_ts

    sessions.append(current_session)
    return sessions


def summarize_session(session: list[dict]) -> dict:
    first = session[0]
    last = session[-1]
    started_at = parse_ts(first["created_at"])
    ended_at = parse_ts(last["created_at"])

    duration_minutes = max(1, round((ended_at - started_at).total_seconds() / 60))
    initial_weight = float(first.get("weight_g") or 0.0)
    final_weight = float(last.get("weight_g") or 0.0)
    weight_loss = max(0.0, round(initial_weight - final_weight, 1))

    initial_moisture = float(first.get("moisture") or 0.0)
    final_moisture = float(last.get("moisture") or 0.0)

    temps = [float(r.get("temperature_ds18b20") or 0.0) for r in session]
    hums = [float(r.get("humidity_sht") or 0.0) for r in session]
    avg_temp = round(sum(temps) / len(temps), 1)
    max_temp = round(max(temps), 1)
    avg_hum = round(sum(hums) / len(hums), 1)

    ssr_on_seconds = 0.0
    prev_t = started_at
    for row in session:
        curr_t = parse_ts(row["created_at"])
        dt = max(0.0, min(60.0, (curr_t - prev_t).total_seconds()))
        if row.get("heater_status"):
            ssr_on_seconds += dt if dt > 0 else 5.0
        prev_t = curr_t

    ssr_on_minutes = round(ssr_on_seconds / 60)

    if 0 < final_moisture <= TARGET_MOISTURE_MAX:
        status = "success"
        notes = None
    else:
        status = "incomplete"
        notes = f"Diimpor dari drying_logs ({len(session)} sampel) — target kadar air (≤ {TARGET_MOISTURE_MAX:.0f}%) belum tercapai."

    return {
        "started_at": started_at.isoformat(),
        "ended_at": ended_at.isoformat(),
        "duration_minutes": duration_minutes,
        "initial_weight": round(initial_weight, 1),
        "final_weight": round(final_weight, 1),
        "weight_loss": weight_loss,
        "initial_moisture": round(initial_moisture, 1),
        "final_moisture": round(final_moisture, 1),
        "avg_temperature": avg_temp,
        "max_temperature": max_temp,
        "avg_humidity": avg_hum,
        "ssr_on_minutes": ssr_on_minutes,
        "target_moisture": TARGET_MOISTURE_MAX,
        "status": status,
        "notes": notes,
    }


def main():
    parser = argparse.ArgumentParser(description="Backfill drying_batches dari drying_logs")
    parser.add_argument("--dry-run", action="store_true", help="Tampilkan hasil pengelompokan tanpa menyimpan ke DB")
    parser.add_argument("--gap", type=int, default=SESSION_GAP_SECONDS, help="Jeda antar sesi dalam detik (default: 300)")
    parser.add_argument("--min-samples", type=int, default=2, help="Minimal jumlah sampel per sesi (default: 2)")
    args = parser.parse_args()

    print("[BACKFILL] Mengambil data dari tabel drying_logs...")
    logs = fetch_all_logs(supabase)
    print(f"[BACKFILL] Total baris ditemukan: {len(logs)}")

    sessions = [s for s in group_into_sessions(logs, args.gap) if len(s) >= args.min_samples]
    print(f"[BACKFILL] Total sesi terdeteksi (min {args.min_samples} sampel, jeda > {args.gap}s): {len(sessions)}\n")

    existing_res = supabase.table("drying_batches").select("started_at").execute()
    existing_starts = {parse_ts(r["started_at"]).isoformat() for r in (existing_res.data or [])}

    inserted = 0
    skipped = 0
    for idx, session in enumerate(sessions, start=1):
        summary = summarize_session(session)
        start_iso = summary["started_at"]
        print(
            f"  Sesi #{idx:02d} | {start_iso[:19]} | {len(session):3d} sampel | "
            f"{summary['initial_weight']}g -> {summary['final_weight']}g | "
            f"MC: {summary['initial_moisture']}% -> {summary['final_moisture']}% | "
            f"Status: {summary['status']}"
        )

        if args.dry_run:
            continue

        if start_iso in existing_starts:
            skipped += 1
            continue

        res = supabase.table("drying_batches").insert(summary).execute()
        if res.data:
            row_id = res.data[0]["id"]
            batch_code = f"B-{row_id:03d}"
            supabase.table("drying_batches").update({"batch_code": batch_code}).eq("id", row_id).execute()
            inserted += 1

    if args.dry_run:
        print("\n[DRY-RUN] Selesai. Jalankan tanpa --dry-run untuk menyimpan ke drying_batches.")
    else:
        print(f"\n[BACKFILL SELESAI] {inserted} batch ditambahkan, {skipped} batch dilewati (sudah ada).")


if __name__ == "__main__":
    main()
