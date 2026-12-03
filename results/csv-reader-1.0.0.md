# Differential result: csv-reader 1.0.0

- **Date:** 2026-12-03
- **Parser:** csv-reader 1.0.0 (npm, MIT)
- **Options:** defaults (delimiter: ',', multiline: true, allowQuotes: true, skipEmptyLines: false, parseNumbers: false, parseBooleans: false, no trimming)
- **Method:** each case file was fed through csv-reader as a stream and its emitted rows compared with cases.json. The adapter (stream to parse(text) promise) is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed — no divergences on this corpus.**

| case | result |
|---|---|
| case-01-quoted-escapes | PASS |
| case-02-embedded-newline | PASS |
| case-03-crlf-mix | PASS |
| case-04-empty-fields | PASS |
| case-05-trailing-delimiter | PASS |
| case-06-quoted-empty | PASS |
| case-07-comma-in-field | PASS |
| case-08-long-field | PASS |
| case-09-no-trailing-newline | PASS |
| case-10-header-only | PASS |
| case-11-blank-line | PASS |
| case-12-crlf-quoted | PASS |

## Notes

- csv-reader is a stream transformer, so rows arrive one by one; the adapter collects them until `end` and then compares. No row was lost or duplicated on any case, including the 10,000-character field and the embedded-newline and CRLF-in-quotes cases.
- The blank-line case (11) passes with `skipEmptyLines: false`: the empty line is emitted as a row with one empty field, matching the corpus expectation. With `skipEmptyLines: true` it would be dropped — that is a deliberate option, not a divergence.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, `parseNumbers` / `parseBooleans` coercion, trimming, or non-comma delimiters. A pass here is not a full audit of the parser.
