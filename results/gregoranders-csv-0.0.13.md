# Differential result: @gregoranders/csv 0.0.13

- **Date:** 2026-12-05
- **Parser:** @gregoranders/csv 0.0.13 (npm, MIT) — small TypeScript state-machine parser
- **Options:** default configuration (`new Parser()`) — field separator `","`, line separator `"\n"`, quote `"`; raw-row mode via `parser.parse(text)`
- **Method:** each case file was fed through `parser.parse` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** Three failures, two mechanisms: doubled quotes throw, and `\r` leaks into fields.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | throws `Invalid CSV at 0:5` — any `""` escaped quote is a parse error |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | `[["a","b\r"],["c","d"],["e","f\r"]]` — `\r` kept as field content on CRLF rows and the trailing lone CR |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | PASS | |
| case-12-crlf-quoted | FAIL | `[["a\r\nb","c\r"]]` — quoted CRLF preserved, but the `\r` after the closing quote leaks into the last field |

## Divergence — doubled quotes throw, `\r` is content

**Escaped quotes throw (case-01).** The case-01 file is `a,"b""c",d\n` — a quoted field containing one RFC 4180 doubled quote. The parser's quote-state machine has no escape handling: it throws `Invalid CSV at 0:5`, at the second `"` of the pair. Probes confirm it is not the position that matters: `"a""b",c` throws at 0:3 and `"a""b"` throws at 0:3 — any `""` anywhere in a quoted field is a hard error. This is the second parser in the corpus to fail by throwing rather than mis-parsing (the first was udsv), and the only one whose throw is triggered by the most basic RFC 4180 feature.

**`\r` leaks into fields (case-03, case-12).** The line separator is a fixed configuration value, default `"\n"`. The parser splits rows on `\n` only, so any `\r` that precedes a `\n` — or sits at end of input — stays in the field: the CRLF row's `b\r`, the trailing lone CR's `f\r`, and case-12's `c\r` (the row ends `...c\r\n`, the `\r` landing after the closing quote). The quoted CRLF *inside* a field is preserved correctly, which makes the leak easy to miss: the parser handles CRLF inside quotes and fails on CRLF at the row edge.

## What parsed correctly

Everything else: embedded newlines, empty and trailing fields, quoted-empty fields, commas inside quoted fields, the long field, the missing trailing newline, and the blank line (`[""]`, correct).

## Notes

- This is a new parser, not a variant: a hand-written TypeScript state machine, zero dependencies.
- The `\r` leak is configurable in principle (`lineSeparator` is a constructor option), but there is no single setting that fixes mixed endings: `"\r\n"` would break LF rows the same way `"\n"` breaks CRLF rows, and a lone CR would still leak. The 9/12 is the default-configuration score, the same basis used for every batch.
- The `""` throw is not configurable: there is no escape option in the configuration at all.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
