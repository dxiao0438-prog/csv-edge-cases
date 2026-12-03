# Differential result: csv-string 4.1.1

- **Date:** 2026-12-04
- **Parser:** csv-string 4.1.1 (npm, MIT) — a small synchronous parser, `CSV.parse` with defaults
- **Options:** none — `CSV.parse(text)` with defaults
- **Method:** each case file was fed through `CSV.parse` and the returned rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed.** The third parser to clear the whole corpus after csv-reader and d3-dsv, and the only small single-purpose parser among them to do so.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split correctly |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | blank line yields `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence

None. No phantom trailing row on newline-terminated inputs, mixed CRLF/LF/CR line endings split correctly (only d3-dsv, fast-csv and csv-parser managed this among the earlier parsers), and the blank line comes back as a one-empty-field row `[""]`, matching the corpus expectation where fast-csv, csv-parser and Python's `csv` gave `[]`, csv-parse's default check threw, and csvtojson dropped the line entirely.

## What parsed correctly

Everything in the corpus: quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, the blank line, and mixed line endings.

## Notes

- Bun's runtime was checked first for a built-in CSV parser (`Bun.csv` / `Bun.CSVParser` are undefined in Bun 1.4.4); csv-string was chosen instead as the next well-known parser available.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
