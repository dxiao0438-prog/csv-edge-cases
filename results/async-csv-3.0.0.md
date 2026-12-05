# Differential result: async-csv 3.0.0

- **Date:** 2026-12-05
- **Parser:** [async-csv 3.0.0](https://www.npmjs.com/package/async-csv) (npm) — "TypeScript / JavaScript async-await wrapper for the csv package"; a Promise wrapper around the adaltas `csv` umbrella (csv 6.6.4, csv-parse 7.0.3 under the hood). Measured through the named export `parse(input)`, which returns a Promise of `string[][]`
- **Options:** default options — no `relax_column_count`, no `columns`, no `cast`
- **Method:** each case text was awaited through `parse(text)` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed — byte-for-byte identical to the bare csv umbrella (batch 25) and to csv-parse 7.0.3 (batch 41).** Same score, same two failures, same error messages. The Promise wrapper adds zero parsing delta.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | `""` escapes handled correctly |
| case-02-embedded-newline | PASS | quoted newline kept, `"1","2"` stay strings |
| case-03-crlf-mix | FAIL | **throws** `Invalid Record Length: expect 2, got 3 on line 3` |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | PASS | `""` returns `""` |
| case-07-comma-in-field | PASS | comma inside quotes protected |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | FAIL | **throws** `Invalid Record Length: expect 2, got 1 on line 2` |
| case-12-crlf-quoted | PASS | quoted CRLF kept byte-for-byte |

## Divergence — the wrapper is transparent

**Identical failures (case-03, 11).** Both failures are the default record-length check throwing `Invalid Record Length`, with messages identical to csv-parse 7.0.3, csv 6.4.1, csv-parse 5.6.0, csv-parse 4.16.3 and the @postman fork. The check fires because the parser counts columns per record and the two cases break rectangularity: case-03's mixed line endings make the third line look like a 3-column record, case-11's blank line looks like a 1-column record. This is the sixth csv-parse-lineage measurement with exactly this failure pair — the wrapper makes it seven counting the fork, and the only lineage member that escapes it is the v3 bundle (batch 52), where the blank line passes.

**The relaxed probe matches too.** Probe: `relax_column_count: true` gives 11/12 — case-11 passes exactly (`[["a","b"],[""],["c","d"]]`), case-03 still fails with the identical output every version gives: `[["a","b"],["c","d\ne","f\r"]]` (the lone CR is kept as field content, the LF row merges). The wrapper passes options straight through to the underlying parser; nothing is intercepted, renamed or defaulted differently.

**What the wrapper actually is.** async-csv is a thin TypeScript-compiled Promise shell: `parse`, `stringify`, `transform` and `generate` each return a Promise and forward options unchanged to the `csv` package. Its dependency is `csv: ^6.6.4`, which resolves here to csv 6.6.4 over csv-parse 7.0.3 — the same engine batch 41 measured directly. The measurement therefore doubles as a regression check that the umbrella did not drift between 6.4.1 (batch 25) and 6.6.4: it did not.

## Comparison

| parser | score | case-03 / case-11 |
|---|---|---|
| csv 6.4.1 umbrella (batch 25) | 10/12 | throws / throws |
| csv-parse 7.0.3 (batch 41) | 10/12 | throws / throws |
| @postman/csv-parse 4.0.2 (batch 51) | 10/12 | throws / throws |
| **async-csv 3.0.0 (this batch)** | **10/12** | **throws / throws — identical messages** |
| @lyo/csv-parse 3.1.3 (batch 52) | 11/12 | throws / passes |
| csv-parse 4–7 + `relax_column_count: true` | 11/12 | misparse / passes |
| csvster 0.1.1 + `ignoreColumnCount: true` | 12/12 | passes / passes |

Seven measurements of one lineage, one failure signature, one option that moves it. The wrapper changes the call shape (Promise instead of callback/stream) and nothing else — the right way to measure a wrapper is to confirm it adds no delta, and that is what this batch does.

## Notes

- This is a wrapper variant, not a new engine — fourth and last of the 4 remaining variants on the 10:45 candidate inventory (all new parsers are done). **This is the 40th and final batch under the Kill Criteria cap (14–53); no further parsers will be measured.**
- The adapter is a one-liner: the runner already awaits async parsers, so `parse(text)` is forwarded directly to async-csv's `parse`.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
