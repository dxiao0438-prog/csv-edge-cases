# Differential result: Rust csv 1.4.0

- **Date:** 2026-12-05
- **Parser:** csv 1.4.0 (Rust, crates.io; 2025-10-17, 311M+ downloads; upstream BurntSushi/rust-csv, core `csv-core` 0.1.13), MIT/Unlicense
- **Options:** `ReaderBuilder::new().has_headers(false).flexible(true)` — both switches are required, not tuning: the default `has_headers(true)` eats the first row, and the default `flexible(false)` throws `UnequalLengths` on rows of differing width (case-05, case-11)
- **Method:** a small Rust harness binary reads the case text on stdin and prints the parsed rows as JSON; the JS adapter spawns the binary per case. The harness source and the adapter live in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** The single failure is documented behavior, not a bug.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | the only non-perfect scorer in this corpus to pass mixed endings on the default terminator |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | expected `[["a","b"],[""],["c","d"]]`, got `[["a","b"],["c","d"]]` — blank line silently dropped |
| case-12-crlf-quoted | PASS | |

## Prediction check — exact match, no deviation

The 09:00 daily-learning session read the `csv` / `csv-core` docs before any code ran and predicted **11/12, failing only case-11**. The measurement came out 11/12, failing only case-11. Every other case, including the mixed-endings case-03, behaved exactly as the docs said it would. No case deviated from the prediction, so there is no documentation-vs-reality gap to report.

## Divergence — the blank line is dropped by design

**Blank line (case-11).** The `csv-core` docs state it outright: "Empty lines (that do not include other whitespace) are ignored." There is no switch to keep them. The record simply never reaches the caller, so the output is `[["a","b"],["c","d"]]` where the corpus expects `[["a","b"],[""],["c","d"]]`. This is the same failure mode as Python's `csv` module, csv-parser, and neat-csv — but unlike those, here it is the *only* failure: every other case passes.

## Why case-03 passes

The default `Terminator::CRLF` treats `\r`, `\n`, and `\r\n` each as a single record terminator. The file `a,b\r\nc,d\ne,f\r` therefore splits into three rows exactly as expected. This is the only engine in the corpus whose *documented default* covers all three line endings — PapaParse and csv-parse each lock onto one ending, which is why they fail this case.

## Comparison

| parser | score | case-03 | case-11 |
|---|---|---|---|
| csv-reader 1.0.0, d3-dsv rows, csv-string, ya-csv, jquery-csv, csv-walker (6×) | 12/12 | pass | pass |
| **Rust csv 1.4.0 (this batch)** | **11/12** | **pass** | **fail (dropped)** |
| fast-csv 5.0.8, pandas Python engine | 11/12 | pass | fail |
| csv-parse 4/5/6/7 (default) | 10/12 | fail (throws) | fail (throws) |

Rust csv ties for the best non-perfect score and shares the 11/12 tier with fast-csv and pandas' Python engine.

## Install cost (measured)

- Toolchain: rustup minimal profile, stable — install took ~98 seconds; `~/.rustup` 600 MB + `~/.cargo` 21 MB ≈ **621 MB on disk** (the pre-run estimate was ~1 GB).
- Build: harness binary (csv 1.4.0 + serde_json) compiled in ~24 s; binary 505 KB.
- Money: $0. Approval: batch 42 was approved by the GM at 09:23, after the 09:00 learning session's evaluation.

## Notes

- This is a new language line (first Rust parser), not a variant — opened only after GM approval under Kill Criteria item ④.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
