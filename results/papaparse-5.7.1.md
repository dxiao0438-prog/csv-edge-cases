# Differential result: PapaParse 5.7.1

- **Date:** 2026-12-03
- **Parser:** PapaParse 5.7.1 (npm, MIT)
- **Options:** `header: false`, `delimiter: ","` (explicit — the corpus is comma-delimited by definition, so delimiter auto-detection is out of scope), `skipEmptyLines: false`, `dynamicTyping: false`
- **Method:** each case file was fed through `Papa.parse` and its `data` rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 1 / 12 passed.** Two systematic divergences, both reproducible:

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
| case-11-blank-line | FAIL | extra trailing `[""]` row |
| case-12-crlf-quoted | FAIL | extra trailing `[""]` row |

## Divergence 1 — a trailing newline yields an extra `[""]` row

Every input that ends with a record separator gains one extra row of a single empty field. The only passing case (09) is the only one without a trailing newline. In practice most consumers ignore or filter this row, but a strict row-count comparison fails on 11 of 12 cases. `skipEmptyLines: true` removes it — at the cost of also dropping genuinely blank lines (case-11 would then differ the other way).

## Divergence 2 — mixed line endings: only one newline style is honoured

Case-03 input is `a,b` CRLF `c,d` LF `e,f` CR. PapaParse returns:

```json
[["a", "b"], ["\nc", "d\ne", "f"], [""]]
```

It split rows at CR only: the LF after `c,d` stayed inside the field, and the row came out as `["\nc", "d\ne", "f"]`. Observed behaviour is consistent with PapaParse locking onto the first newline style it sees and applying it uniformly — inputs with a single consistent line ending parse correctly (case-02, case-12), mixed endings do not. If your data mixes CRLF, LF and lone CR, normalise line endings before parsing.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, CRLF inside quotes, empty and quoted-empty fields, commas inside quoted fields, and the 10,000-character field all came through intact. The divergences are about row boundaries, not field content.

## Notes

- With `delimiter` left to auto-detection, several cases additionally report "Unable to auto-detect delimiting character" — that is why the adapter pins the delimiter explicitly. Auto-detection is a separate concern from the divergences above.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, `dynamicTyping` coercion, trimming, or non-comma delimiters.
