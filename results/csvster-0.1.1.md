# Differential result: csvster 0.1.1

- **Date:** 2026-12-05
- **Parser:** [csvster 0.1.1](https://www.npmjs.com/package/csvster) (npm) — "quick and simple CSV reader and writer", zero dependencies; measured through the static `Csvster.read(text, options)` API
- **Options:** `Csvster.read(text, { delimiter: "," })` — everything else at default: `header: false`, `trim: true`, `cast: false`, `skipEmptyLines: false`, `ignoreColumnCount: false` (the delimiter is pinned, the rest are the shipped defaults)
- **Method:** each case text was fed through `Csvster.read` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** The only failure is not tokenisation — it is a strictness check that throws.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | `""` escapes handled correctly |
| case-02-embedded-newline | PASS | quoted newline kept, `"1","2"` stay strings (`cast: false` default) |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split rows |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | PASS | `""` returns `""`, no double-count (unlike csv-lite) |
| case-07-comma-in-field | PASS | comma inside quotes protected |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | FAIL | **throws** `Missing columns` (code `missing-columns`) |
| case-12-crlf-quoted | PASS | quoted CRLF kept byte-for-byte |

## Divergence — the blank line trips a column-count check

**The throw (case-11).** csvster validates that every row has the same column count as the first row, unless `ignoreColumnCount: true`. A blank line tokenises to a single empty field `[""]` — one column against the first row's two — so the check throws `Missing columns` and the whole parse fails. Probe: `Csvster.read("a,b\n\nc,d")` throws; `Csvster.read("a,b\nc")` (a genuinely ragged row) throws the same way, so the check is not blank-line-specific — it is a strict rectangularity rule applied to every row.

**One option flips it to 12/12.** Probe: `Csvster.read("a,b\n\nc,d", { ignoreColumnCount: true })` returns exactly `[["a","b"],[""],["c","d"]]` — the blank line is `[""]`, exactly as expected. With that single option csvster joins the six perfect scorers. This is the corpus's cleanest "one option away from perfect" case: the tokeniser is right on all twelve, the gatekeeper rejects one.

**The other option does not help.** Probe: `skipEmptyLines: true` returns `[["a","b"],["c","d"]]` — the blank line is skipped outright, so case-11 still fails, just silently instead of by throw. `skipEmptyLines` and `ignoreColumnCount` answer different questions (drop the row vs tolerate the width), and only the second one matches the expected output.

## Comparison

| parser | score | what the blank line does |
|---|---|---|
| 6 perfect scorers | 12/12 | blank line returns `[""]` |
| csv-parse 5.6.0 / 4.16.3 / 7.0.3 (default) | 10/12 | throws `Invalid Record Length` |
| **csvster 0.1.1 (this batch)** | **11/12** | **throws `Missing columns` — same shape, one column short instead of one row short** |
| csvster 0.1.1 + `ignoreColumnCount: true` | 12/12 | blank line returns `[""]` |
| csv-parse + `relax_column_count: true` | 11/12 | blank line passes, case-03 still fails |

csvster and csv-parse fail case-11 for the same reason (a strictness check, not tokenisation), but csvster's tokeniser is stronger underneath: relaxing its check recovers all twelve, while relaxing csv-parse's recovers only eleven — csv-parse still mishandles the mixed line endings of case-03.

## Notes

- This is a new parser, not a variant — second on the 10:45 candidate inventory's remaining list (npm `csv reader` search, second page).
- `cast: false` is the default, so numeric strings stay strings; probe `cast: true` returns `[[1,2]]` for `"1,2"`, the same coercion csv-lite does unconditionally. Not measured — the default is what the corpus scores.
- `trim: true` is also the default (trims whitespace around unquoted values and around quotes); the corpus has no leading/trailing spaces, so it costs nothing here.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
