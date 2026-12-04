# Differential result: exceljs 4.4.0 (`workbook.csv`)

- **Date:** 2026-12-04
- **Parser:** exceljs 4.4.0 (npm, MIT) — the second spreadsheet-model parser in this corpus, after SheetJS. `workbook.csv.readFile` loads the CSV into a worksheet; rows were read back with the standard `eachRow` iteration and empty cells mapped to `""`
- **Options:** default (`wb.csv.readFile`, no options)
- **Method:** each case file was written to a temporary file, loaded with `wb.csv.readFile`, and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Both failures are the same behaviour: a row whose fields are all empty never reaches the caller.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | mixed line endings handled correctly |
| case-04-empty-fields | FAIL | expected `[["a","","c"],["","",""]]`, got `[["a","","c"]]` — the all-empty `,,` row is dropped |
| case-05-trailing-delimiter | PASS | trailing empty field kept as `""` |
| case-06-quoted-empty | PASS | quoted `""` kept as `""` |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | PASS | |

## Divergence — all-empty rows never reach the caller

The CSV reader does create a row object for an all-empty line, but it stores no cell values in it (`hasValues: false`, all cells null), and the standard `eachRow` iteration skips such rows. So `,,` (case-04) and the blank line (case-11) both vanish from the result. The data is not quite lost: iterating by row number (`1..rowCount`) and mapping null cells to `""` recovers case-04 exactly — that variant would score 11/12 — but it still fails case-11, where the blank line comes back as `["",""]` (padded to the table width) instead of `[""]`. The scored run uses `eachRow`, the API a caller would normally use, so the score stands at 10/12.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed line endings, CRLF inside quotes, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row and no record-length complaints. A trailing empty field (case-05) and a quoted-empty field (case-06) both survive as `""`.

## Notes

- exceljs is the second spreadsheet-model parser tested (after SheetJS xlsx 0.18.5, also 10/12) and lands on the same score by a different route: SheetJS pads the blank line to table width and normalises CRLF inside quotes, while exceljs drops all-empty rows and keeps CRLF inside quotes intact.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
