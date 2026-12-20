#!/usr/bin/env python3
"""Bygger en ny version av DAY Glass Carousel för uppdatering via GitHub.

    python3 tools/release.py "Vad som är nytt" "En sak till"

Läser versionen ur day-glass-carousel.php, packar tillägget som dist/day-glass-carousel-VERSION.zip
(med mappen "day-glass-carousel" i roten) och skriver dist/update.json. När det pushas
till main hittar sajten den nya versionen inom sex timmar, eller direkt via
länken "Sök efter uppdatering" i tilläggslistan.
"""
import datetime
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
REPO = "daystudioab/day-glass-carousel"
SLUG = "day-glass-carousel"
INCLUDE = ["day-glass-carousel.php", "README.md", "includes", "assets"]

header = (ROOT / "day-glass-carousel.php").read_text(encoding="utf-8")
version = re.search(r"^\s*\*\s*Version:\s*([0-9.]+)", header, re.M).group(1)
if f"define( 'DGC_VERSION', '{version}' );" not in header:
    sys.exit(f"DGC_VERSION stämmer inte med Version-raden ({version}) i day-glass-carousel.php.")

files = []
for name in INCLUDE:
    path = ROOT / name
    files += [path] if path.is_file() else sorted(f for f in path.rglob("*") if f.is_file())

DIST.mkdir(exist_ok=True)
zip_path = DIST / f"{SLUG}-{version}.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for f in files:
        if f.name.startswith(".") or "__pycache__" in f.parts:
            continue
        info = zipfile.ZipInfo(f"{SLUG}/{f.relative_to(ROOT).as_posix()}", (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        zf.writestr(info, f.read_bytes())

meta = {
    "version": version,
    # Versionen i filnamnet gör att cachar aldrig serverar en gammal zip.
    "package": f"https://raw.githubusercontent.com/{REPO}/main/dist/{zip_path.name}",
    "sha256": hashlib.sha256(zip_path.read_bytes()).hexdigest(),
    "requires": "6.0",
    "requires_php": "7.4",
    "date": datetime.date.today().isoformat(),
    "changes": sys.argv[1:],
}
# Senaste versionen även under ett fast namn, för den som installerar för hand.
(DIST / f"{SLUG}.zip").write_bytes(zip_path.read_bytes())
(DIST / "update.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"DAY Glass Carousel {version}: dist/{zip_path.name}, dist/{SLUG}.zip och dist/update.json klara.")
