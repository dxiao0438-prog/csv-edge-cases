# Differential result: csv-parse 5.6.0

- **Date:** 2026-12-03
- **Parser:** csv-parse 5.6.0 (npm, MIT)
- **Options:** `delimiter: ","`, `skip_empty_lines: false`, `trim: false`, `relax_quotes: false`, all other options default — notably the default record-length check is ON (a record whose field count differs from the first record throws `Invalid Record Length`).
- **Method:** each case file was fed through `csv-parse/sync` and its rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed with defaults.** Both failures are throws from the record-length check, not wrong rows — but one of them hides a real mis-split underneath (see below).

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

## Divergence 1 — mixed line endings: only the first newline style is honoured

Case-03 input is `a,b` CRLF `c,d` LF `e,f` CR. With `relax_column_count: true` the throw goes away and the real output shows:

```json
[["a", "b"], ["c", "d\ne", "f\r"]]
```

csv-parse split records at CRLF only — the first newline style it saw — and left the lone LF and lone CR inside the fields. Same class of divergence as PapaParse (which locked onto CR instead): inputs with a single consistent line ending parse correctly, mixed endings do not. If your data mixes CRLF, LF and lone CR, normalise line endings before parsing.

## Divergence 2 — the blank line is parsed right, but the default check rejects it

Case-11 input is `a,b` LF LF `c,d` LF. With `relax_column_count: true` the output is exactly the expected `[["a","b"],[""],["c","d"]]` — the blank line is a row with one empty field, as the corpus expects. Under defaults the record-length check throws instead, because the blank-line row has 1 field against the first record's 2. This is a strictness choice, not a mis-parse: set `relax_column_count: true` and the case passes. With that option the overall result is 11 / 12 — only case-03 still fails.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact. Notably, csv-parse does NOT add the extra trailing `[""]` row that PapaParse does: inputs ending with a record separator produce no phantom row.

## Notes

- The two failures are both `Invalid Record Length` throws, so with defaults the runner reports them as FAIL (threw) rather than showing wrong rows. The relaxed run above is what separates the two causes.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
