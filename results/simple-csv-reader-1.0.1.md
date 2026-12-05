# Differential result: simple-csv-reader 1.0.1

- **Date:** 2026-12-05
- **Parser:** simple-csv-reader 1.0.1 (npm) — claims RFC 4180 compliance, zero dependencies; a single exported function `readcsv(text, { separator, newLine })`
- **Options:** `readcsv(text)` with no options — the default `newLine` is `"\r\n"`, which is part of the default measurement, not a choice
- **Method:** each case text was fed through `readcsv` and the returned rows compared as-is. The adapter lives in the project's persistent adapters folder. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 1 / 12 passed.** The lowest score in this corpus, tied with PapaParse 5.7.1 default, babyparse 0.4.6 default, and blazecsv 1.0.2 — and this one is caused by a single two-character bug in the library's own source.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | FAIL | last field `d` eaten, replaced by `""` |
| case-02-embedded-newline | FAIL | rows merged, last field eaten |
| case-03-crlf-mix | FAIL | `[["a","b"],["c","d\ne",""]]` — LF row merged, trailing `\r` field eaten |
| case-04-empty-fields | FAIL | second row merged into the first, last field eaten |
| case-05-trailing-delimiter | FAIL | trailing empty field dropped entirely |
| case-06-quoted-empty | FAIL | last field `b` eaten, replaced by `""` |
| case-07-comma-in-field | FAIL | last field `c` eaten, replaced by `""` |
| case-08-long-field | FAIL | 10,000-char field correct, last field eaten |
| case-09-no-trailing-newline | FAIL | `[["a","b\nc"]]` — rows merged, `,d` eaten |
| case-10-header-only | FAIL | last field `c` eaten, replaced by `""` |
| case-11-blank-line | FAIL | all three rows merged into one |
| case-12-crlf-quoted | PASS | the only case ending in `\r\n` — the only input the bug leaves intact |

## Divergence — the parser eats the last two characters of every input

**The strip bug.** The source opens with:

```js
if (input.slice(-newLine.length)) {
    // a final new line is allowed and should start a new list of values
    input = input.slice(0, -newLine.length);
}
```

`input.slice(-2)` returns a non-empty string for any non-empty input, so the condition is always true: the parser **unconditionally removes the last two characters** of every input. The author clearly meant to strip a trailing `\r\n` only when one is present (the condition should compare against `newLine`), but as written it amputates the input regardless. That is why every case's last field is eaten or replaced by `""` — case-01's `d`, case-06's `b`, case-07's `c`, case-10's `c`, case-09's `,d` all vanish before parsing even starts.

**The default line separator.** On top of the strip, the default `newLine` is `"\r\n"`, so LF-only line breaks are field content, not row breaks: case-09's two rows merge into one (`[["a","b\nc"]]`), case-11's three rows merge into one, case-03's LF row merges into the CRLF row. Only case-12 passes, and only by accident: it is the only case whose last two characters actually are `\r\n`, so the strip does exactly what the comment says it should.

## Probe — `newLine: "\n"` does not save it

Switching the line separator to `"\n"` fixes the row splitting for LF inputs (case-01 then parses exactly right), but the strip bug persists with a one-character appetite: it now eats the last character of every input instead of two. case-09 (`a,b\nc,d`, no trailing newline) becomes `[["a","b"],["c",""]]`, case-12 becomes `[["a\r\nb","c\r"]]`, case-03 still keeps `\r` in the field. No setting of `newLine` can make this parser correct on this corpus, because the strip is unconditional at any length.

## Comparison

| parser | score | root cause |
|---|---|---|
| 6 perfect scorers | 12/12 | — |
| PapaParse 5.7.1 / babyparse 0.4.6 (default) | 1/12 | CR-only line detection + phantom rows |
| blazecsv 1.0.2 | 1/12 | no quote handling at all + phantom rows |
| **simple-csv-reader 1.0.1 (this batch)** | **1/12** | **unconditional 2-char strip + CRLF-only default** |

Three different ways to score 1/12. simple-csv-reader is the only one whose quoting is actually correct (case-01's escapes parse right once the strip is accounted for) — it fails on input handling before quoting ever matters.

## Notes

- This is a new parser, not a variant — third on the 10:45 candidate inventory (npm `csv reader` search, second page).
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
