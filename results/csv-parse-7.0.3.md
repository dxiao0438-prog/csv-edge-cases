# Differential result: csv-parse 7.0.3

- **Date:** 2026-12-05
- **Parser:** csv-parse 7.0.3 (npm, MIT) — sync API (`csv-parse/sync`), default options
- **Options:** `parse(text)` with no options — the same default-options measurement used for csv-parse 5.6.0 (batch 3) and 4.16.3 (batch 17)
- **Method:** each case file was fed through the sync `parse` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Both failures are the default record-length check throwing.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | throws `Invalid Record Length: expect 2, got 3 on line 3` |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | throws `Invalid Record Length: expect 2, got 1 on line 2` |
| case-12-crlf-quoted | PASS | |

## Divergence — the record-length check throws, twice

**Mixed endings (case-03).** The file is `a,b\r\nc,d\ne,f\r`. The parser's row separator is `\n` (with `\r\n` handled), so the lone `\r` after `d` is field content — and the relaxed probe shows what it becomes: with `relax_column_count: true` the file parses as `[["a","b"],["c","d\ne","f\r"]]`, the lone `\r` normalized to `\n` inside the field and the trailing `\r` kept as content. That merged row has 3 fields against the 2 the first row establishes, so the default check throws `Invalid Record Length: expect 2, got 3 on line 3`.

**Blank line (case-11).** The blank line parses as one empty field `[""]` — which is correct per se — but the default check demands 2 fields (the width of the first row), so it throws `Invalid Record Length: expect 2, got 1 on line 2`. With `relax_column_count: true` the case passes exactly: `[["a","b"],[""],["c","d"]]`. Same fix as in v5 and v4.

## Relaxed variant

With `relax_column_count: true`, the score is **11/12** — only case-03 still fails (the merged `["c","d\ne","f\r"]` row). Identical to the relaxed scores of csv-parse 5.6.0 and 4.16.3.

## Comparison across csv-parse major versions

| version | default | relaxed |
|---|---|---|
| 4.16.3 (batch 17) | 10/12 | 11/12 |
| 5.6.0 (batch 3) | 10/12 | 11/12 |
| 6.4.1 umbrella `csv` (batch 25, same engine) | 10/12 | 11/12 |
| **7.0.3 (this batch)** | **10/12** | **11/12** |

Four major versions, same score, same two failures, same relaxed fix. The engine's behavior on this corpus has not moved across v4, v5, the v6 umbrella, and v7 — only the packaging changed (v7 ships `lib/` + `dist/cjs` + `dist/esm` with a `./sync` export).

## Notes

- This is a new parser version, not a variant: a new major version of the corpus's central engine, found by a fresh npm search (`csv parse`, second page) after the first search's top 20 were exhausted.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
