#!/usr/bin/env python3
"""Fetch any Quran.com API v4 translation into miras-quran Surah YAML files.

Examples:
    python3 scripts/fetch_quran_com_translation.py --id 77 --lang tr --author diyanet
    python3 scripts/fetch_quran_com_translation.py --id 52 --lang tr --author elmalili
    python3 scripts/fetch_quran_com_translation.py --id 45 --lang ru --author kuliev --surahs 1-114
"""

from __future__ import annotations

import argparse
import html
import json
import re
import time
import urllib.request
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
CORE_DIR = REPO_ROOT / "src" / "data" / "core"
TRANSLATIONS_ROOT = REPO_ROOT / "src" / "data" / "translations"
API_BASE = "https://api.quran.com/api/v4"

SUP_TAG_RE = re.compile(r"<sup\b[^>]*>.*?</sup>", re.IGNORECASE | re.DOTALL)
HTML_TAG_RE = re.compile(r"<[^>]+>")


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "miras-quran/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def parse_surah_range(spec: str) -> list[int]:
    surahs: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        if "-" in part:
            start_s, end_s = part.split("-", 1)
            surahs.update(range(int(start_s), int(end_s) + 1))
        elif part:
            surahs.add(int(part))
    return sorted(s for s in surahs if 1 <= s <= 114)


def clean_translation_text(raw: str) -> str:
    text = SUP_TAG_RE.sub("", raw)
    text = HTML_TAG_RE.sub("", text)
    text = html.unescape(text)
    return re.sub(r"\s{2,}", " ", text).strip()


def core_filename_for(surah_id: int) -> str | None:
    prefix = f"{surah_id:03d}-"
    for p in sorted(CORE_DIR.glob("*.yaml")):
        if p.name.startswith(prefix):
            return p.name
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch a Quran.com API v4 translation into Surah YAMLs")
    parser.add_argument("--id", type=int, required=True, dest="translation_id", help="Quran.com translation resource ID")
    parser.add_argument("--lang", required=True, help="Language code directory (e.g. tr, ru, ua, uz)")
    parser.add_argument("--author", required=True, help="Author slug directory (e.g. diyanet, elmalili, kuliev)")
    parser.add_argument("--surahs", default="1-114", help="Surah range/list to fetch (default: 1-114)")
    parser.add_argument("--overwrite", action="store_true", help="Overwrite existing YAML files")
    parser.add_argument("--delay", type=float, default=0.2, help="Delay in seconds between API requests")
    args = parser.parse_args()

    out_dir = TRANSLATIONS_ROOT / args.lang / args.author
    out_dir.mkdir(parents=True, exist_ok=True)
    surah_ids = parse_surah_range(args.surahs)

    written = 0
    for sid in surah_ids:
        fname = core_filename_for(sid)
        if not fname:
            print(f"Skipping Surah {sid}: no matching core file in {CORE_DIR}")
            continue

        out_path = out_dir / fname
        if out_path.exists() and not args.overwrite:
            continue

        url = f"{API_BASE}/quran/translations/{args.translation_id}?chapter_number={sid}"
        data = fetch_json(url)
        entries = data.get("translations") or []
        if not entries:
            print(f"Warning: no translations returned for Surah {sid}")
            continue

        lines = [
            f"surah_id: {sid}",
            f"language: {args.lang}",
            f"author: {args.author}",
            "verses:",
        ]
        for vnum, entry in enumerate(entries, 1):
            clean = clean_translation_text(entry.get("text", ""))
            lines.append(f"  - verse: {vnum}")
            lines.append("    segments:")
            lines.append(f"      - text: {json.dumps(clean, ensure_ascii=False)}")
            lines.append("        cid: 0")

        out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        written += 1
        print(f"Wrote {out_path.relative_to(REPO_ROOT)} ({len(entries)} verses)")
        if args.delay > 0:
            time.sleep(args.delay)

    print(
        f"Done: wrote {written} surah file(s) to {out_dir.relative_to(REPO_ROOT)}.\n"
        "Run `python3 scripts/generate_translation_availability.py` to refresh translationAvailability.json."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
