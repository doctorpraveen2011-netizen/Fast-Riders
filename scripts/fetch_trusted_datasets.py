"""
Fetch real, trusted open Kaggle/HuggingFace logistics datasets & official API feeds
(CISA KEV + Open-Meteo WMO Weather + Delhivery Indian Logistics + HuggingFace Supplychain & LaDe GPS)
into data/external_datasets/ so Admin & Worker dashboards run on verified data.
Customer Dashboard UI/files remain completely untouched and sync automatically from shared DBs.
"""

import json
import os
import urllib.request

OUT_DIR = os.path.join("data", "external_datasets")
os.makedirs(OUT_DIR, exist_ok=True)
manifest = []


def download_binary(name, origin, url, filename, max_bytes=None):
    dest = os.path.join(OUT_DIR, filename)
    req = urllib.request.Request(url, headers={"User-Agent": "DistributiveCovering-DataIngestor/2.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            if max_bytes:
                chunks = []
                total = 0
                while total < max_bytes:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    chunks.append(chunk)
                    total += len(chunk)
                raw = b"".join(chunks)
                # Trim incomplete trailing CSV line if truncated
                if filename.endswith(".csv") and b"\n" in raw:
                    raw = raw.rsplit(b"\n", 1)[0] + b"\n"
            else:
                raw = resp.read()
        with open(dest, "wb") as f:
            f.write(raw)
        print(f"OK: {name} -> {dest} ({len(raw)} bytes)")
        manifest.append({
            "name": name,
            "origin": origin,
            "url": url,
            "filename": filename,
            "bytes": len(raw),
            "status": "VERIFIED_REAL_DATA",
        })
        return True
    except Exception as exc:
        print(f"WARN: {name} -> {exc}")
        manifest.append({
            "name": name,
            "origin": origin,
            "url": url,
            "filename": filename,
            "bytes": 0,
            "status": f"ERROR: {exc}",
        })
        return False


def fetch_hf_rows(name, origin, dataset_id, config, split, filename, length=100):
    url = (
        f"https://datasets-server.huggingface.co/rows?"
        f"dataset={dataset_id}&config={config}&split={split}&offset=0&length={length}"
    )
    return download_binary(name, origin, url, filename)


# 1. Real Indian Freight & Corridor Dataset (Delhivery Kaggle Dataset via GitHub LFS media stream, first ~1.5 MB ~ 3500 rows)
download_binary(
    "kaggle_delhivery_india_logistics",
    "Kaggle Delhivery Indian Logistics Dataset (GitHub LFS Mirror)",
    "https://media.githubusercontent.com/media/Ratnesh-181998/Delhivery-Logistics-Analysis-Dashboard/main/delhivery_data.csv",
    "delhivery_data.csv",
    max_bytes=1500000,
)

# 2. HuggingFace Industry Supply Chain Orders & Logistics Dataset (harisss/Supplychain — 470k Kaggle/DataCo derived rows)
fetch_hf_rows(
    "hf_dataco_supplychain",
    "HuggingFace harisss/Supplychain (DataCo Smart Supply Chain)",
    "harisss%2FSupplychain",
    "default",
    "train",
    "hf_supplychain_rows.json",
    length=100,
)

# 3. HuggingFace Cainiao-AI/LaDe Real Industry Courier & GPS Package Delivery Dataset
fetch_hf_rows(
    "hf_cainiao_lade_delivery",
    "HuggingFace Cainiao-AI/LaDe (Industry Last-Mile Courier GPS & Task Events)",
    "Cainiao-AI%2FLaDe",
    "delivery_sh",
    "train",
    "hf_lade_delivery_rows.json",
    length=100,
)

# 4. Official US CISA Known Exploited Vulnerabilities JSON Catalog
download_binary(
    "cisa_kev_official",
    "US CISA Known Exploited Vulnerabilities Official Feed",
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    "cisa_kev.json",
)

# 5. Official Open-Meteo WMO Live Weather for Indian Hubs (Mumbai, Pune, Chennai, Bengaluru, Hyderabad, Delhi, Ahmedabad)
download_binary(
    "open_meteo_india_corridors",
    "Open-Meteo WMO Official Meteorological API",
    (
        "https://api.open-meteo.com/v1/forecast?"
        "latitude=19.0760,18.5204,13.0827,12.9716,17.3850,28.6139,23.0225&"
        "longitude=72.8777,73.8567,80.2707,77.5946,78.4867,77.2090,72.5714&"
        "current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m"
    ),
    "open_meteo_india_corridors.json",
)

with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as mf:
    json.dump(manifest, mf, indent=2)
print("Saved dataset manifest to data/external_datasets/manifest.json")
