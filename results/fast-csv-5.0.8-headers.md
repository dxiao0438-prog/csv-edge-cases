# Differential result: fast-csv 5.0.8 (`headers: true`)

- **Date:** 2026-12-04
- **Parser:** @fast-csv/parse 5.0.8 (npm, MIT) — the same package as the headers-false result, run with `headers: true`
- **Options:** `headers:true, trim:false, ignoreEmpty:false`
- **Method:** each case file was fed through `parseString` and the rows compared with `cases.json`. With headers on, fast-csv returns objects keyed by the first row, so the adapter maps each object back to its values (`Object.values`) in first-row order and compares that with the expected raw rows. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 0 / 12 passed.** This measures the API, not the tokenizer: the first row is eaten as the header, so every case is missing its first record; single-row cases return nothing at all.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | single row eaten as header → `[]` |
| case-02-embedded-newline | FAIL | first record eaten → `[["1","2"]]` |
| case-03-crlf-mix | FAIL | first record eaten → `[["c","d"],["e","f"]]` |
| case-04-empty-fields | FAIL | first record eaten → `[["","",""]]` |
| case-05-trailing-delimiter | FAIL | single row eaten as header → `[]` |
| case-06-quoted-empty | FAIL | single row eaten as header → `[]` |
| case-07-comma-in-field | FAIL | single row eaten as header → `[]` |
| case-08-long-field | FAIL | single row eaten as header → `[]` |
| case-09-no-trailing-newline | FAIL | first record eaten → `[["c","d"]]` |
| case-10-header-only | FAIL | single row eaten as header → `[]` |
| case-11-blank-line | FAIL | first record eaten; blank line padded to header width as `["",""]` instead of `[""]` |
| case-12-crlf-quoted | FAIL | single row eaten as header → `[]` |

## Divergence — header mode is a different contract

With `headers: false` the same package scores 11/12 on this corpus. With `headers: true` it scores 0/12, and the tokenizer is not the reason: the rows that survive are tokenized exactly as in the headers-false run (case-03's mixed endings still split correctly, case-02's embedded newline still holds). The score measures the header contract itself — the first record is the schema, not data — against a corpus that expects raw rows. That is the same shape as d3-dsv's `csvParse` object API, which also scores 0/12 on this corpus for the same reason.

One extra detail, visible only in case-11: the blank line does not come back as `[""]` the way it does under `headers: false`. Under headers mode the blank row is padded to the header width, `["",""]`, the same padding SheetJS and pandas produce for blank rows. So header mode changes the blank-line shape as well as eating the first row.

## What parsed correctly

Nothing to score, but the surviving rows are tokenized correctly: the embedded newline, the mixed line endings, the quoted escapes and the empty fields in the remaining rows all come through as in the headers-false run. The tokenizer is the same; only the row contract differs.

## Notes

- This is an options variant, not a new parser: same package and version as `fast-csv-5.0.8.md`, one option changed, kept as its own result file because it closes the "does fast-csv's header mode eat the first row the way d3's `csvParse` does" question — yes, identically, 0/12 on both.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
