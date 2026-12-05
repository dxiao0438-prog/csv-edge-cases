# Differential result: csv-streamer 2.0.3

- **Date:** 2026-12-05
- **Parser:** csv-streamer 2.0.3 (npm, MIT) — Node Stream API reader, zero dependencies, second streaming parser in this corpus after csv-streamify (batch 31)
- **Options:** `new Reader({ headers: false, delimiter: "," })` — the only two options the library has; `headers` defaults to `true` (eats the first row), so it must be switched off to measure raw rows
- **Method:** each case text was written into the stream and the emitted rows collected, resolving on `end` and rejecting on `error` (same stream-wrapper pattern as the csv-streamify batch). The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed.** Three failures, two mechanisms.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | |
| case-04-empty-fields | FAIL | `a,,c` → `["a",null,"c"]`; `,,` → `[null,null,null]` — unquoted empty fields become `null` |
| case-05-trailing-delimiter | FAIL | `a,b,` → `["a","b",null]` — trailing empty field becomes `null` |
| case-06-quoted-empty | PASS | quoted `""` stays `""` |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | throws `Invalid array length` (error event, no message) — the blank line produces no row |
| case-12-crlf-quoted | PASS | |

## Divergence 1 — unquoted empty fields become null

**Empty fields (case-04, case-05).** Every unquoted empty field is returned as `null` instead of `""`. The source makes it explicit: the field parser maps an empty match to `null` (`strMatchedValue = (arrMatches[3].length > 0) ? arrMatches[3] : null`), and a trailing empty field is pushed as `null` directly. There is no option to change this — the library's only options are `delimiter` and `headers`.

Notable split: quoted `""` (case-06) stays `""` and passes, while unquoted empties become `null`. That is the exact mirror image of polars, which nulls both quoted and unquoted empties, and the opposite of csvsync, which keeps unquoted empties but turns quoted `""` into a literal `"`. Three parsers, three different answers to "what is an empty field".

## Divergence 2 — a blank line throws

**Blank line (case-11).** A blank line makes the stream emit an `error` event with the message `Invalid array length` (the runner reports it as "(threw: undefined)" because the error carries no message). A probe shows the stream still emits the rows around the blank line and then ends — the error is emitted in addition to the data, not instead of it — but in a promise-wrapped adapter the error rejects the parse, so the case fails. The blank line itself produces no row. No option repairs it.

## Comparison

| parser | score | case-04/05 | case-11 |
|---|---|---|---|
| 6 perfect scorers | 12/12 | pass | pass |
| Rust csv 1.4.0, fast-csv, pandas Python | 11/12 | pass | fail (dropped) |
| csvsync 1.3.3 | 10/12 | pass | pass |
| **csv-streamer 2.0.3 (this batch)** | **9/12** | **fail (`null`)** | **fail (throws)** |
| polars 2.2.0, @gregoranders/csv, @shamus03/csv-parser | 9/12 | fail (`null` for polars) | fail (various) |

csv-streamer ties polars at 9/12 with a completely different failure set: polars fails on nulls plus case-03/12, csv-streamer fails on nulls plus the blank-line throw while passing case-03 and case-12.

## Notes

- This is a new parser, not a variant — found by the 10:45 candidate inventory (npm `csv reader` search, second page).
- Performance note: the 12-case run took ~28 seconds through the runner, far slower than the other stream parser in this corpus (csv-streamify, batch 31) — the README's "great performance" claim does not hold on this workload. The slowness does not affect the score, only the runtime.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
