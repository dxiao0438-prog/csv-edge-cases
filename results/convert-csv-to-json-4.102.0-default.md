# Differential result: convert-csv-to-json 4.102.0 (default options)

- **Date:** 2026-12-04
- **Parser:** convert-csv-to-json 4.102.0 (npm, MIT) — the same package as the configured result, run with default options: `supportQuotedField` left at its default `false`
- **Options:** `fieldDelimiter(",")` only, all other options default
- **Method:** convert-csv-to-json is built for headered files and only reads from files, so the adapter writes each case to a temporary file with a synthetic header row (`0,1,2…`, width = the case's max field count, counted per record ignoring commas inside quoted fields) and reads the values back in key order — the same adapter as the configured run, minus `supportQuotedField(true)`. Each case file was fed through `getJsonFromCsv` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 5 / 12 passed.** One switch — `supportQuotedField` — is the difference between 5/12 and 10/12: with quotes unsupported, quote characters are kept literally and commas inside quotes split the field, but embedded newlines inside quotes still do not split records.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | quotes kept literally: `["a","\"b\"\"c\"","d"]` |
| case-02-embedded-newline | FAIL | quotes kept literally, but the embedded newline did not split the record |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split correctly |
| case-04-empty-fields | FAIL | all-empty row `,,` dropped (same as the configured run) |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | FAIL | `""` kept literally as two quote characters |
| case-07-comma-in-field | FAIL | comma inside quotes splits: `["\"a","b\""]` |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely (same as the configured run) |
| case-12-crlf-quoted | FAIL | quotes kept literally, CRLF inside preserved |

## Divergence — quotes are literal, but record boundaries still respect them

With `supportQuotedField` off, the library does no unquoting at all: `""` stays two quote characters, `"b""c"` stays `"b""c"`, and a comma inside a quoted field splits it (case-07). But the embedded newlines in case-02 and case-12 did **not** split records — the quoted span is still treated as one field for line-splitting purposes, quotes included. So the default mode is not "quotes mean nothing"; it is "quotes protect record boundaries but are never stripped and never protect commas".

The two all-empty-row failures (case-04, case-11) are identical to the configured run — dropping all-empty rows is independent of the quoted-field option.

## Correction of an earlier figure

The configured result's Notes said default options score 2/12. That figure was measured with the earlier fixed 3-column synthetic header, which padded every 2-field row with a trailing `""` — an adapter artefact, not the library. Re-running the default options with the fixed 3-column header reproduces exactly 2/12, and with the per-case header width used here it scores 5/12. The 5/12 in this file supersedes the 2/12; the configured result's Notes have been corrected to point here.

## Notes

- This is an options variant, not a new parser: same package and version as `convert-csv-to-json-4.102.0.md`, one option changed, kept as its own result file because the score moves from 10/12 (quoted fields on) to 5/12 (default) and the failure pattern is different.
- The placeholder-header adapter measures the tokeniser, not the header API: with default options the library treats the first row as the header and returns objects keyed by it, which is the intended use for headered files and is not tested here.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
