# Differential result: jquery-csv 1.0.40

- **Date:** 2026-12-05
- **Parser:** jquery-csv 1.0.40 (npm, MIT)
- **Options:** default options, separator pinned to `","` (`toArrays(text, { separator: "," })`)
- **Method:** each case file was fed through `toArrays` and the rows compared with `cases.json`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 12 / 12 passed.** The fifth full pass in the corpus — and the oldest parser to do it.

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

- This is a new parser, not a variant: jquery-csv is a 2012-era jQuery plugin built on a finite state machine, and it joins csv-reader 1.0.0, d3-dsv `csvParseRows`, csv-string 4.1.1 and ya-csv 1.0.0 as the fifth 12/12 in the corpus. It is the only one of the five that is also a general-purpose library with a `toObjects` header mode in the same package — the raw-row `toArrays` API measured here does not eat the first row, unlike the header modes that scored 0/12 elsewhere in this corpus.
- Adapter note: the package is CommonJS, so the ESM adapter loads it through `createRequire`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
