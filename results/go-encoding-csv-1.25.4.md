# Differential result: Go 1.25.4 `encoding/csv` (standard library)

- **Date:** 2026-12-04
- **Parser:** Go 1.25.4 `encoding/csv` (Go standard library, BSD) — the first Go parser in this corpus, and the fifth non-JavaScript parser
- **Options:** default (`csv.NewReader`, `LazyQuotes=false`, `TrimLeadingSpace=false`, `FieldsPerRecord=0` — the expected field count is inferred from the first record)
- **Method:** each case file was fed through `Reader.ReadAll` and the rows compared with `cases.json`. The adapter is not committed here because it needs the dependency; the corpus itself stays dependency-free. Reproduce with `node run.mjs --parser <adapter>`.
- **Result: 10 / 12 passed.** Two divergences, both documented Go behaviour: blank lines are ignored, and a carriage return inside a quoted field is normalised away.

| case | result | note |
|---|---|---|
| case-01-quoted-escapes | PASS | |
| case-02-embedded-newline | PASS | |
| case-03-crlf-mix | PASS | CRLF, LF and lone CR all split correctly — Go treats all three as line breaks |
| case-04-empty-fields | PASS | |
| case-05-trailing-delimiter | PASS | |
| case-06-quoted-empty | PASS | |
| case-07-comma-in-field | PASS | |
| case-08-long-field | PASS | 10,000-char field intact |
| case-09-no-trailing-newline | PASS | |
| case-10-header-only | PASS | |
| case-11-blank-line | FAIL | blank line dropped entirely |
| case-12-crlf-quoted | FAIL | CRLF inside quotes normalised to LF |

## Divergences — both are documented, not bugs

- **case-11:** Go's `encoding/csv` ignores blank lines by design (the package documentation says so). The blank line never reaches the caller, so `[""]` cannot be produced.
- **case-12:** the `\r\n` inside the quoted field comes back as `\n`. Go strips a trailing `\r` when it reads a line, and that stripping reaches inside quoted fields — the same normalisation the pandas C engine and SheetJS do, and the opposite of the pandas Python engine, which keeps CRLF byte-for-byte.

## What parsed correctly

Quoted escapes (`""` → `"`), embedded newlines inside quotes, mixed CRLF/LF/CR line endings as row separators (Go is one of the few parsers here that treats a lone CR as a line break), empty and quoted-empty fields, commas inside quoted fields, the 10,000-character field, the missing trailing newline, and the header-only input all came through intact, with no phantom trailing row and no field-count errors — every record in the corpus has a consistent width, so the default `FieldsPerRecord=0` inference never fired.

## Notes

- The Go toolchain (1.25.4) was installed for this run; the corpus itself stays dependency-free and the adapter is not committed.
- Scope limit: this corpus pins down record/field splitting only. It does not cover BOM handling, bare quotes in unquoted fields, trimming, or non-comma delimiters.
