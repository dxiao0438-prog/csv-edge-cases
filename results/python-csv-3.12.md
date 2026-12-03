# Differential result: Python 3.12 stdlib csv

- **Date:** 2026-12-04
- **Parser:** Python 3.12.3 standard library `csv` module (`csv.reader`, defaults), the first non-JavaScript parser tested against this corpus
- **Options:** none — `csv.reader` with defaults, fed through `io.StringIO(text, newline='')` so the module itself, not the I/O layer, sees the raw line endings
- **Method:** each case file was passed to `csv.reader` and the returned rows compared with `cases.json`. The adapter spawns `python3` and is not committed here because it needs a Python runtime; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** One divergence: the blank line.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split correctly |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line yields `[]`, expected `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence — a blank line is an empty row, not a row with one empty field

Case-11 input is `a,b` LF LF `c,d` LF. Python's `csv.reader` returns `[["a","b"],[],["c","d"]]` — the blank line becomes an empty list, where the corpus expects `[""]` (one empty field). This is the same shape fast-csv and csv-parser produced, and it is the documented behaviour of `csv.reader` (blank lines yield `[]`). Every other case matches exactly: no phantom trailing row, and mixed line endings split correctly, which neither PapaParse, csv-parse nor csvtojson managed.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, the header-only input, and — like fast-csv, d3-dsv and csv-parser — mixed CRLF/LF/CR line endings all came through intact, with no extra trailing row.

## Notes

- The `newline=''` on the `StringIO` matters: without it, the I/O layer translates `\r\n` and `\r` to `\n` before the parser sees them, and the mixed-line-endings case would pass for the wrong reason. With it, the line-ending handling is the parser's own.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
