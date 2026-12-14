#!/usr/bin/env python3
"""Generate frontend data index files from src/data/{core,translations}:

  - src/data/translationAvailability.json (surah_id -> sorted list of "lang-author")
  - src/data/surahIndex.json (114-surah metadata index for lazy-loading core YAMLs)
"""

from __future__ import annotations

import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from common import (
    AVAILABILITY_PATH,
    SURAH_INDEX_PATH,
    TRANSLATIONS_ROOT,
    load_core_metadata,
    write_json,
)


def build_translation_availability() -> dict[str, list[str]]:
    availability: dict[str, list[str]] = {str(i): [] for i in range(1, 115)}

    if not TRANSLATIONS_ROOT.exists():
        print(f"Directory {TRANSLATIONS_ROOT} does not exist.")
        return availability

    for lang_dir in sorted(TRANSLATIONS_ROOT.iterdir()):
        if not lang_dir.is_dir():
            continue
        for author_dir in sorted(lang_dir.iterdir()):
            if not author_dir.is_dir():
                continue
            key = f"{lang_dir.name}-{author_dir.name}"
            for yaml_file in sorted(author_dir.glob("*.yaml")):
                try:
                    surah_id = str(int(yaml_file.name.split("-", 1)[0]))
                except ValueError:
                    print(f"Skipping invalid filename: {yaml_file.name}")
                    continue
                bucket = availability.setdefault(surah_id, [])
                if key not in bucket:
                    bucket.append(key)

    for bucket in availability.values():
        bucket.sort()

    return availability


def build_surah_index() -> list[dict[str, object]]:
    core_meta = load_core_metadata()
    return [
        {
            "id": sid,
            "title": core_meta[sid]["title"],
            "english": core_meta[sid]["english"],
            "type": core_meta[sid]["type"],
            "verses": core_meta[sid]["verses_count"],
            "file": core_meta[sid]["file"],
        }
        for sid in range(1, 115)
    ]


def main() -> None:
    availability = build_translation_availability()
    write_json(AVAILABILITY_PATH, availability)
    print(f"Generated {AVAILABILITY_PATH}")

    surah_index = build_surah_index()
    write_json(SURAH_INDEX_PATH, surah_index)
    print(f"Generated {SURAH_INDEX_PATH}")


if __name__ == "__main__":
    main()
