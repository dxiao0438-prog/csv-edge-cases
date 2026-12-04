# Differential result: csv-parse 4.16.3 (sync API)

- **Date:** 2026-12-04
- **Parser:** csv-parse 4.16.3 (npm, MIT) — the previous major version of the parser tested in csv-parse-5.6.0.md, run through its sync API (`csv-parse/lib/sync.js`, the v4 entry point; v4 has no `csv-parse/sync` subpath)
- **Options:** default (`parseSync(text, {})`)
- **Method:** each case file was fed through the sync `parse` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Both failures throw `Invalid Record Length` under the default record-length check — the same two cases, for the same reasons, as csv-parse 5.6.0 with defaults.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | throws `Invalid Record Length: expect 2, got 3 on line 3` |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | throws `Invalid Record Length: expect 2, got 1 on line 2` |
| case-12-crlf-quoted | PASS | |

## Divergence — the default length check throws on uneven rows

Both failures are the record-length check, not the tokeniser. Case-03's mixed line endings are split on CRLF only, so the lone-CR record merges with the next line and the row comes out 3 fields wide; case-11's blank line is a 1-field row against a 2-field table. With `relax_column_count: true` the run scores 11/12, and case-03 comes out `[["a","b"],["c","d\ne","f\r"]]` — byte-identical to the 5.6.0 relaxed run. In other words, on this corpus v4 and v5 behave identically, default and relaxed alike; the major-version bump changed nothing the corpus can see.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row.

## Notes

- The v4 sync import is awkward from ESM: `csv-parse/sync` does not exist in v4, and `csv-parse/lib/sync` needs the `.js` extension and exports the function itself (not a named `parse` export) — two adapter fixes before the first real run.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
