# Differential result: csv-parser 3.2.1

- **Date:** 2026-12-04
- **Parser:** csv-parser 3.2.1 (npm, MIT)
- **Options:** `headers: false`, `trim: false`, `skipLines: 0`, all other options default
- **Method:** each case file was streamed through `csv-parser` with `headers: false` and the emitted rows compared with `cases.json`. With `headers: false` the parser emits objects keyed `"0"`, `"1"`, … rather than arrays, so the adapter reads the values in key order. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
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

Case-11 input is `a,b` LF LF `c,d` LF. csv-parser returns `[["a","b"],[],["c","d"]]` — the blank line becomes an empty array, where the corpus expects `[""]` (one empty field). This is the same shape fast-csv produced. Every other case matches exactly: no phantom trailing row, and mixed line endings split correctly, which neither PapaParse, csv-parse nor csvtojson managed.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, and — like fast-csv and d3-dsv — mixed CRLF/LF/CR line endings all came through intact, with no extra trailing row.

## Notes

- The first run of this test failed 0/12 because the adapter assumed rows were arrays; with `headers: false` csv-parser emits objects with numeric-string keys instead. That was an adapter bug, not a parser result, and the corrected run above is the real result.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
