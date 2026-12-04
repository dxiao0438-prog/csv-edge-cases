# Differential result: incremental-csv-parser 1.1.1

- **Date:** 2026-12-04
- **Parser:** incremental-csv-parser 1.1.1 (npm, MIT)
- **Options:** default `parse(text)` call, no headers passed
- **Method:** each case file was fed through the default `parse` export and the returned row objects were mapped back to arrays with `Object.values`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 0 / 12 passed.** This measures the API, not the tokenizer: the library has no raw-row mode, so the first row is eaten as headers in every case.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | single row eaten as headers, returns `[]` |
| case-02-embedded-newline | FAIL | first row eaten, second row correct |
| case-03-crlf-mix | FAIL | first row eaten, other two rows correct |
| case-04-empty-fields | FAIL | first row eaten, second row correct |
| case-05-trailing-delimiter | FAIL | single row eaten as headers, returns `[]` |
| case-06-quoted-empty | FAIL | single row eaten as headers, returns `[]` |
| case-07-comma-in-field | FAIL | single row eaten as headers, returns `[]` |
| case-08-long-field | FAIL | single row eaten as headers, returns `[]` |
| case-09-no-trailing-newline | FAIL | first row eaten, second row correct |
| case-10-header-only | FAIL | single row eaten as headers, returns `[]` |
| case-11-blank-line | FAIL | first row eaten, blank line dropped, third row correct |
| case-12-crlf-quoted | FAIL | single row eaten as headers, returns `[]` |

## Divergence — header mode is the only mode

`parse(text)` with no headers treats the first row as column names and returns the remaining rows as objects keyed by them. Every case therefore loses its first row: single-row cases come back empty, multi-row cases come back short by one row. This is the third 0/12 of this shape in the corpus, after d3-dsv `csvParse` and fast-csv `headers: true` — same score, same cause.

The tokenizer underneath is sound: every row that survives is correct — quoted escapes, embedded newlines, mixed line endings, empty fields, the long field and CRLF inside quotes all parse correctly in the returned rows. The blank line in case-11 is dropped rather than returned as `[""]`, the same shape as the fast-csv / csv-parser / Python behaviour.

## What parsed correctly

Everything except the missing first row (and the dropped blank line): the surviving rows are byte-correct in all twelve cases.

## Notes

- Two probes were run before settling the adapter, and both are worth recording. Passing explicit placeholder headers (`["0","1","2"]`, the neat-csv trick) does not work here: `_finalizeValue` enforces `row.length === headers.length` strictly and throws `Invalid count of columns in row N` on any row of a different width — case-03, case-09, case-11 and case-02 all throw. Worse, the convenience `parse()` calls the async `process()` without awaiting it, so a throw inside `process` becomes an unhandled promise rejection and crashes the calling process instead of surfacing as a catchable error (verified: the first probe script exited 1 on the rejection). The class API (`CSVParser` + `await process()` + `flush()`) is the only way to catch these errors.
- Adapter note: the package is CommonJS, so the ESM adapter loads it through `createRequire`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
