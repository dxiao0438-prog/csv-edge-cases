# Differential result: csv-iter-parse 0.1.3

- **Date:** 2026-12-05
- **Parser:** [csv-iter-parse 0.1.3](https://www.npmjs.com/package/csv-iter-parse) (npm) — "line-oriented CSV parse using iterables or async iterables", ESM tree-shakable, zero dependencies; measured through `csv_from(text)`
- **Options:** none — `csv_from` takes the text and an optional `opt` bag; the measurement uses the shipped defaults (delimiter `,`, quote `"`, escape `""`)
- **Method:** each case text was fed through `csv_from` (which autodetects a string and splits it into lines) and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 6 / 12 passed.** Two distinct mechanisms, both visible in the source.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | `a,"b""c",d` returns `[["a","b\"c"]]` — the final `d` is dropped |
| case-02-embedded-newline | FAIL | quoted newline returns a nested array `[[["line1","line2"]]]`, and `x` is dropped |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split rows |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | FAIL | `a,"",b` returns `[["a",""]]` — the final `b` is dropped |
| case-07-comma-in-field | FAIL | `"a,b",c` returns `[["a,b"]]` — the final `c` is dropped |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | FAIL | quoted CRLF returns a nested array `[[["a","b"]]]`, and `c` is dropped |

## Divergence 1 — one character after a quoted cell is dropped

**The off-by-one (case-01, 06, 07).** Every failure in this group is a quoted cell followed by exactly one more character. Probes:

```js
csv_from('"a,b",c')   // [["a,b"]]      — the c is gone
csv_from('"a,b",cd')  // [["a,b","cd"]] — two characters survive
csv_from('a,"b",c')   // [["a","b"]]    — the c is gone
csv_from('"a","b"')   // [["a","b"]]    — quoted tail survives
csv_from('a,"b"')     // [["a","b"]]    — quoted last cell fine
```

The loop in the source exits when `cursor >= iend`, where `iend = line.length - 1` — the index of the last character. When the cursor lands exactly on that last index after a quoted cell, the row is returned before the final character is ever read. A two-character tail survives because the cursor lands one short of the last index and the loop's fast-path consumes the remainder. Unquoted lines never hit this path (they take the `line.split(delimiter)` fast-path), which is why case-04, 05 and 09 pass. This is the corpus's first off-by-one failure: the parser is right except for the final character, and only after quotes.

## Divergence 2 — a multi-line cell comes back as a nested array

**The splice (case-02, 12).** The library is line-oriented by design: it splits the input into lines, and when a quoted cell runs past the end of a line it returns a continuation closure that splices the next line in. But the splice never joins the fragments into one string — the cell stays an array of its line fragments:

```js
csv_from('"line1\nline2",x') // [[["line1","line2"]]]
```

The expected value is the single string `"line1\nline2"`; what comes back is the array `["line1","line2"]` sitting where a string belongs, and the `x` after the closing quote is dropped too (the same off-by-one, now on the continuation line). There is no newline to re-insert between fragments anywhere in the splice code — the library's own model cannot represent a multi-line cell as one string. This is a design limitation, not a tunable: no option joins the fragments. Note the contrast with csv-lite, which normalises quoted CRLF to LF and at least returns a string, and with the six perfect scorers, which keep the embedded newline byte-for-byte.

## Divergence 3 — the blank line is filtered out

**Blank line (case-11).** `dsv_parse_row` returns `[]` for an empty line, and the default row filter `as_row: v => v.length ? v : void v` drops zero-length rows before they are yielded. Probe: `csv_from("a,b\n\nc,d")` returns `[["a","b"],["c","d"]]`. Overriding the filter does not recover the case either — `csv_from("a,b\n\nc,d", {as_row: v => v})` returns `[["a","b"],[],["c","d"]]`, an empty array where `[""]` is expected. So case-11 fails under every option: the empty line is either dropped or returned as zero fields, never as one empty field.

## Comparison

| parser | score | how a quoted cell's tail is handled |
|---|---|---|
| 6 perfect scorers | 12/12 | quoted cells, tails and embedded newlines all exact |
| csvster 0.1.1 | 11/12 | one option away from perfect (column-count check) |
| csv-lite 0.0.82 | 8/12 | four unrelated mechanisms |
| **csv-iter-parse 0.1.3 (this batch)** | **6/12** | **1-char tail after a quote dropped; multi-line cells become nested arrays** |
| blazecsv 1.0.2 / PapaParse / babyparse / simple-csv-reader (default) | 1/12 | no quote handling, or phantom rows, or a 2-char strip |

csv-iter-parse is the lowest-scoring parser in this corpus that actually has a quote state machine — its failures are not missing features but an off-by-one and an unjoined splice, both one line of source away from correct.

## Notes

- This is a new parser, not a variant — the last new parser on the 10:45 candidate inventory (npm `csv reader` search, second page). The remaining candidates are 4 variants.
- The package is ESM-only in its `exports` map (`"./esm/*"` and `"."`); the adapter imports the ESM build by absolute path. The `main` CJS build exists but is not reachable through the exports map.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
