# Differential result: d3-dsv 3.0.2 `csvParse` (object API)

- **Date:** 2026-12-04
- **Parser:** d3-dsv 3.0.2 (npm, ISC) — the same package as the csvParseRows result, run through its object API `csvParse`, which treats the first row as a header and returns one object per remaining row
- **Options:** default (`csvParse(text)`, no options)
- **Method:** each case file was fed through `csvParse` and the objects converted back to rows in header order for comparison with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 0 / 12 passed.** Every case fails — not because the tokeniser is wrong, but because the API contract assumes a header row this corpus does not have. The first row is consumed as the header in every case, so single-row cases return no rows at all.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | single row consumed as header → `[]` |
| case-02-embedded-newline | FAIL | header row dropped; second row returned as `["1","2"]` |
| case-03-crlf-mix | FAIL | header row dropped; two rows returned |
| case-04-empty-fields | FAIL | header row dropped; `,,` row returned as `["","",""]` |
| case-05-trailing-delimiter | FAIL | single row consumed as header → `[]` |
| case-06-quoted-empty | FAIL | single row consumed as header → `[]` |
| case-07-comma-in-field | FAIL | single row consumed as header → `[]` |
| case-08-long-field | FAIL | single row consumed as header → `[]` |
| case-09-no-trailing-newline | FAIL | first row dropped; second row returned |
| case-10-header-only | FAIL | single row consumed as header → `[]` |
| case-11-blank-line | FAIL | blank line returned as `["",""]` (two empty values, one per header key) |
| case-12-crlf-quoted | FAIL | single row consumed as header → `[]` |

## What this measures — the API contract, not the tokeniser

This is a configuration/API variant, not a new parser, and the 0/12 must not be read as "d3-dsv cannot parse CSV". The same package's `csvParseRows` (raw-row API) scored 12/12 on this corpus — the tokeniser handles every case. `csvParse` simply answers a different question: given a file with a header row, give me objects. Fed a headerless corpus it does exactly what it promises — it eats the first row as the header — and the corpus, which expects that row back as data, fails on every case. The two APIs share one tokeniser; the difference is entirely in what the caller is assumed to have. A file with a real header row would score differently, but that is a different corpus.

## Notes

- The object API is the only API in this corpus that cannot express a headerless file at all — every other parser returns rows, so the corpus's expectations are at least addressable.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
