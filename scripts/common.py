#!/usr/bin/env python3
"""Shared paths, YAML/JSON I/O, commentary parsing, and API helpers for miras-quran scripts."""

from __future__ import annotations

import json
import re
import textwrap
import time
import urllib.request
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Repository Paths
# ---------------------------------------------------------------------------

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent

DATA_DIR = REPO_ROOT / "src" / "data"
CORE_DIR = DATA_DIR / "core"
TRANSLATIONS_ROOT = DATA_DIR / "translations"
CRH_YAML_DIR = TRANSLATIONS_ROOT / "crh" / "dizen-qurtnezir"
MERGED_META_PATH = TRANSLATIONS_ROOT / "crh" / "dizen-qurtnezir-merged-ranges.json"
GLOSSARY_PATH = DATA_DIR / "glossary" / "crh-quranic-glossary.json"
AVAILABILITY_PATH = DATA_DIR / "translationAvailability.json"
SURAH_INDEX_PATH = DATA_DIR / "surahIndex.json"

TRANSLATIONS_DOCS_DIR = REPO_ROOT / "translations"
PDF_PATH = TRANSLATIONS_DOCS_DIR / "quran-crh-dizen-qurtnezir.pdf"
CYR_MD_PATH = TRANSLATIONS_DOCS_DIR / "quran-crh-dizen-qurtnezir.md"
LAT_MD_PATH = TRANSLATIONS_DOCS_DIR / "quran-crh-dizen-qurtnezir-lat.md"

EXPORTS_DIR = REPO_ROOT / "exports" / "quran-com"

API_BASE = "https://api.quran.com/api/v4"

# ---------------------------------------------------------------------------
# Commentary & Cross-Reference Patterns (mirrors src/utils/commentary.js)
# ---------------------------------------------------------------------------

CROSS_REF_RE = re.compile(r"^\[[\d,\-\s]+ayet(?:ine|lerine)\s+baq\.\]$", re.IGNORECASE)

LIST_MARKER_AT_CLOSE_RE = re.compile(
    r"(?:"
    r"(?:^\s*|[:;!?]\s+|[»\"”]\.?\s+|[^\W\d_]{2,}\.\s+)[1-9]"
    r"|"
    r"(?:^\s*|[:;!?]\s+|[»\"”]\.?\s+|[^\W\d_]{2,}[.,]\s+)[abvgdeабвгде]"
    r")\)$",
    re.IGNORECASE | re.UNICODE,
)
AFTER_LIST_MARKER_RE = re.compile(r"^(?:\.\s+\S|\s+\S)")
_SHORT_LIST_FOLLOW_RE = re.compile(r"(?:[:;.!?]\s+|[»\"”]\.?\s+)[bvgd2бвгд]\)", re.IGNORECASE)
_SHORT_LIST_MARKERS = frozenset(
    ("a", "b", "v", "g", "d", "e", "а", "б", "в", "г", "д", "е", "1", "2", "3")
)


def is_list_marker_close(text: str, open_idx: int, close_idx: int) -> bool:
    """Return True if ')' at close_idx closes an internal list marker (e.g. 'a).', '1)') rather than outer '('."""
    if close_idx <= open_idx + 3 and text[open_idx + 1 : close_idx].strip().lower() in _SHORT_LIST_MARKERS:
        return bool(_SHORT_LIST_FOLLOW_RE.search(text[close_idx + 1 :]))
    prefix = text[open_idx + 1 : close_idx + 1]
    suffix = text[close_idx + 1 :]
    return bool(LIST_MARKER_AT_CLOSE_RE.search(prefix) and AFTER_LIST_MARKER_RE.match(suffix))


def find_matching_paren(text: str, open_idx: int) -> int:
    """Return the index immediately after the matching ')' for '(' at open_idx, or -1 if unbalanced."""
    depth = 1
    close_idx = open_idx + 1
    n = len(text)
    while close_idx < n and depth > 0:
        ch = text[close_idx]
        if ch == "(":
            depth += 1
        elif ch == ")" and not is_list_marker_close(text, open_idx, close_idx):
            depth -= 1
        close_idx += 1
    return close_idx if depth == 0 else -1


# ---------------------------------------------------------------------------
# JSON I/O Helpers
# ---------------------------------------------------------------------------


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Any, *, indent: int = 2) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# Core Metadata & Fast YAML Readers / Writers
# ---------------------------------------------------------------------------

NEEDS_YAML_BLOCK_RE = re.compile(r"(?:^[\[\{\"'!&*|>%@`?\-]|:\s|\s#|['\":]$)")
_YAML_BOOL_KEYWORDS = frozenset(("true", "false", "null", "yes", "no", "on", "off"))


def load_core_metadata(core_dir: Path = CORE_DIR) -> dict[int, dict[str, Any]]:
    """Load metadata for all 114 core surahs from src/data/core/*.yaml."""
    meta: dict[int, dict[str, Any]] = {}
    for p in sorted(core_dir.glob("*.yaml")):
        txt = p.read_text(encoding="utf-8")
        sid = int(re.search(r"^id:\s*(\d+)", txt, re.M).group(1))
        title = re.search(r'^title:\s*"?([^"\n]+)"?', txt, re.M).group(1).strip()
        english = re.search(r'^english:\s*"?([^"\n]+)"?', txt, re.M).group(1).strip()
        rev_type = re.search(r"^type:\s*(\S+)", txt, re.M).group(1).strip()
        total = int(re.search(r"^total_verses:\s*(\d+)", txt, re.M).group(1))
        meta[sid] = {
            "id": sid,
            "title": title,
            "english": english,
            "type": rev_type,
            "revelation_place": "makkah" if rev_type.lower().startswith("mak") else "madinah",
            "verses_count": total,
            "file": p.name,
        }
    assert len(meta) == 114, f"Expected 114 core surahs in {core_dir}, found {len(meta)}"
    return meta


