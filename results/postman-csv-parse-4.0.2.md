# Differential result: @postman/csv-parse 4.0.2

- **Date:** 2026-12-05
- **Parser:** [@postman/csv-parse 4.0.2](https://www.npmjs.com/package/@postman/csv-parse) (npm) — Postman's fork of csv-parse at the 4.0.x line; measured through the sync API `require("@postman/csv-parse/lib/sync")`, the same entry point batch 17 used for upstream csv-parse 4.16.3
- **Options:** default options — no `relax_column_count`, no `columns`, no `cast` (the fork's only change, a `cast`-option regexp fix, is not exercised by the defaults)
- **Method:** each case text was fed through the sync API and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed — byte-for-byte identical to upstream csv-parse 4.16.3 (batch 17).** Same score, same two failures, same error messages.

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

## Divergence — the fork changes nothing on this corpus

**Identical failures (case-03, 11).** Both failures are the default record-length check throwing `Invalid Record Length`, with messages identical to upstream csv-parse 4.16.3, 5.6.0 and 7.0.3. The check fires because the parser counts columns per record and the two cases break rectangularity: case-03's mixed line endings make the third line look like a 3-column record, case-11's blank line looks like a 1-column record. This is the fourth csv-parse-lineage measurement with exactly this failure pair (v4, v5, v6 umbrella, v7) — the fork makes it five.

**The relaxed probe matches too.** Probe: `relax_column_count: true` gives 11/12 — case-11 passes exactly (`[["a","b"],[""],["c","d"]]`), case-03 still fails with the identical output upstream gives: `[["a","b"],["c","d\ne","f\r"]]` (the lone CR is kept as field content, the LF row merges). The fork's relaxed behaviour is indistinguishable from csv-parse 7.0.3's.

**What the fork actually changed.** The changelog's top entry, version 4.0.2, is a single security fix: "remove regexp vulnerable to DOS in cast option, npm report 69742". Nothing in the tokenizer, the record-length check, or the line-ending handling differs from the upstream 4.0.x line. The fork exists so Postman can ship a patched dependency, not to change parsing behaviour — and on this corpus, that is exactly what the measurement shows: a security patch with zero parsing delta.

## Comparison

| parser | score | case-03 / case-11 |
|---|---|---|
| csv-parse 4.16.3 (batch 17) | 10/12 | throws / throws |
| csv-parse 5.6.0 (batch 3) | 10/12 | throws / throws |
| csv 6.4.1 umbrella (batch 25) | 10/12 | throws / throws |
| csv-parse 7.0.3 (batch 41) | 10/12 | throws / throws |
| **@postman/csv-parse 4.0.2 (this batch)** | **10/12** | **throws / throws — identical messages** |
| csvster 0.1.1 (batch 48) | 11/12 | passes / throws `Missing columns` |
| csvster 0.1.1 + `ignoreColumnCount: true` | 12/12 | passes / passes |

Five measurements across four versions and one fork, one failure signature. The csv-parse lineage has been behaviourally frozen on this corpus since v4: the only thing that ever moved the score was the `relax_column_count` option, and it moves every version to exactly 11/12.

## Notes

- This is a fork variant, not a new engine — second of the 4 remaining variants on the 10:45 candidate inventory (all new parsers are done).
- The main export is the streaming `Parser` class only; the sync API lives at `lib/sync` and is a plain function, the same shape as upstream csv-parse 4's sync API. The adapter uses it directly.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
