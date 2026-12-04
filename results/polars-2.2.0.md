# Differential result: polars 2.2.0 (`read_csv`)

- **Date:** 2026-12-04
- **Parser:** polars 2.2.0 (PyPI, MIT) — the third non-JS parser in this corpus, after Python's standard-library `csv` and pandas. Rust-backed DataFrame library; `pl.read_csv` with `has_header=False, infer_schema_length=0` (all columns read as strings)
- **Options:** default, except `has_header=False` and `infer_schema_length=0` so every column is read as a string and no row is consumed as a header. Nulls are reported as they come out of the reader — an unquoted empty field is `null`, a quoted-empty field `""` stays `""` — because that distinction is visible in the output and is part of what the corpus measures. (Contrast with the pandas run, which set `na_filter=False` to suppress nulls; here there is no equivalent switch — see Notes.)
- **Method:** each case file was fed through `pl.read_csv` on a `StringIO` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** All three failures have the same root cause: unquoted empty fields come back as null, not as `""`.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | mixed line endings handled correctly |
| case-04-empty-fields | FAIL | expected `[["a","","c"],["","",""]]`, got `[["a",null,"c"],[null,null,null]]` |
| case-05-trailing-delimiter | FAIL | trailing empty field is `null`, not `""` |
| case-06-quoted-empty | PASS | quoted `""` stays `""` — the reader distinguishes it from unquoted empty |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line becomes a full-width null row `[null,null]`, not `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence — unquoted empty means null, quoted empty means `""`

Polars' CSV reader treats an unquoted empty field as a missing value, not as an empty string, and there is no option in this version to change that: `null_values=[]` and `null_values=["NA"]` were both tried and the empty fields still came back null, as did `ignore_errors=True`. The distinction is consistent — a quoted `""` (case-06) survives as `""` — so the reader is deliberately separating "field present but empty" from "field absent". Against this corpus, which expects `""` for every empty field, that costs three cases. In a DataFrame workflow this is the expected behaviour (empty → null is what downstream analysis wants); against a byte-level round-trip expectation it is a divergence.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed line endings (one of the few parsers here to pass case-03 outright), CRLF inside quotes, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row and no record-length complaints.

## Notes

- Polars is the third non-JS parser tested (after Python stdlib `csv` 11/12 and pandas 2.1.4 10/12) and the first in the corpus to pass case-03 while failing on empty-field nulls — the failure pattern is the mirror image of the JS parsers, which mostly pass the empty fields and fail the mixed line endings.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
