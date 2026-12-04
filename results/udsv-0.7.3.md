# Differential result: udsv 0.7.3

- **Date:** 2026-12-04
- **Parser:** udsv 0.7.3 (npm, MIT) — a small, fast CSV parser by the uPlot author
- **Options:** schema inferred per case with `inferSchema(text, { header: () => [], col: ",", encl: '"' })`, then `initParser(schema).stringArrs(text)`. Header rows are disabled (`header: () => []`) so the first row is data, matching this corpus's raw-rows contract; column delimiter pinned to `,` and enclosure to `"`; row delimiter left to the parser's own inference (its default order is `\r\n`, `\r`, `\n`).
- **Method:** each case file was fed through `stringArrs` and the rows compared with `cases.json`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 8 / 12 passed.** The first parser in this corpus that *crashes* instead of mis-parsing: embedded newlines and CRLF inside quotes throw instead of returning wrong rows.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | FAIL | throws: `Cannot read properties of undefined (reading '0')` |
| case-03-crlf-mix | FAIL | throws under the pinned schema: `Cannot read properties of null (reading '0')` |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped: `[["a","b"],["c","d"]]` |
| case-12-crlf-quoted | FAIL | throws: `Cannot read properties of undefined (reading '0')` |

## Divergence — it throws where others mis-parse

Three of the four failures are exceptions, not wrong output. Quoted fields containing a newline (case-02, LF; case-12, CRLF) crash the parser outright, and the mixed-endings case crashes under the pinned schema too. A probe confirmed the crashes are not an artifact of the adapter's pinned options: with fully default inference (`inferSchema(text)`), case-02 and case-12 throw the identical error, and case-03 returns wrong output (`[["c","d\ne,f\r"]]`, first row eaten as header and the rest mis-split) instead of throwing. Either way, all three cases fail.

The fourth failure is the familiar blank line: case-11's blank line is dropped entirely, the same shape as fast-csv, csv-parser and Python csv.

## What parsed correctly

Quoted escapes (`""` → `"`), empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact. There is no phantom trailing row and no record-length rejection anywhere in this run.

## Notes

- This is a new parser, not a variant: udsv is an independent engine (uPlot author's), the sixth non-trivial JS engine in this corpus and the first to throw on quoted newlines. Its 8/12 sits between DuckDB's 7/12 and polars' 9/12.
- Adapter note: udsv has no single `parse(text)` entry point; it needs `inferSchema` + `initParser` + `stringArrs`. The `header: () => []` override is what keeps the first row as data — without it, `stringArrs` eats the first row as the header (the same 0/12 shape as d3's `csvParse` and fast-csv's `headers: true`).
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
