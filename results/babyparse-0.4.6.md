# Differential result: babyparse 0.4.6

- **Date:** 2026-12-04
- **Parser:** babyparse 0.4.6 (npm, MIT) — the predecessor PapaParse was forked from, tested here as a historical comparison
- **Options:** `header: false`, `delimiter: ","` (explicit — the corpus is comma-delimited by definition, so delimiter auto-detection is out of scope, same as the PapaParse run), `skipEmptyLines: false`
- **Method:** each case file was fed through `Baby.parse` and its `data` rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 1 / 12 passed.** The same profile as PapaParse 5.7.1 — same two systematic divergences, byte for byte on the mixed-endings case.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | extra trailing `[""]` row |
| case-02-embedded-newline | FAIL | extra trailing `[""]` row |
| case-03-crlf-mix | FAIL | rows split at CR only; LF stays inside fields, plus trailing `[""]` |
| case-04-empty-fields | FAIL | extra trailing `[""]` row |
| case-05-trailing-delimiter | FAIL | extra trailing `[""]` row |
| case-06-quoted-empty | FAIL | extra trailing `[""]` row |
| case-07-comma-in-field | FAIL | extra trailing `[""]` row |
| case-08-long-field | FAIL | 10,000-char field intact; extra trailing `[""]` row |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | FAIL | extra trailing `[""]` row |
| case-11-blank-line | FAIL | blank line itself is correct (`[""]`); extra trailing `[""]` row |
| case-12-crlf-quoted | FAIL | extra trailing `[""]` row |

## Divergence 1 — a trailing newline yields an extra `[""]` row

Every input that ends with a record separator gains one extra row of a single empty field. The only passing case (09) is the only one without a trailing newline. Identical to PapaParse 5.7.1, which is expected — PapaParse was forked from this codebase and the row-boundary code is the same.

## Divergence 2 — mixed line endings: only one newline style is honoured

Case-03 input is `a,b` CRLF `c,d` LF `e,f` CR. babyparse returns:

```json
[["a", "b"], ["\nc", "d\ne", "f"], [""]]
```

Byte for byte the same output as PapaParse 5.7.1: it split rows at CR only, the LF after `c,d` stayed inside the field. Inputs with a single consistent line ending parse correctly (case-02, case-12); mixed endings do not.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, and the blank line itself (case-11's middle row is exactly `[""]`) all came through intact. The divergences are about row boundaries, not field content.

## Notes

- The first run of this test left the delimiter to auto-detection and several cases additionally reported "Unable to auto-detect delimiting character". That is a separate concern from the divergences above, so the reported run pins the delimiter explicitly, exactly as the PapaParse run did — which makes the 1/12 directly comparable with PapaParse's 1/12.
- Go's `encoding/csv` was the first choice for this batch, but this machine has no Go toolchain installed, and Perl has no `Text::CSV` module installed; babyparse was chosen instead as the next well-known parser available.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
