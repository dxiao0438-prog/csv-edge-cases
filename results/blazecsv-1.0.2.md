# Differential result: blazecsv 1.0.2

- **Date:** 2026-12-05
- **Parser:** blazecsv 1.0.2 (npm) — file-only `CSV` class, zero dependencies; the README calls itself "a lightweight csv reader for nodejs"
- **Options:** none — the library takes only a file path and has no parse options at all
- **Method:** file-only API like ya-csv (batch 13): the adapter writes each case to a temp file, calls `new CSV(path).read()` and unwraps the `.rows` array, then deletes the file. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 1 / 12 passed.** The lowest score in this corpus, tied with PapaParse 5.7.1 default and babyparse 0.4.6 default — but for a different reason: this parser has no quote handling at all.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | `"b""c"` comes back with quotes intact: `["\"b\"\"c\""]`, plus phantom `[""]` row |
| case-02-embedded-newline | FAIL | newline inside quotes splits the row: `["\"line1"],["line2\"","x"]`, plus phantom row |
| case-03-crlf-mix | FAIL | splits only on `\n`; `\r` stays in the field: `["a","b\r"]` |
| case-04-empty-fields | FAIL | fields correct, but phantom `[""]` row appended |
| case-05-trailing-delimiter | FAIL | fields correct, but phantom `[""]` row appended |
| case-06-quoted-empty | FAIL | `""` comes back as the literal two characters `""`, plus phantom row |
| case-07-comma-in-field | FAIL | comma inside quotes splits the field: `["\"a","b\"","c"]`, plus phantom row |
| case-08-long-field | FAIL | 10,000-char field parses correctly — fails only on the phantom `[""]` row |
| case-09-no-trailing-newline | PASS | the only case with no quotes, no `\r`, and no trailing newline |
| case-10-header-only | FAIL | fields correct, but phantom `[""]` row appended |
| case-11-blank-line | FAIL | blank line itself is correct (`[""]`), but a second phantom `[""]` row is appended |
| case-12-crlf-quoted | FAIL | quotes kept and `\r` kept: `["\"a\r"],["b\"","c\r"]`, plus phantom row |

## Divergence 1 — there is no quote state machine

**Quotes (case-01, 02, 06, 07, 12).** Quotes are never stripped and never protect their contents. `"a,b"` splits at the inner comma, `"line1\nline2"` splits at the inner newline, `"b""c"` keeps every quote character. The parser is a naive split on `,` and `\n` — it does not implement RFC 4180 quoting at all. Every case that uses quotes fails on the quote handling itself, before any other defect is reached.

## Divergence 2 — every trailing newline adds a phantom row

**Phantom row (case-01, 02, 04, 05, 06, 07, 08, 10, 11, 12).** Any input ending in `\n` gains an extra final row `[""]`. Ten of the eleven failures carry this row. Even case-08, whose 10,000-character field parses byte-perfect, fails only because of it — and case-11 fails with *two* `[""]` rows (the genuine blank line plus the phantom). The only case without a trailing newline is case-09, which is also the only pass.

## Comparison

| parser | score | quote handling | phantom row |
|---|---|---|---|
| 6 perfect scorers | 12/12 | full | none |
| PapaParse 5.7.1 / babyparse 0.4.6 (default) | 1/12 | partial (escapes kept, CR-only split) | yes |
| **blazecsv 1.0.2 (this batch)** | **1/12** | **none at all** | **yes** |

Same 1/12 as the two worst defaults, but the failure is more fundamental: PapaParse and babyparse at least implement quoting and fail on line-ending detection; blazecsv fails on quoting itself. It is the only parser in the corpus that cannot parse a quoted field at all.

## Notes

- This is a new parser, not a variant — second on the 10:45 candidate inventory (npm `csv reader` search, second page).
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
