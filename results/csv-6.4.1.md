# Differential result: csv 6.4.1 (umbrella package)

- **Date:** 2026-12-04
- **Parser:** csv 6.4.1 (npm, MIT) — the adaltas umbrella package: `parse` + `generate` + `stringify` + `transform` in one dependency. The `parse` side is csv-parse, so this result tests whether the umbrella's defaults differ from raw csv-parse
- **Options:** default (`parse(text, callback)`, no options)
- **Method:** each case file was fed through the umbrella's `parse` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Identical to raw csv-parse 5.6.0 with default options — same score, same two failures, same error messages. The umbrella adds no behaviour of its own on this corpus.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | `Invalid Record Length: expect 2, got 3 on line 3` (same as csv-parse 5.6.0 default) |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | `Invalid Record Length: expect 2, got 1 on line 2` (same as csv-parse 5.6.0 default) |
| case-12-crlf-quoted | PASS | CRLF inside quotes preserved byte-for-byte |

## Divergence — the same record-length check as csv-parse

Both failures are the default record-length check rejecting a record whose field count differs from the first record: case-03's mixed line endings split into three fields where two were expected, and case-11's blank line arrives as a one-field record. With `relax_column_count: true` the umbrella scores 11/12 — again exactly like csv-parse 5.6.0 relaxed — with only case-11 still failing (the blank line comes back padded to the table width, `["",""]`).

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, CRLF inside quotes, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- This is a packaging variant, not a new engine: same score and same failure text as `csv-parse-5.6.0.md` (default) and the same relaxed score (11/12). Anyone choosing between `csv` and `csv-parse` on parsing behaviour alone will find no difference on this corpus; the choice is about the extra `generate`/`stringify`/`transform` pieces the umbrella bundles.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
