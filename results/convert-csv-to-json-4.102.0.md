# Differential result: convert-csv-to-json 4.102.0

- **Date:** 2026-12-04
- **Parser:** [convert-csv-to-json 4.102.0](https://www.npmjs.com/package/convert-csv-to-json)
  (npm, MIT)
- **Options:** `fieldDelimiter(",")`, `supportQuotedField(true)`, all other
  options default
- **Method:** convert-csv-to-json is built for headered files and only
  reads from files, so the adapter writes each case to a temporary file
  with a synthetic header row (`0,1,2…`, width = the case's max field
  count, counted per record ignoring commas inside quoted fields) and
  reads the values back in key order — the same spirit as the neat-csv
  adapter. Each case file was fed through `getJsonFromCsv` and the rows
  compared with `cases.json`. The adapter is not committed here because
  it needs the dependency; the corpus itself stays dependency-free.
  Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** One divergence, in two places: rows whose
  fields are all empty are dropped.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split correctly |
| case-04-empty-fields | FAIL | all-empty row `,,` dropped |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | PASS | CRLF inside quotes preserved byte-for-byte |

## Divergence — all-empty rows are dropped

Case-04 input has a second row `,,` (three empty fields). The library
returns only `[["a","","c"]]` — the all-empty row vanishes. Case-11's
blank line vanishes the same way, returning `[["a","b"],["c","d"]]`. A
row with at least one non-empty field survives (case-04's first row keeps
its empty middle field, and case-05's trailing empty field survives), so
the rule is "drop rows that are entirely empty", not "drop empty fields".

## Two adapter notes that matter

- `supportQuotedField` defaults to **false**. With default options this
  corpus scores 5/12 — see the dedicated
  [default-options result](convert-csv-to-json-4.102.0-default.md) for
  the full table. (An earlier note here said 2/12; that was measured
  with the fixed 3-column synthetic header, which padded 2-field rows
  with a trailing `""` — an adapter artefact. Re-running the default
  options with the fixed header reproduces 2/12; with the per-case
  header width it is 5/12.) Quoted-field support has to be switched on
  explicitly.
- Rows are normalised to the header width: with a fixed 3-column
  synthetic header, 2-field rows came back padded with a trailing `""`
  (the same shape SheetJS and pandas produce). The per-case header width
  in the adapter removes that artefact so the score above measures the
  tokeniser, not the object API.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside
quotes, mixed CRLF/LF/CR line endings as row separators, empty and
quoted-empty fields, commas inside quoted fields, the 10,000-character
field, the missing trailing newline, and the header-only input all came
through intact, with no phantom trailing row.

## Notes

- The placeholder-header adapter measures the tokeniser, not the header
  API: with default options the library treats the first row as the
  header and returns objects keyed by it, which is the intended use for
  headered files and is not tested here.
- Scope limit: this corpus pins down record/field splitting only. It does not
  cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma
  delimiters.
