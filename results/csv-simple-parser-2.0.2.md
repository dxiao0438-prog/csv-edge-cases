# Differential result: csv-simple-parser 2.0.2

- **Date:** 2026-12-04
- **Parser:** csv-simple-parser 2.0.2 (npm, MIT)
- **Options:** default options, delimiter pinned to `","` (`parse(text, { delimiter: "," })`)
- **Method:** each case file was fed through the default `parse` export and the rows compared with `cases.json`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 1 / 12 passed** (only case-09). The tokenizer is correct everywhere; every failure is the same phantom trailing row.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | correct row, plus phantom `["",null,null]` |
| case-02-embedded-newline | FAIL | both rows correct, plus phantom `["",null]` |
| case-03-crlf-mix | FAIL | all three rows correct (mixed endings handled!), plus phantom `["",null]` |
| case-04-empty-fields | FAIL | both rows correct, plus phantom `["",null,null]` |
| case-05-trailing-delimiter | FAIL | correct row, plus phantom `["",null,null]` |
| case-06-quoted-empty | FAIL | correct row, plus phantom `["",null,null]` |
| case-07-comma-in-field | FAIL | correct row, plus phantom `["",null]` |
| case-08-long-field | FAIL | correct row, plus phantom `["",null]` |
| case-09-no-trailing-newline | PASS | no trailing newline, so no phantom row |
| case-10-header-only | FAIL | correct row, plus phantom `["",null,null]` |
| case-11-blank-line | FAIL | blank line padded to `["",null]` (expected `[""]`), plus phantom `["",null]` |
| case-12-crlf-quoted | FAIL | correct row, plus phantom `["",null]` |

## Divergence — one bug, eleven failures

Every newline-terminated input gains a phantom trailing row: `["", null, ...]`, padded with `null` to the detected column count. It is the same failure shape as PapaParse's phantom `[""]` row (and the same 1/12 score, with only the no-trailing-newline case passing), but with `null` padding instead of empty strings — so the phantom row's shape depends on the column count, which makes it look like a real sparse row rather than an empty one.

The tokenizer underneath is sound: quoted escapes, embedded newlines, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field and — notably — the mixed line endings in case-03 all parse correctly. This is the first parser in the corpus to get case-03's mixed endings right while still failing the case overall, purely on the phantom row. A probe confirmed `optimistic: false` does not remove the phantom row; no option in the library suppresses it.

Case-11 fails twice over: the genuine blank line comes back padded as `["",null]` instead of `[""]`, and then the phantom `["",null]` follows it.

## What parsed correctly

Everything except the trailing row and the blank-line shape: quoted escapes, embedded newlines, mixed line endings, empty fields, trailing delimiters, the long field, the missing trailing newline, CRLF inside quotes.

## Notes

- This is a new parser, not a variant: csv-simple-parser is an independent engine, the seventh non-trivial JS engine in this corpus. Its 1/12 ties PapaParse 5.7.1 and babyparse 0.4.6 at the bottom of the table — but for a different reason than babyparse's CR-only splitting: here the tokenizer is right and only the trailing-row handling is wrong.
- Adapter note: the default import is named `parse`, which collides with the runner's required `parse` export name, so the adapter imports it as `parseSimple`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
