# Differential result: ya-csv 1.0.0

- **Date:** 2026-12-04
- **Parser:** ya-csv 1.0.0 (npm, MIT) — a small event-based file reader
- **Options:** `createCsvFileReader(path, { columnsFromHeader: false, separator: ",", quote: '"', escape: '"' })`
- **Method:** ya-csv only reads from files, so the adapter writes each case to a temporary file, collects the `data` events and deletes the file afterwards; rows are compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed.** The fourth parser to pass the whole corpus (after csv-reader 1.0.0, d3-dsv 3.0.2 and csv-string 4.1.1).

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
| case-11-blank-line | PASS | blank line yields `[""]`, the only file-based parser to match the expected shape |
| case-12-crlf-quoted | PASS | CRLF inside quotes preserved byte-for-byte |

## What stands out

ya-csv is the only parser so far that passes case-11 with the exact expected shape `[""]` while also passing the mixed line endings of case-03 and the CRLF-in-quotes of case-12 — the three cases that split the field. fast-csv, csv-parser, Python's `csv` and neat-csv all passed case-03 but returned `[]` for the blank line; SheetJS padded it to `["",""]`; csvtojson dropped it entirely. No phantom trailing row appeared on any case.

## Notes

- The file-based API is a real constraint for in-memory use: every input has to be written to disk first, which the adapter does via a temp file. That is a usage note, not a parsing difference.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
