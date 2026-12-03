# Differential result: fast-csv 5.0.8

- **Date:** 2026-12-03
- **Parser:** fast-csv 5.0.8 (npm, MIT)
- **Options:** `headers: false`, `trim: false`, `ignoreEmpty: false`, all other options default
- **Method:** each case file was fed through `parseString` from `@fast-csv/parse` and its emitted rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** One divergence, and it is the only parser so far to pass the mixed-line-endings case.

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

Case-11 input is `a,b` LF LF `c,d` LF. fast-csv returns `[["a","b"],[],["c","d"]]` — the blank line becomes an empty array, where the corpus expects `[""]` (one empty field). Every other case, including the trailing-newline cases, matches exactly: no phantom trailing row, and mixed line endings split correctly, which neither PapaParse nor csv-parse managed. Whether `[]` or `[""]` is "right" for a blank line is a judgement call — a blank line arguably has zero fields — but it is a real observable difference from the corpus expectation, so it fails the strict comparison.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, and — uniquely so far — mixed CRLF/LF/CR line endings all came through intact, with no extra trailing row.

## Notes

- With `ignoreEmpty: true` the blank line would be dropped entirely instead of becoming `[]`; that is a deliberate option, not tested here.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
