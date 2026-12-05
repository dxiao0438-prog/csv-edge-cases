# Differential result: xlsx 0.18.5 with raw: true

- **Date:** 2026-12-05
- **Parser:** [SheetJS xlsx 0.18.5](https://www.npmjs.com/package/xlsx) (npm) — configuration variant of batch 11, same library, same read path; only the `sheet_to_json` option changes
- **Options:** `XLSX.read(text, { type: "string" })` + `sheet_to_json(ws, { header: 1, raw: true, defval: "", blankrows: true })` — batch 11 measured the identical call with `raw: false`
- **Method:** each case text was fed through `XLSX.read` and the first sheet converted with `sheet_to_json`, rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 9 / 12 passed — one point worse than `raw: false` (10/12).** The switch costs a case and fixes nothing.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | `""` escapes handled correctly |
| case-02-embedded-newline | FAIL | quoted newline fine, but `"1","2"` come back as numbers `[1,2]` |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split rows |
| case-04-empty-fields | PASS | unquoted empty fields stay `""` |
| case-05-trailing-delimiter | PASS | trailing empty field kept |
| case-06-quoted-empty | PASS | `""` returns `""` |
| case-07-comma-in-field | PASS | comma inside quotes protected |
| case-08-long-field | PASS | 10,000-char field byte-perfect |
| case-09-no-trailing-newline | PASS | last row without trailing newline kept |
| case-10-header-only | PASS | single row, no header consumption |
| case-11-blank-line | FAIL | blank line padded to sheet width `["",""]` |
| case-12-crlf-quoted | FAIL | quoted CRLF normalised to LF: `["a\nb","c"]` |

## Divergence — `raw: true` turns numeric strings into numbers

**Type coercion (case-02).** With `raw: false`, SheetJS formats every cell back to its display string, so `"1"` and `"2"` come back as the strings `"1"` and `"2"`. With `raw: true`, that formatting step is skipped and the cell's stored value is returned as-is — a numeric cell comes back as a float. Probes on the bare input `"1,2"`:

```js
sheet_to_json(ws, { raw: false }) // [["1","2"]]
sheet_to_json(ws, { raw: true })  // [[1,2]]
```

The quoted newline itself parses correctly under both settings; the case fails only on the type of the second row. This is the same coercion csv-lite does unconditionally (its `convType` float-parses every numeric-looking field) — except here it is one option flip away, and the flip goes the wrong way on this corpus. `raw` is documented as a formatting switch, not a parsing switch, but on string-only corpora it behaves exactly like a type-coercion switch.

## What the switch does not change

**Blank line (case-11).** Probes: the blank row is `["",""]` under both `raw: false` and `raw: true` — the padding happens in the sheet model (the row exists at sheet width), not in formatting. `blankrows: false` drops the row entirely (`[["a","b"],["c","d"]]`), which still fails, just silently. No combination of `raw` and `blankrows` yields `[""]`.

**Quoted CRLF (case-12).** Probes: `["a\nb","c"]` under both settings — the CRLF is normalised to LF inside `XLSX.read`, before `sheet_to_json` ever sees the cell. `raw` cannot recover it because the information is gone by the time formatting runs.

## Comparison

| parser | score | what `raw` / its equivalent does |
|---|---|---|
| xlsx 0.18.5, `raw: false` (batch 11) | 10/12 | numbers formatted back to strings |
| **xlsx 0.18.5, `raw: true` (this batch)** | **9/12** | **numbers stay numbers — costs case-02, fixes nothing** |
| csv-lite 0.0.82 | 8/12 | digits always become floats, no switch |
| csvster 0.1.1 + `cast: true` (probe) | — | same coercion, also opt-in |

This is the corpus's first variant that scores strictly worse than its baseline on every axis: same two failures as batch 11 (blank-line padding, quoted-CRLF normalisation) plus one new one (numeric coercion). The lesson is narrow but sharp — in SheetJS, `raw` is not a neutral "give me the real values" flag on a string corpus; it is a type decision, and the string-preserving default is the better one here.

## Notes

- This is a configuration variant, not a new parser — first of the 4 remaining variants on the 10:45 candidate inventory (all new parsers are done).
- The CSV read path is identical to batch 11; only the `sheet_to_json` call differs, so the two result files isolate exactly one option.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
