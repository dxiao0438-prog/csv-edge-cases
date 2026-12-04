# Differential result: DuckDB 2.0.1 (`read_csv`)

- **Date:** 2026-12-04
- **Parser:** DuckDB 2.0.1 (PyPI, MIT) — the fourth non-JS parser in this corpus, after Python's standard-library `csv`, pandas and polars. Analytical database engine; `duckdb.read_csv` with `header=False, all_varchar=True` (all columns read as strings, no row consumed as a header)
- **Options:** default, except `header=False` and `all_varchar=True`. Nulls are reported as they come out of the reader — every empty field, quoted or not, comes back `null` — because that is what the reader returns and it is part of what the corpus measures.
- **Method:** each case file was written to a temporary file and fed through `duckdb.read_csv`, and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 7 / 12 passed.** The lowest score in the corpus so far, and the failures come from three different causes, not one.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | throws `InvalidInputException` — dialect sniffing fails on the mixed line endings |
| case-04-empty-fields | FAIL | expected `[["a","","c"],["","",""]]`, got `[["a",null,"c"],[null,null,null]]` |
| case-05-trailing-delimiter | FAIL | trailing empty field is `null`, not `""` |
| case-06-quoted-empty | FAIL | quoted `""` is also `null` — unlike polars, which keeps it as `""` |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | PASS | |

## Divergence — three separate causes

1. **Sniffing fails before parsing starts (case-03).** DuckDB's CSV reader auto-detects the dialect (delimiter, quote, escape) before it reads a row, and mixed CR/LF/CRLF line endings defeat that detection outright — the run throws `InvalidInputException` with a list of suggested fixes. This is the only parser in the corpus that fails case-03 by refusing to start, rather than by mis-splitting. With `strict_mode=False` the same file parses correctly to `[["a","b"],["c","d"],["e","f"]]`, so the tokeniser itself handles the mixed endings; the strict-mode sniffer is the gate. `ignore_errors=True` does not rescue it — the throw happens during sniffing, before any row is read.
2. **Every empty field is null (cases 04, 05, 06).** Unquoted empties and the quoted `""` alike come back `null`. Polars at least kept the quoted `""` as `""`; DuckDB collapses both, so against this corpus the quoted-empty case is lost too. No `nullstr` option exists on `read_csv` in this version to change that.
3. **Blank lines are dropped (case-11).** The blank line vanishes instead of becoming a row, the same behaviour as PapaParse with `skipEmptyLines: true`.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- DuckDB is the fourth non-JS parser tested (after Python stdlib `csv` 11/12, pandas 2.1.4 10/12 and polars 2.2.0 9/12) and the first to score below polars — its empty-field handling is the strictest of the analytical engines (null for quoted-empty too), and it is the only parser whose dialect sniffer refuses a file outright.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
