# Differential result: csvtojson 2.0.14

- **Date:** 2026-12-04
- **Parser:** csvtojson 2.0.14 (npm, MIT)
- **Options:** `noheader: true`, `trim: false`, `ignoreEmpty: false`, all other options default
- **Method:** each case file was fed through `csv().fromString` with `noheader: true` and the returned objects' values compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two divergences: mixed line endings and the blank line.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | only CRLF splits; bare LF and bare CR stay inside fields |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely, expected `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence 1 — only CRLF splits a record

Case-03 input is `a,b` CRLF `c,d` LF `e,f` CR. csvtojson returns `[["a","b"],["c","d\ne","f\r"]]` — the bare LF and the bare CR never split a record, so the three expected rows collapse into two. This is the same shape csv-parse produced with default options, and the same class of failure as PapaParse (which split only on CR). d3-dsv and fast-csv are the only parsers tested so far that split all three line endings correctly.

## Divergence 2 — the blank line disappears

Case-11 input is `a,b` LF LF `c,d` LF. csvtojson returns `[["a","b"],["c","d"]]` — the blank line is dropped outright, not even kept as an empty row. fast-csv kept it as `[]` and csv-parse's default check threw on it; only csv-reader and d3-dsv returned the corpus expectation `[""]`.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