def parse_core_yaml_cids(yaml_path: Path) -> tuple[int, int, list[tuple[int, list[int]]]]:
    """Fast parser returning (surah_id, declared_total, [(verse_num, [cid, ...]), ...]) for a core YAML."""
    txt = yaml_path.read_text(encoding="utf-8")
    m_id = re.search(r"^(?:id|surah_id):\s*(\d+)", txt, re.M)
    if not m_id:
        raise ValueError(f"Missing id/surah_id in {yaml_path}")
    sid = int(m_id.group(1))
    m_tot = re.search(r"^total_verses:\s*(\d+)", txt, re.M)
    declared_total = int(m_tot.group(1)) if m_tot else -1

    verses_out: list[tuple[int, list[int]]] = []
    for block in txt.split("\n  - verse: ")[1:]:
        lines = block.splitlines()
        vnum = int(lines[0].strip())
        # Extract CIDs from `ar:` section before `ar-lat:`
        ar_part = block.split("\n      ar-lat:")[0]
        cids = [int(x) for x in re.findall(r"^\s*cid:\s*(\d+)", ar_part, re.M)]
        verses_out.append((vnum, cids))

    return sid, declared_total, verses_out


def read_translation_yaml(yaml_path: Path) -> tuple[int, list[dict[str, Any]]]:
    """Fast line-based reader for translation YAML files (50x faster than pure-Python SafeLoader).

    Returns (surah_id, [{"verse": int, "segments": [{"text": str, "cid": int}, ...], ...}, ...]).
    """
    txt = yaml_path.read_text(encoding="utf-8")
    m_id = re.search(r"^(?:id|surah_id):\s*(\d+)", txt, re.M)
    if not m_id:
        raise ValueError(f"Missing id/surah_id in {yaml_path}")
    sid = int(m_id.group(1))

    verses: list[dict[str, Any]] = []
    for block in txt.split("\n  - verse: ")[1:]:
        lines = block.splitlines()
        vnum = int(lines[0].strip())
        vdict: dict[str, Any] = {"verse": vnum, "segments": []}
        idx = 1
        while idx < len(lines):
            ln = lines[idx]
            m_merged = re.match(r'^\s*merged_into:\s*"?([^"\n]+)"?\s*$', ln)
            if m_merged:
                vdict["merged_into"] = m_merged.group(1).strip()
                idx += 1
                continue
            if re.match(r"^\s*-\s+text:\s*>[+-]?\s*$", ln):
                idx += 1
                chunk = []
                while idx < len(lines) and (
                    (lines[idx].startswith("        ") and not lines[idx].lstrip().startswith("cid:"))
                    or not lines[idx].strip()
                ):
                    if lines[idx].strip():
                        chunk.append(lines[idx].strip())
                    idx += 1
                seg_text = " ".join(chunk)
                cid_val = 0
                if idx < len(lines) and lines[idx].lstrip().startswith("cid:"):
                    cid_val = int(lines[idx].split(":", 1)[1].strip())
                    idx += 1
                vdict["segments"].append({"text": seg_text, "cid": cid_val})
            else:
                m_in = re.match(r"^\s*-\s+text:\s*(.+)$", ln)
                if m_in:
                    raw_val = m_in.group(1).strip()
                    if (raw_val.startswith('"') and raw_val.endswith('"')) or (
                        raw_val.startswith("'") and raw_val.endswith("'")
                    ):
                        raw_val = raw_val[1:-1]
                    cid_val = 0
                    if idx + 1 < len(lines) and lines[idx + 1].lstrip().startswith("cid:"):
                        cid_val = int(lines[idx + 1].split(":", 1)[1].strip())
                        idx += 2
                    else:
                        idx += 1
                    vdict["segments"].append({"text": raw_val, "cid": cid_val})
                else:
                    idx += 1
        verses.append(vdict)
    return sid, verses


def format_folded_yaml_segment(text: str, cid: int = 0, *, width: int = 80, chomp: str = "") -> list[str]:
    """Serialize a segment as a folded YAML block scalar."""
    wrapped = textwrap.wrap(
        text,
        width=width,
        break_long_words=False,
        break_on_hyphens=False,
    )
    lines = [f"      - text: >{chomp}"]
    for wln in wrapped:
        lines.append(f"          {wln}")
    lines.append(f"        cid: {cid}")
    return lines


def format_segment_yaml(seg_text: str, cid: int) -> list[str]:
    """Serialize a segment into clean YAML matching repository conventions and fast/full parsers."""
    t = seg_text.strip()
    if re.match(r"^[+-]?\d", t):
        escaped = t.replace("\\", "\\\\").replace('"', '\\"')
        return [f'      - text: "{escaped}"', f"        cid: {cid}"]
    if len(t) <= 74 and not NEEDS_YAML_BLOCK_RE.search(t) and t.lower() not in _YAML_BOOL_KEYWORDS:
        return [f"      - text: {t}", f"        cid: {cid}"]
    return format_folded_yaml_segment(t, cid, width=84, chomp="-")


# ---------------------------------------------------------------------------
# Quran.com API v4 HTTP Helper
# ---------------------------------------------------------------------------


def fetch_json(
    url: str,
    *,
    retries: int = 3,
    timeout: int = 30,
    user_agent: str = "miras-quran/1.0",
) -> dict[str, Any]:
    """Fetch JSON from an HTTP endpoint with simple linear backoff retries."""
    for attempt in range(max(1, retries)):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": user_agent})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception:
            if attempt >= retries - 1:
                raise
            time.sleep(0.5 * (attempt + 1))
    return {}
