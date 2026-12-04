# Differential result: babyparse 0.4.6 (`skipEmptyLines: true`)

- **Date:** 2026-12-04
- **Parser:** babyparse 0.4.6 (npm, MIT) — the same package as the default-options result, run with `skipEmptyLines: true`
- **Options:** `header:false, delimiter:","` pinned, `skipEmptyLines:true`
- **Method:** each case file was fed through `Baby.parse` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** One option lifts the score from 1/12 to 10/12: the phantom trailing row disappears, at the cost of the blank line. The remaining failure is the same CR-only line splitting its parent PapaParse shares.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | FAIL | only CR splits lines: `[["a","b"],["\nc","d\ne","f"]]` (same output as the default run) |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped by the option itself (default run passed this case) |
| case-12-crlf-quoted | PASS | CRLF inside quotes preserved byte-for-byte |

## Divergence — the option trades one failure for another

The default run failed 11 of 12 cases, and ten of those failures were the same cause: a phantom `[""]` row appended after every newline-terminated input. `skipEmptyLines: true` removes that row, and all ten cases flip to pass. But the option also drops the genuine blank line in case-11, which the default run got right — so the net gain is nine cases, 1/12 → 10/12, and case-11 flips from pass to fail. The option cannot distinguish "trailing empty row the parser invented" from "blank line the file really contains".

Case-03 is untouched by the option: babyparse splits lines on CR only, so mixed endings still produce `[["a","b"],["\nc","d\ne","f"]]`, byte-identical to PapaParse 5.7.1's output on the same case.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, CRLF inside quotes, and the header-only input all came through intact.

## Notes

- This is an options variant, not a new parser: same package and version as `babyparse-0.4.6.md`, one option changed, kept as its own result file because the score moves from 1/12 to 10/12 — the largest single-option swing in this corpus so far, and the same 10/12 PapaParse 5.7.1 reaches with the same option, which is consistent with babyparse being a PapaParse fork.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
