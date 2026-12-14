# Crimean Tatar (`crh`) Dataset for Tarteel QUL & Quran.com

Validated, dual-script Crimean Tatar (`ISO 639-3: crh` / `Qırımtatarca`) Quran translation and chapter metadata formatted for ingestion into [Tarteel's Quranic Universal Library (QUL)](https://qul.tarteel.ai) and [Quran.com](https://quran.com).

## Source & Provenance

| Field | Value |
| :--- | :--- |
| **Title** | *Qur'an-ı Kerim ve izaatlı manası* / *Къур'ан-ы Керим ве изаатлы манасы* |
| **Translators** | Sait Dizen & Zakir Qurtnezir |
| **Edition** | 2nd revised edition, Simferopol (Aqmescit), 2005 (564 pages) |
| **Institutional Approval** | Religious Administration of Muslims of Crimea (*Qırım Musulmanları Diniy İdaresi*), Decision `15/10/2004` |
| **Language & Scripts** | Crimean Tatar (`crh`), `ltr` — `crh-Latn` (Latin) and `crh-Cyrl` (Cyrillic) |
| **Search Analyzer** | `turkish` (`es_analyzer_default`) |

## Package Inventory

| Path | Description | Counts |
| :--- | :--- | :--- |
| `metadata/language-crh.json` | Language descriptor (`crh`, `Qırımtatarca`, `ltr`) and resource metadata for `Latn` & `Cyrl` | `2` resources |
| `metadata/chapters-crh-latn.json` | Localized Latin surah names, meanings, revelation places, verse counts, and introductions | `114` chapters |
| `metadata/chapters-crh-cyrl.json` | Localized Cyrillic surah names, meanings, revelation places, verse counts, and introductions | `114` chapters |
| `crh-dizen-qurtnezir-{latn,cyrl}/simple.json` | Flat `{"S:V": "text"}` verse map (short `<= 6`-word inline clarifications kept; long *izaat* commentaries stripped) | `6,236` ayahs |
| `crh-dizen-qurtnezir-{latn,cyrl}/translation-with-footnote-tags.json` | QUL footnote-tag schema: `{"S:V": {"t": "...<sup foot_note=\"ID\">n</sup>", "f": {"ID": "..."}}}` | `6,236` ayahs, `1,440` footnotes |
| `crh-dizen-qurtnezir-{latn,cyrl}/translation-with-inline-footnote.json` | Inline footnote schema (`Text [[Footnote]]`) | `6,236` ayahs |
| `crh-dizen-qurtnezir-{latn,cyrl}/grouped-verses.json` | Explicit range mapping for all `5,677` translation units (`325` multi-ayah ranges covering `884` ayahs, e.g. `2:40-41`, `114:1-6`) | `5,677` units (`6,236` ayahs) |

## Reproducibility & Validation

All files are deterministically generated from `translations/quran-crh-dizen-qurtnezir.pdf` and verified in CI (`.github/workflows/validate.yml`):

```bash
# Regenerate JSON exports (+ optional QUL SQLite databases with `translations` and `foot_notes` tables)
python3 scripts/export_quran_com.py --sqlite /tmp/qul-sqlite

# Optional flat-table fallback that repeats grouped verse text instead of cross-reference notes
python3 scripts/export_quran_com.py --repeat-merged

# Run full integrity checks (114 surahs, 6,236 ayahs, 1,440 footnotes, 0 homoglyphs, 0 combining marks)
python3 scripts/validate_data.py
```

- **Deterministic orthography rules**: [`scripts/crh_orthography.py`](../../scripts/crh_orthography.py)
- **Companion CRH script converter**: [birlikx/crh-translit](https://github.com/birlikx/crh-translit) ([Live Demo](https://birlikx.github.io/crh-translit))
- **Submission guide**: [`docs/QURAN_COM_SUBMISSION.md`](../../docs/QURAN_COM_SUBMISSION.md)
