# Differential result: d3-dsv 3.0.2

- **Date:** 2026-12-03
- **Parser:** d3-dsv 3.0.2 (npm, ISC)
- **Options:** none — `csvParseRows` with defaults
- **Method:** each case file was fed through `csvParseRows` from `d3-dsv` and its returned rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed.** The second parser to clear the whole corpus after csv-reader, and the first of the four tested so far to pass both the mixed-line-endings case and the blank-line case.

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

None. No phantom trailing row on newline-terminated inputs, mixed CRLF/LF/CR line endings split correctly (fast-csv also managed this; PapaParse and csv-parse did not), and the blank line comes back as a one-empty-field row `[""]`, matching the corpus expectation where fast-csv gave `[]` and csv-parse's default record-length check threw.

## What parsed correctly

Everything in the corpus: quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, the blank line, and mixed line endings.

## Notes

- This tests `csvParseRows`, the raw-row API. The sibling `csvParse` treats the first row as a header and returns objects, so a header-only file would yield zero rows there — a different API choice, not a parsing failure, and not tested here.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
