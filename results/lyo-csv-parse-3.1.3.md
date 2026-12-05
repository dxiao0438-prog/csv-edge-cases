# Differential result: @lyo/csv-parse 3.1.3

- **Date:** 2026-12-05
- **Parser:** [@lyo/csv-parse 3.1.3](https://www.npmjs.com/package/@lyo/csv-parse) (npm) — "browser-compatible version of csv-parse" built automatically with Lyo; a minified UMD bundle of upstream csv-parse 3.1.3, measured through the streaming factory `require("@lyo/csv-parse")(options)`
- **Options:** default options — no `relax_column_count`, no `columns`, no `cast`
- **Method:** each case text was written to a fresh parser stream and rows collected from `readable`/`end` (the package ships no sync API — the adapter wraps the stream in a Promise). Rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 11 / 12 passed — the best csv-parse-lineage score on this corpus.** Only case-03 fails, and the blank line passes where every later version throws.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | `""` escapes handled correctly |
| case-02-embedded-newline | PASS | quoted newline kept, `"1","2"` stay strings |
| case-03-crlf-mix | FAIL | **throws** `Number of columns is inconsistent on line 2` |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | PASS | `""` returns `""` |
| case-07-comma-in-field | PASS | comma inside quotes protected |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | PASS | blank line returns `[""]` — the only csv-parse-lineage measurement where it does |
| case-12-crlf-quoted | PASS | quoted CRLF kept byte-for-byte |

## Divergence — the blank line passes here and throws everywhere later

**Blank line (case-11).** Probe: `csv-parse("a,b\n\nc,d")` returns `[["a","b"],[""],["c","d"]]` exactly as expected. In csv-parse 3.1.3 the record-length check does not fire on the blank line — the empty record is accepted as a one-field row. Every later measurement in this corpus (4.16.3, 5.6.0, 6.4.1 umbrella, 7.0.3, and the @postman fork of 4.0.2) throws on the same input. Somewhere between 3.1.3 and 4.0.0 the check was tightened to count the blank line as a short record. The blank line is the corpus's most version-sensitive case: it passes in v3, throws in v4–v7, and only `relax_column_count` recovers it there.

**Mixed line endings (case-03).** The one failure, and it is the same root as later versions with a different voice: probe `csv-parse("a,b\r\nc,d\ne,f\r")` throws `Number of columns is inconsistent on line 2` — the 3.x message, reported at line 2 where 4.x+ reports "Invalid Record Length: expect 2, got 3 on line 3". A genuinely ragged row (`a,b\nc`) throws the same way, so the check itself is the same shape; only the message and the line counting changed across the rewrite.

**The relaxed probe changes the mode, not the score.** Probe: `relax_column_count: true` gives case-03 as `[["a","b"],["c","d\ne","f\r"]]` — the lone CR kept as field content, the LF row merged — byte-identical to the relaxed output of 4.16.3, 5.6.0, 6.4.1, 7.0.3 and the @postman fork. So relaxed is still 11/12: case-03 fails as a misparse instead of a throw, and nothing else changes, because case-11 already passed. (`relax: true` is not the option in 3.x either — it still throws.)

## Comparison

| parser | score | case-03 | case-11 |
|---|---|---|---|
| **@lyo/csv-parse 3.1.3 (this batch)** | **11/12** | **throws "Number of columns is inconsistent on line 2"** | **passes** |
| csv-parse 4.16.3 / 5.6.0 / 6.4.1 / 7.0.3 / @postman 4.0.2 | 10/12 | throws "Invalid Record Length" | throws "Invalid Record Length" |
| csv-parse 4–7 + `relax_column_count: true` | 11/12 | misparse | passes |
| csvster 0.1.1 | 11/12 | passes | throws `Missing columns` |
| csvster 0.1.1 + `ignoreColumnCount: true` | 12/12 | passes | passes |

Six measurements of one lineage, and the oldest is the best by default: v3 is the only version whose default survives the blank line. The lineage's behaviour on this corpus was not frozen — it regressed one case in the v3→v4 rewrite and never recovered it.

## Notes

- This is a browser-build variant, not a new engine — third of the 4 remaining variants on the 10:45 candidate inventory (all new parsers are done).
- The package ships only the minified bundle (`csv-parse.min.js`) — no `lib/sync`, no source. The main export is the csv-parse 3.x factory function (with a `.Parser` property); the adapter drives it as a stream and awaits `end`, the same pattern batch 31 used for csv-streamify. The README itself warns the automated Lyo build "may have not been properly tested" — on this corpus it behaves exactly like upstream csv-parse 3.1.3.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
