# Differential result: PapaParse 5.7.1 with skipEmptyLines "greedy"

- **Date:** 2026-12-05
- **Parser:** PapaParse 5.7.1 (npm, MIT)
- **Options:** `header: false`, delimiter pinned to `","`, `skipEmptyLines: "greedy"`, `dynamicTyping: false` — otherwise identical to the default and `skipEmptyLines: true` measurements
- **Method:** each case file was fed through `Papa.parse` and the returned `data` rows compared as-is. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** Three failures: the mixed-endings row, the all-empty row, and the blank line.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | `[["a","b"],["\nc","d\ne","f"]]` — the parser guesses `\r` as the row separator, so LF rows merge and carry leading `\n` |
| case-04-empty-fields | FAIL | the `,,` all-empty row is dropped entirely: `[["a","","c"]]` |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped: `[["a","b"],["c","d"]]` |
| case-12-crlf-quoted | PASS | |

## Divergence — greedy costs a row that "true" keeps

**All-empty row dropped (case-04).** `skipEmptyLines: "greedy"` skips lines that are empty or contain only whitespace — and PapaParse treats a row of all-empty fields (`["","",""]`) as empty, so the `,,` row disappears. With `skipEmptyLines: true` (batch 16) that row survives, because `true` only drops lines with no characters at all. Greedy's extra aggressiveness is a real behavioral difference, not just a stricter version of the same rule: it changes what counts as "empty" from the line to the row.

**Mixed endings (case-03).** Same root cause as the default and `true` measurements: PapaParse guesses the newline from the input, and on `a,b\r\nc,d\re,f\r` it settles on `\r` alone as the row separator — the LF-terminated rows merge into one row whose fields carry leading `\n` (`["\nc","d\ne","f"]`). The CRLF row itself parses correctly.

**Blank line (case-11).** Dropped, as with `true`. The tail-newline phantom row is gone in both modes (which is why cases 01, 02, 05–10, 12 all pass here after failing in the default run).

## The three skipEmptyLines settings, side by side

| setting | score | fails |
|---|---|---|
| default (`false`) | 1/12 | everything with a trailing newline (phantom `[""]` row) + case-03 |
| `true` | 10/12 | case-03, case-11 |
| `"greedy"` | 9/12 | case-03, case-04, case-11 |

Greedy is strictly worse than `true` on this corpus: it fixes nothing `true` misses and loses the all-empty row. The option exists for inputs with whitespace-only lines; this corpus has none, so the only visible difference is the extra dropped row.

## Notes

- This is a configuration variant, not a new parser: the third and last value of PapaParse's `skipEmptyLines` option, completing the trio (default 1/12, `true` 10/12, `"greedy"` 9/12). Variant share since the 2026-12-04 review: 2 variants (nest-csv-parser, this one) in 13 batches, within the one-third ceiling.
- Candidate note: two further npm candidates were tried first for this batch and excluded before scoring. `csv-validator` 0.0.3 is only a thin wrapper over `csvtojson` (batch 6) plus a row validator — header-only, file-only, no tokenization of its own, so measuring it would re-measure csvtojson. `@velocitycareerlabs/csv-parser` 1.26.8 only exports `parseToCsv` (JSON to CSV), same as `@verii/csv-parser` — no CSV parsing function, out of scope. Neither counts as 0/12 or takes a batch number.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
