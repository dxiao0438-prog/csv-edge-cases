# Differential result: PapaParse 5.7.1 with `skipEmptyLines: true`

- **Date:** 2026-12-04
- **Parser:** PapaParse 5.7.1 (npm, MIT) — the same parser as the default-options result, run with one option changed
- **Options:** `header:false, delimiter:"," 钉死, skipEmptyLines:true, dynamicTyping:false` (default run used `skipEmptyLines:false`)
- **Method:** each case file was fed through `Papa.parse` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** `skipEmptyLines: true` removes the phantom trailing row that sank the default run (1/12), but it drops the blank line instead, and it does nothing for the mixed line endings.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | still splits on CR only: `[["a","b"],["\nc","d\ne","f"]]` |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line skipped entirely |
| case-12-crlf-quoted | PASS | |

## What the option trades

| | default (`skipEmptyLines:false`) | this run (`skipEmptyLines:true`) |
|---|---|---|
| score | 1/12 | 10/12 |
| trailing newline | phantom `[""]` row on every case that ends with a newline | gone |
| blank line (case-11) | parsed correctly as `[""]` | dropped entirely |
| mixed line endings (case-03) | splits on CR only | unchanged — still splits on CR only |

The option is a blunt instrument: it cannot tell a blank line that is data apart from the empty row the parser itself invents after a trailing newline, so it deletes both. The CR-only splitting is a separate defect in the line-ending handling and is untouched by this option — PapaParse is the only parser in this corpus that splits mixed line endings on CR alone (babyparse, its fork, behaves the same way).

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact.

## Notes

- This is a configuration variant, not a new parser: same package and version as `papaparse-5.7.1.md`, one option changed, kept as its own result file because the score moves from 1/12 to 10/12.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
