# Differential result: csv-streamify 4.0.0

- **Date:** 2026-12-05
- **Parser:** csv-streamify 4.0.0 (npm, MIT)
- **Options:** default options, delimiter pinned to `","` (`csvStreamify({ delimiter: "," })`)
- **Method:** each case file was written through the transform stream and the pushed rows collected. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** The only divergence is a `\r` leaking into the last field of CRLF-terminated rows.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | CRLF rows keep a trailing `\r` in the last field: `[["a","b\r"],["c","d"],["e","f\r"]]` |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | blank line comes back as `[""]` |
| case-12-crlf-quoted | FAIL | quoted CRLF preserved, but the row's trailing `\r` leaks into the last field: `[["a\r\nb","c\r"]]` |

## Divergence — `\r` before `\n` is kept as field content

The parser splits rows on `\n` (and on a lone `\r`, which case-03's middle row proves), but it does not strip a `\r` that immediately precedes the `\n`. So every CRLF-terminated row gains a trailing `\r` on its last field, while LF- and CR-terminated rows are exact. The `\r\n` inside quotes in case-12 is preserved correctly — the leak is only the row-terminating `\r`.

A probe shows this is a one-character trade-off, not a config fix: with `newline: "\r\n"` case-12 passes fully and case-03's CRLF rows are fixed, but the LF-terminated row then keeps its `\n` (`"f\n"`). With `newline: "\r"` the LF rows keep a leading `\n` instead. No single `newline` setting handles the mixed-endings corpus.

## What parsed correctly

Everything except the CRLF leak: quoted escapes, embedded newlines, empty and quoted-empty fields, commas inside quoted fields, the long field, the missing trailing newline, and the blank line (returned as `[""]`, the correct shape — only the fifth parser in the corpus to do that).

## Notes

- This is a new parser, not a variant: csv-streamify is a through2 transform stream, the first stream-based parser in the corpus. Its 10/12 ties csv-parse, csvtojson, SheetJS, convert-csv-to-json, Go `encoding/csv` and the csv umbrella at the same score, but with a narrower divergence than any of them — a single trailing-character leak on CRLF rows.
- Adapter note: the package exposes a stream factory, not a `parse(text)` function; the adapter wraps it in a Promise that resolves on `end`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
