# Differential result: csv-lite 0.0.82

- **Date:** 2026-12-05
- **Parser:** [csv-lite 0.0.82](https://www.npmjs.com/package/csv-lite) (npm) — multi-byte encoding reader/writer, depends on iconv-lite + csv-lite-js; measured here through its `parse(text, delimiter)` string API
- **Options:** `parse(text, ",")` with the delimiter pinned to `","` — the library's only other option is `eol`, which `parse` ignores (it is only used by the file-writing side), and there is no switch for type coercion
- **Method:** each case text was fed through `parse` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 8 / 12 passed.** Four failures, four different mechanisms — no single fix covers them.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | `""` escapes handled correctly |
| case-02-embedded-newline | FAIL | quoted newline fine, but `"1","2"` come back as numbers `[1,2]` |
| case-03-crlf-mix | PASS | all three line endings normalised before parsing |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | FAIL | `a,"",b` returns `["a","","","b"]` — an extra empty field |
| case-07-comma-in-field | PASS | comma inside quotes protected |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | FAIL | blank line swallowed entirely — `["a","b"],["c","d"]` |
| case-12-crlf-quoted | FAIL | quoted CRLF normalised to LF: `["a\nb","c"]` |

## Divergence 1 — numeric-looking fields are coerced to numbers

**Type coercion (case-02).** The source runs every cell through a converter:

```js
var convType = function (v) {
  if (typeof(v) == 'string') {
    if (v.search(/^[0-9\.]+$/) >= 0) {
      v = parseFloat(v); // convert number
    }
  }
  return v;
};
```

Any field that looks like a number becomes a float. Probe: `parse("1,2")` returns `[[1,2]]`, not `[["1","2"]]`. The quoted newline in case-02 parses correctly — the case fails only because the expected strings `"1"` and `"2"` come back as numbers. This is the corpus's first numeric-coercion failure (polars and DuckDB coerced empty fields to null instead; csv-lite coerces digits to floats). There is no option to turn it off.

## Divergence 2 — a quoted empty field gains a phantom sibling

**Empty quoted field (case-06).** Probe: `parse('a,"",b')` returns `["a","","","b"]` — four fields for three. Tracing the source: the `""` blank-data branch pushes `''` and consumes the two quote characters, but not the delimiter that follows. The main loop then sees `,b`, matches the empty string before the comma, and pushes a second `''`. So the empty quoted field is counted twice. Unquoted empty fields are fine (`parse("a,,c")` returns `["a","","c"]`) — only the quoted form double-counts, the exact mirror of csvsync, which turned `""` into a literal quote character instead.

## Divergence 3 — the blank line is trimmed away

**Blank line (case-11).** Probe: `parse("a,b\n\nc,d")` returns `[["a","b"],["c","d"]]` — the blank row never appears. The main loop opens with `txt = txt.replace(/^\s+/, "")`, which strips leading whitespace — including newlines — before every cell. The blank line's `\n` is whitespace at the top of the remaining input, so it is eaten before it can ever become a row. The same trim also eats leading spaces inside fields: probe `parse("a, b")` returns `["a","b"]`, not `["a"," b"]`. This is a whitespace-trimming parser that happens to also trim row separators.

## Divergence 4 — quoted CRLF is normalised before parsing starts

**Quoted CRLF (case-12).** Probe: `parse('"a\r\nb",c\r\n')` returns `[["a\nb","c"]]`. The source normalises the whole input up front:

```js
txt = txt.split("\r\n").join("\n"); // CRLF to LF
txt = txt.split("\r").join("\n");   // CR   to LF
```

That is what lets case-03 (mixed endings) pass — the only parser in this corpus to normalise before tokenising — but it also rewrites the CRLF *inside* the quoted field, so case-12 can never pass. Normalisation is all-or-nothing: there is no quoted-region awareness at this stage.

## Comparison

| parser | score | how empty fields / numbers / CRLF are handled |
|---|---|---|
| 6 perfect scorers | 12/12 | strings stay strings, quoted CRLF kept |
| polars 2.2.0 | 9/12 | unquoted empty fields become null |
| DuckDB 2.0.1 | 7/12 | all empty fields become null, quoted included |
| csvsync 1.3.3 | 10/12 | quoted `""` becomes a literal `"` |
| csv-streamer 2.0.3 | 9/12 | unquoted empty fields become null, quoted stay `""` |
| **csv-lite 0.0.82 (this batch)** | **8/12** | **digits become floats, quoted `""` double-counts, blank line trimmed, quoted CRLF normalised** |

csv-lite is the only parser so far whose four failures are four unrelated mechanisms — coercion, double-counting, trimming, and up-front normalisation — each confirmed by a direct probe, each with no option to disable.

## Notes

- This is a new parser, not a variant — first on the 10:45 candidate inventory's remaining list (npm `csv reader` search, second page).
- The library's `options` object exposes `delimiter` and `eol`, but `parse` reads only the delimiter argument; `eol` affects only file output. The `readFileSync`/`readFile` entry points wrap the same `parse`, so the file API would score identically.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
