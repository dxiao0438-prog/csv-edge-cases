# Differential result: csvsync 1.3.3

- **Date:** 2026-12-05
- **Parser:** csvsync 1.3.3 (npm, MIT) — synchronous reader/writer, own engine (only dependency is `lodash.isstring`)
- **Options:** `parse(text)` with no options — the same default-options measurement used for the other sync parsers in this corpus
- **Method:** each case file was fed through `parse` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two failures, two different mechanisms — and both are new failure modes for this corpus.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | FAIL | `a,"",b` → `["a","\"","b"]` — empty quoted field becomes a literal `"` |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | |
| case-12-crlf-quoted | FAIL | `"a\r\nb"` → `"a\nb"` — CRLF inside quotes normalized to LF |

## Divergence 1 — an empty quoted field becomes a quote character

**Quoted empty (case-06).** The input `a,"",b` should give `["a","","b"]`. csvsync gives `["a","\"","b"]`: the empty quoted field comes back as a single `"` character. Probes pin down the exact rule:

- `""` alone → `["\""]`
- `"a""b",c` → `["a\"b","c"]` (correct — this is case-01, which passes)

So the parser handles `""` as an escaped quote *inside* a quoted field correctly, but when a quoted field consists of *only* `""`, the closing quote is read as an escaped quote instead: the field opens at the first `"`, the second `"` is taken as an escaped quote and appended, and the field then ends at the delimiter with content `"`. An empty quoted field is the one input where "escaped quote" and "empty field" are indistinguishable to this state machine, and it picks the wrong one. No option repairs it — the option list is only `skipHeader`, `returnObject`, `headerKeys`, `removeFieldQuote`, `unquotedFields`, `delimiter`, `trim`, none of which touches quote-escape handling.

This is the corpus's first failure on case-06 from a *quoting* bug rather than a null/typing conversion (polars and DuckDB also fail case-06, but by turning `""` into `null`).

## Divergence 2 — CRLF inside quotes normalized to LF

**Quoted CRLF (case-12).** `"a\r\nb"` comes back as `"a\nb"`: the `\r` is stripped inside the quoted field. Same failure mode as SheetJS xlsx, pandas (C engine), and Go's `encoding/csv` — the parser normalizes line endings before or during field extraction instead of preserving the quoted bytes verbatim.

## Comparison

| parser | score | case-06 | case-11 | case-12 |
|---|---|---|---|
| 6 perfect scorers | 12/12 | pass | pass | pass |
| Rust csv 1.4.0, fast-csv, pandas Python | 11/12 | pass | fail | pass |
| **csvsync 1.3.3 (this batch)** | **10/12** | **fail (`"` instead of `""`)** | **pass** | **fail (CRLF→LF)** |
| csv-parse 4/5/6/7 (default) | 10/12 | pass | fail (throws) | pass |

Notable: csvsync passes both case-03 (mixed endings) and case-11 (blank line) — the two cases that sink most 10/12 scorers — and loses its two points on quoting instead. Its failure set is disjoint from csv-parse's.

## Notes

- This is a new parser, not a variant — found by a fresh npm search (`csv reader`, second page) after the first search's top 20 were exhausted.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
