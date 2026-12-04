# Differential result: csv-walker 0.2.1

- **Date:** 2026-12-05
- **Parser:** csv-walker 0.2.1 (npm, MIT)
- **Options:** default options, separator pinned to `","` (`parse(text, separator(","))`)
- **Method:** each case file was fed through the synchronous generator `parse` and the rows collected with `allValues`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed.** The sixth full pass in the corpus.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | mixed CRLF/LF/CR endings all split correctly |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | no phantom trailing row |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | blank line comes back as `[""]` |
| case-12-crlf-quoted | PASS | CRLF inside quotes preserved byte-for-byte |

## Divergence — none

There is no divergence to report on this corpus. Quoted escapes, embedded newlines, mixed line endings, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the blank line and CRLF inside quotes all parse exactly as specified, with no phantom rows, no dropped lines and no padding.

## What parsed correctly

Everything.

## Notes

- This is a new parser, not a variant: csv-walker is a tiny 2026 generator-based parser (a string input returns a synchronous generator of row generators), and it joins csv-reader 1.0.0, d3-dsv `csvParseRows`, csv-string 4.1.1, ya-csv 1.0.0 and jquery-csv 1.0.40 as the sixth 12/12 in the corpus — the newest of the six, against jquery-csv's 2012 vintage at the other end.
- Adapter note: the package is ESM-only (no `main`, `exports` points at `dist/index.js`), and its exported `parse` name collides with the runner's required `parse` export, so the adapter imports it as `parseWalker`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
