# Differential result: node-csv 0.1.2

- **Date:** 2026-12-05
- **Parser:** node-csv 0.1.2 (npm, MIT)
- **Options:** `createParser(",", '"', '"')` — default delimiter, quote and escape pinned explicitly; raw-row mode via `parse(text, callback)`
- **Method:** each case file was fed through the callback API and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two failures, two different bugs in the same small file.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | FAIL | quoted `""` comes back as `null` (undefined): `[["a",null,"b"]]` |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | FAIL | last row is dropped: `[["a","b"]]` instead of `[["a","b"],["c","d"]]` |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | |
| case-12-crlf-quoted | PASS | |

## Divergence — a falsy empty string, and an unconditional pop

**Quoted empty field becomes null (case-06).** The parser is a single regular expression (Ben Nadel's classic, credited in the source). A quoted field lands in capture group 2; the code picks the value with `if (matches[2])` — and an empty quoted field matches group 2 as the empty string, which is falsy, so the code falls through to group 3 (the unquoted alternative), which is `undefined` for a quoted field. The empty string is lost and the field comes back as `null`. A one-character class of bug: truthiness used where presence was meant.

**Last row dropped without a trailing newline (case-09).** The regex matches a phantom empty row after a trailing newline, so the parser ends with an unconditional `csv.pop()` to remove it. When the input has no trailing newline, no phantom row exists — and the pop removes the last real row instead. The file `a,b\nc,d` (no trailing newline) comes back as just `[["a","b"]]`. It is the exact inverse of the phantom-row bug other parsers in this corpus have: instead of inventing a row at the end, this one deletes one.

## What parsed correctly

Everything else, including the cases that usually break parsers: mixed line endings (the delimiter alternation `(,|\r?\n|\r|^)` handles CRLF, LF and lone CR), empty and trailing fields, the blank line (`[""]`, correct), embedded newlines, quoted escapes, the long field, and CRLF inside quotes.

## Notes

- The README's example shows numeric output (`[[1,2,3],[4,5,6]]`); the source has no number coercion anywhere — all values are strings, and the example is just sloppy. This batch measures strings, as the corpus requires.
- Candidate note: `@verii/csv-parser` 1.4.1 was tried first for this batch and excluded before scoring — it only exports `parseToCsv` (JSON to CSV), has no CSV parsing function at all, so there is nothing to measure on this corpus. It is not a 0/12; it is out of scope.
- This is a new parser, not a variant: a regex-based parser from the early Node era (single-file, zero dependencies).
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
