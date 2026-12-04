# Differential result: pandas 2.1.4 (`read_csv`, Python engine)

- **Date:** 2026-12-04
- **Parser:** pandas 2.1.4 (PyPI, BSD) — the same package as the C-engine result, run with `engine="python"`, pandas' pure-Python CSV parser instead of the default C parser
- **Options:** `header=None, dtype=str, keep_default_na=False, na_filter=False, engine="python"` (the C-engine run used the same options with the default engine)
- **Method:** each case file was fed through `pd.read_csv` on a `StringIO` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** The Python engine beats the C engine by one case: it keeps CRLF intact where the C engine normalises it.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | mixed line endings handled correctly (C engine failed this) |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | PASS | CRLF inside quotes kept byte-for-byte (C engine normalised it to LF) |

## Divergence — the blank line is dropped, and no option saves it

The only failure is case-11: the blank line is dropped by default. With `skip_blank_lines=False` it comes back as `(None, None)` — padded to the table width with nulls, exactly as the C engine does — so neither engine can produce the expected `[""]`. The blank line is the one case pandas cannot express, in either engine.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed line endings, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- This is an engine variant, not a new parser: same package and version as `pandas-2.1.4.md`, one option changed, kept as its own result file because the score moves from 10/12 (C engine) to 11/12 (Python engine) and the two CRLF cases flip from fail to pass. The Python engine is the slower, more forgiving parser pandas keeps for irregular files — on this corpus the forgiveness is visible.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
