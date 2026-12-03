# Differential result: neat-csv 7.0.0

- **Date:** 2026-12-04
- **Parser:** neat-csv 7.0.0 (npm, MIT)
- **Options:** `headers: ["0", "1", "2"]`, `separator: ","`, all other options default
- **Method:** neat-csv is built for headered files, so the adapter pins placeholder headers `["0", "1", "2"]` (the corpus never exceeds 3 columns) to get raw rows back, then reads the values in key order — the same spirit as the csv-parser adapter, which also reads object values. Each case file was fed through `neatCsv` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** One divergence: the blank line.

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
| case-11-blank-line | FAIL | blank line yields `[]`, expected `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence — a blank line is an empty row, not a row with one empty field

Case-11 input is `a,b` LF LF `c,d` LF. neat-csv returns `[["a","b"],[],["c","d"]]` — the blank line becomes an empty array, where the corpus expects `[""]` (one empty field). This is the same shape fast-csv, csv-parser and Python's `csv` produced. Every other case matches exactly: no phantom trailing row, and mixed line endings split correctly, which neither PapaParse, babyparse, csv-parse nor csvtojson managed.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, and — like fast-csv, d3-dsv, csv-parser, Python's `csv` and csv-string — mixed CRLF/LF/CR line endings all came through intact, with no extra trailing row.

## Notes

- The placeholder-headers adapter measures the tokeniser, not the header API: with default options neat-csv treats the first row as the header and returns objects keyed by it, which is the intended use for headered files and is not tested here.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
