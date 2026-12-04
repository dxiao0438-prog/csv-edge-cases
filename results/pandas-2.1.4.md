# Differential result: pandas 2.1.4 (`read_csv`)

- **Date:** 2026-12-04
- **Parser:** pandas 2.1.4 (BSD-3-Clause), `pd.read_csv` with the default C engine — the second non-JS parser in this corpus, after Python's standard-library `csv`
- **Options:** `header=None, dtype=str, keep_default_na=False, na_filter=False, engine="c"`, all other options default
- **Method:** each case file was fed to `read_csv` through `StringIO` and the resulting rows compared with `cases.json`. Empty fields stay `""` (rather than NaN) because of `na_filter=False`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two divergences: the blank line is dropped, and CRLF inside a quoted field is normalised to LF.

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
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | FAIL | CRLF inside quotes normalised to LF |

## Divergence 1 — a blank line is dropped, and cannot be kept as `[""]`

Case-11 input is `a,b` LF LF `c,d` LF. pandas returns `[["a","b"],["c","d"]]` — the blank line vanishes under the default `skip_blank_lines=True`. With `skip_blank_lines=False` it reappears, but padded to the table width as `["",""]` (verified separately on case-11), the same shape SheetJS produced. There is no option that yields the expected `[""]`: the DataFrame model, like the spreadsheet model, has no row with fewer cells than the table width.

## Divergence 2 — CRLF inside a quoted field becomes LF

Case-12 input is a quoted field containing a literal CRLF (`"a\r\nb",c`). pandas returns `[["a\nb","c"]]` — the CRLF inside the quotes is normalised to a bare LF, the same normalisation SheetJS did. Every other parser tested so far preserved the CRLF byte-for-byte inside quoted fields.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed CRLF/LF/CR line endings as row separators, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- pandas is a table, not a tokenizer: `read_csv` returns a DataFrame, so short rows are padded and blank lines are skipped or padded — the same model constraint as SheetJS, with a different default (drop vs pad).
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
