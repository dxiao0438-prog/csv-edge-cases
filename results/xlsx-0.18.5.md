# Differential result: SheetJS xlsx 0.18.5

- **Date:** 2026-12-04
- **Parser:** SheetJS xlsx 0.18.5 (npm, Apache-2.0) — `XLSX.read` + `sheet_to_json`, the spreadsheet library's CSV path, the first parser in this corpus that goes through a spreadsheet model
- **Options:** `XLSX.read(text, { type: "string" })`, `sheet_to_json(ws, { header: 1, raw: false, defval: "", blankrows: true })`
- **Method:** each case file was read as a CSV workbook and converted to an array of arrays with `header: 1`, then compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two divergences: the blank line is padded to sheet width, and CRLF inside a quoted field is normalised to LF.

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
| case-11-blank-line | FAIL | blank line yields `["",""]`, expected `[""]` |
| case-12-crlf-quoted | FAIL | CRLF inside quotes normalised to LF |

## Divergence 1 — a blank line is padded to the sheet width

Case-11 input is `a,b` LF LF `c,d` LF. SheetJS returns `[["a","b"],["",""],["c","d"]]` — the blank line becomes a row of two empty strings, one per column of the widest row, because the spreadsheet model pads short rows with `defval`. The corpus expects `[""]` (one empty field). This is a consequence of the sheet model, not of the CSV tokeniser: a spreadsheet has no notion of a row with fewer cells than the sheet width.

## Divergence 2 — CRLF inside a quoted field becomes LF

Case-12 input is a quoted field containing a literal CRLF (`"a\r\nb",c`). SheetJS returns `[["a\nb","c"]]` — the CRLF inside the quotes is normalised to a bare LF. Every other parser tested so far preserved the CRLF byte-for-byte inside quoted fields. If the exact bytes of embedded line breaks matter, this normalisation loses information.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed CRLF/LF/CR line endings as row separators, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
