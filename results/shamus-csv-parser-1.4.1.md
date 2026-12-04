# Differential result: @shamus03/csv-parser 1.4.1

- **Date:** 2026-12-05
- **Parser:** @shamus03/csv-parser 1.4.1 (npm, MIT) — basic, zero-dependency CSV parser
- **Options:** `parse(text, { separator: "," })` — separator pinned to `","`, raw-row mode; `allowExtraContentAfterQuotedValue` left at its default
- **Method:** each case file was fed through `parse` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** Three failures, two mechanisms: `\r` leaks into fields, and the blank line yields zero fields.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | `[["a","b\r"],["c","d"],["e","f\r"]]` — `\r` kept as field content on the CRLF row and the trailing lone CR |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line comes back as `[]`, not `[""]` |
| case-12-crlf-quoted | FAIL | `[["a\r\nb","c\r"]]` — quoted CRLF preserved, but the `\r` after the closing quote leaks into the last field |

## Divergence — `\n` is the only row terminator

**`\r` leaks into fields (case-03, case-12).** The parser's state machine treats only `\n` as a row terminator (its source checks `str[i] === '\n'` at both the scan loop and the field boundary); `\r` is never special-cased, so it lands in field content wherever it appears at a row edge: the CRLF row's `b\r`, the trailing lone CR's `f\r`, and case-12's `c\r`. The quoted CRLF *inside* a field is preserved correctly — the leak is only at row edges, which makes it easy to miss. Same mechanism as @gregoranders/csv (batch 38), same score, different author.

**Blank line yields zero fields (case-11).** A blank line produces an empty row `[]` instead of one empty field `[""]` — the row exists, but no field is recorded for it. This is the most common single failure in the corpus (csv-parser, neat-csv, fast-csv, csv42, node-csv's neighbour cases, and others all trip on case-11 in one way or another).

## What parsed correctly

Everything else, including the cases that usually break parsers: quoted escapes (`""` handled correctly, unlike batch 38's throw), embedded newlines, empty and trailing fields, quoted-empty fields, commas inside quoted fields, the long field, and the missing trailing newline.

## Notes

- This is a new parser, not a variant: a 93-line, zero-dependency parser the author describes as "mostly just an exercise".
- The `\r` leak is not configurable: the only options are `separator` and `allowExtraContentAfterQuotedValue`; there is no line-ending option. The 9/12 is the default-configuration score, the same basis used for every batch.
- Score note: 9/12 ties @gregoranders/csv (batch 38) and csv-rex (batch 34), but the failure sets differ — gregoranders throws on escaped quotes where this one passes, and this one fails the blank line where gregoranders passes.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
