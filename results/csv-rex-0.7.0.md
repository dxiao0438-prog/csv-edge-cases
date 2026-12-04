# Differential result: csv-rex 0.7.0

- **Date:** 2026-12-05
- **Parser:** csv-rex 0.7.0 (npm, MIT)
- **Options:** `header: false`, delimiter pinned to `","` (`parse(text, { header: false, delimiterChar: "," })`); newline detection left on its default (auto-detect from the first 1024 characters)
- **Method:** each case file was fed through the default `parse` export and the rows compared with `cases.json`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** Three failures, three different causes.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | one detected newline char for the whole input: `[["a","b"],["c","d\ne","f\r"]]` — the lone `\r` and lone `\n` rows merge |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | FAIL | throws `newlineCharUnknown` — no newline inside the first 1024 characters, so detection fails outright |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line comes back as `null`, not `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence — one newline char, one error slot, one detection window

**Mixed endings (case-03).** The parser auto-detects a single newline character from the first 1024 characters and then uses it for every row. With mixed endings it detects `\r\n`, so the `\r`-only and `\n`-only rows never split: "c,d\re,f\n" collapses into one row with an embedded `\n` and a trailing `\r`. A probe shows pinning `newlineChar: "\n"` does not fix it either — the CRLF rows then keep a trailing `\r` and the CR row still merges (`[["a","b\r"],["c","d\re","f"]]`). No single newline setting passes this case.

**Long field (case-08).** The 10,000-character field contains no newline in the first 1024 characters, so auto-detection finds nothing and the parser throws `newlineCharUnknown` instead of falling back to a default. Pinning `newlineChar: "\n"` makes the case pass, confirming the throw is purely a detection-window failure.

**Blank line (case-11).** The default `errorOnEmptyLine: true` turns the blank line into an error record, and the error record's missing data surfaces as `null` in the returned array — `[["a","b"],null,["c","d"]]`. A probe shows `errorOnEmptyLine: false` does not recover the row either: the blank line is then skipped outright, `[["a","b"],["c","d"]]`. Either way the blank line never comes back as `[""]`.

## What parsed correctly

Everything else: quoted escapes, embedded newlines, empty and quoted-empty fields, commas inside quoted fields, the missing trailing newline, and CRLF inside quotes.

## Notes

- This is a new parser, not a variant: csv-rex is a regex/detection-based parser with `parse`, `parseMini` and `format` entry points. Its default `header: true` eats the first row as headers (the 0/12 shape seen elsewhere in this corpus); this batch measures the raw-row mode with `header: false`, the same choice made for fast-csv's primary measurement.
- The three failures are independent mechanisms — detection, error-as-null, and a detection window — which is why this 9/12 sits apart from polars' 9/12 (one cause: unquoted empties become null) despite the same score.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
