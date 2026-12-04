# Differential result: nest-csv-parser 2.0.4

- **Date:** 2026-12-05
- **Parser:** nest-csv-parser 2.0.4 (npm, MIT) — NestJS wrapper around mafintosh's `csv-parser` (bundled engine: csv-parser 2.3.3)
- **Options:** `csvParser.parse(stream, Row, null, null, { separator: ",", headers: false })` — separator pinned to `","`, raw-row mode, wrapper defaults otherwise
- **Method:** each case file was fed to the wrapper's stream API as a one-chunk `Readable`, and the returned Entity instances mapped back to arrays with `Object.values`. The adapter lives in the project's persistent adapters folder (not /tmp, which gets wiped) and is not committed to the repo because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed.** Only the blank line fails.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line comes back as `[]`, not `[""]` |
| case-12-crlf-quoted | PASS | |

## Divergence — only the blank line

The single failure is the same one bare `csv-parser` 3.2.1 has (batch 7): a blank line yields zero fields (`[]`) instead of one empty field (`[""]`). Everything else — quoted escapes, embedded newlines, mixed line endings, empty and trailing fields, the long field, the missing trailing newline, CRLF inside quotes — parses byte-exact.

## What the wrapper changes (nothing, on this corpus)

This batch is a wrapper variant, not a new engine: `nest-csv-parser` is a thin NestJS injectable over `csv-parser`. Two of its defaults are worth noting because they would sink the score if left in place:

- **Default separator is `";"`** (`csv({ strict: true, separator: ';', ...csvConfig })`). Left at `";"`, every comma-separated case would come back as a single unsplit field. The 11/12 above pins `separator: ","`, the same convention used for every batch in this corpus.
- **Default `strict: true` is neutralized in raw-row mode.** csv-parser 2.3.3 forces `strict = false` when `headers: false` is passed (its own comment: "enforce, as the column length check will fail if headers:false"), so the wrapper's strict default has no effect here. In header mode it would reject rows whose field count differs from the header row.
- **The Entity mapping layer is transparent.** Each row passes through class-transformer's `classToPlain` / `plainToClass` into a bare `Row` class instance; `Object.values` recovers the fields in order, byte-identical to the bare engine's arrays.

## Comparison with bare csv-parser 3.2.1 (batch 7)

Same score (11/12), same single failure (case-11). The engine version difference (2.3.3 bundled here vs 3.2.1 measured directly) shows no difference on this corpus, and neither does the NestJS wrapper layer. The wrapper's value is the NestJS integration (dependency injection, `@CsvKey` remapping, stream-in/entity-out API), not different tokenization.

## Notes

- This is a wrapper variant: batches 28–35 were eight consecutive new parsers, so one variant keeps the variant share at or below the one-third ceiling set in the 2026-12-04 review.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
