# csv-edge-cases

Differential test corpus and a tiny Node.js runner for CSV parsers, built around
the edge cases where real-world parsers disagree: quoted escapes, embedded
newlines, mixed CRLF/LF, empty fields, trailing delimiters, and oversized fields.

CSV 边角测试集：覆盖真实解析器最容易分歧的场景（引号转义、内嵌换行、CRLF
混用、空字段、尾部分隔符、超长字段），附一个零依赖的 Node 测试运行器。

## Quick start

```sh
node run.mjs                  # check all cases with the built-in parser
node run.mjs --parser ./my-parser.mjs   # check your own parser instead
npm test
```

A parser module must export `parse(text)` returning an array of rows, each row
an array of strings (a Promise is fine — the runner awaits it, so stream-based
parsers can be adapted). The runner prints `PASS`/`FAIL` per case and exits non-zero
when any case fails.

Differential results against real parsers live in `results/`:

- [`results/csv-reader-1.0.0.md`](results/csv-reader-1.0.0.md) — 12/12 pass, 2026-12-03
- [`results/papaparse-5.7.1.md`](results/papaparse-5.7.1.md) — 1/12 pass, 2026-12-03 (trailing empty row + mixed line endings)
- [`results/csv-parse-5.6.0.md`](results/csv-parse-5.6.0.md) — 10/12 pass with defaults (11/12 with `relax_column_count`), 2026-12-03
- [`results/fast-csv-5.0.8.md`](results/fast-csv-5.0.8.md) — 11/12 pass, 2026-12-03 (blank line yields `[]`)
- [`results/d3-dsv-3.0.2.md`](results/d3-dsv-3.0.2.md) — 12/12 pass, 2026-12-03
- [`results/csvtojson-2.0.14.md`](results/csvtojson-2.0.14.md) — 10/12 pass, 2026-12-04 (CRLF-only splitting + blank line dropped)
- [`results/csv-parser-3.2.1.md`](results/csv-parser-3.2.1.md) — 11/12 pass, 2026-12-04 (blank line yields `[]`)
- [`results/python-csv-3.12.md`](results/python-csv-3.12.md) — 11/12 pass, 2026-12-04 (blank line yields `[]`; first non-JS parser)
- [`results/babyparse-0.4.6.md`](results/babyparse-0.4.6.md) — 1/12 pass, 2026-12-04 (same profile as PapaParse: trailing empty row + CR-only splitting)
- [`results/csv-string-4.1.1.md`](results/csv-string-4.1.1.md) — 12/12 pass, 2026-12-04
- [`results/xlsx-0.18.5.md`](results/xlsx-0.18.5.md) — 10/12 pass, 2026-12-04 (blank line padded to sheet width + CRLF in quotes normalised to LF)
- [`results/neat-csv-7.0.0.md`](results/neat-csv-7.0.0.md) — 11/12 pass, 2026-12-04 (blank line yields `[]`)
- [`results/ya-csv-1.0.0.md`](results/ya-csv-1.0.0.md) — 12/12 pass, 2026-12-04
- [`results/pandas-2.1.4.md`](results/pandas-2.1.4.md) — 10/12 pass, 2026-12-04 (blank line dropped + CRLF in quotes normalised to LF)
- [`results/convert-csv-to-json-4.102.0.md`](results/convert-csv-to-json-4.102.0.md) — 10/12 pass, 2026-12-04 (all-empty rows dropped; quoted-field support off by default)
- [`results/papaparse-5.7.1-skipempty.md`](results/papaparse-5.7.1-skipempty.md) — 10/12 pass, 2026-12-04 (PapaParse 5.7.1 with `skipEmptyLines: true`; config variant of the 1/12 default run)
- [`results/csv-parse-4.16.3.md`](results/csv-parse-4.16.3.md) — 10/12 pass, 2026-12-04 (csv-parse 4.16.3 sync API; identical to 5.6.0 defaults on this corpus)
- [`results/polars-2.2.0.md`](results/polars-2.2.0.md) — 9/12 pass, 2026-12-04 (polars 2.2.0 read_csv; unquoted empty fields come back null)
- [`results/duckdb-2.0.1.md`](results/duckdb-2.0.1.md) — 7/12 pass, 2026-12-04 (DuckDB 2.0.1 read_csv; dialect sniffing refuses mixed line endings, all empty fields null)
- [`results/exceljs-4.4.0.md`](results/exceljs-4.4.0.md) — 10/12 pass, 2026-12-04 (exceljs 4.4.0 workbook.csv; all-empty rows never reach the caller)
- [`results/d3-dsv-3.0.2-csvparse.md`](results/d3-dsv-3.0.2-csvparse.md) — 0/12 pass, 2026-12-04 (d3-dsv 3.0.2 csvParse object API; first row consumed as header — API contract, not the tokeniser)
- [`results/pandas-2.1.4-python-engine.md`](results/pandas-2.1.4-python-engine.md) — 11/12 pass, 2026-12-04 (pandas 2.1.4 Python engine; CRLF kept intact, only the blank line dropped)
- [`results/convert-csv-to-json-4.102.0-default.md`](results/convert-csv-to-json-4.102.0-default.md) — 5/12 pass, 2026-12-04 (convert-csv-to-json 4.102.0 default options; quotes kept literally, one switch costs 5 cases)
- [`results/go-encoding-csv-1.25.4.md`](results/go-encoding-csv-1.25.4.md) — 10/12 pass, 2026-12-04 (Go 1.25.4 encoding/csv stdlib; blank lines ignored, CRLF in quotes normalised to LF)
- [`results/csv-6.4.1.md`](results/csv-6.4.1.md) — 10/12 pass, 2026-12-04 (csv 6.4.1 umbrella; identical to csv-parse 5.6.0 default — same engine, same two failures)
- [`results/babyparse-0.4.6-skipempty.md`](results/babyparse-0.4.6-skipempty.md) — 10/12 pass, 2026-12-04 (babyparse 0.4.6 skipEmptyLines: true; 1/12 → 10/12, blank line traded away)
- [`results/fast-csv-5.0.8-headers.md`](results/fast-csv-5.0.8-headers.md) — 0/12 pass, 2026-12-04 (fast-csv 5.0.8 headers: true; first row eaten as header, same as d3 csvParse)
- [`results/udsv-0.7.3.md`](results/udsv-0.7.3.md) — 8/12 pass, 2026-12-04 (udsv 0.7.3; first parser to throw on quoted newlines)
- [`results/csv-simple-parser-2.0.2.md`](results/csv-simple-parser-2.0.2.md) — 1/12 pass, 2026-12-04 (csv-simple-parser 2.0.2; tokenizer right, phantom null-padded trailing row)
- [`results/incremental-csv-parser-1.1.1.md`](results/incremental-csv-parser-1.1.1.md) — 0/12 pass, 2026-12-04 (incremental-csv-parser 1.1.1; first row eaten as headers, no raw-row mode)
- [`results/csv-streamify-4.0.0.md`](results/csv-streamify-4.0.0.md) — 10/12 pass, 2026-12-05 (csv-streamify 4.0.0; CRLF rows leak a trailing \r into the last field)
- [`results/jquery-csv-1.0.40.md`](results/jquery-csv-1.0.40.md) — 12/12 pass, 2026-12-05 (jquery-csv 1.0.40; fifth full pass, oldest parser to do it)
- [`results/csv-walker-0.2.1.md`](results/csv-walker-0.2.1.md) — 12/12 pass, 2026-12-05 (csv-walker 0.2.1; sixth full pass, newest parser to do it)
- [`results/csv-rex-0.7.0.md`](results/csv-rex-0.7.0.md) — 9/12 pass, 2026-12-05 (csv-rex 0.7.0; one detected newline char, blank line as null, long field throws)
- [`results/csv42-5.0.3.md`](results/csv42-5.0.3.md) — 8/12 pass, 2026-12-05 (csv42 5.0.3; lone CR is content, trailing empty fields dropped)
- [`results/nest-csv-parser-2.0.4.md`](results/nest-csv-parser-2.0.4.md) — 11/12 pass, 2026-12-05 (nest-csv-parser 2.0.4, wrapper over csv-parser 2.3.3; only the blank line fails, same as bare csv-parser 3.2.1)
- [`results/node-csv-0.1.2.md`](results/node-csv-0.1.2.md) — 10/12 pass, 2026-12-05 (node-csv 0.1.2; quoted empty becomes null, last row dropped without trailing newline)
- [`results/gregoranders-csv-0.0.13.md`](results/gregoranders-csv-0.0.13.md) — 9/12 pass, 2026-12-05 (@gregoranders/csv 0.0.13; doubled quotes throw, `\r` leaks into fields)
- [`results/shamus-csv-parser-1.4.1.md`](results/shamus-csv-parser-1.4.1.md) — 9/12 pass, 2026-12-05 (@shamus03/csv-parser 1.4.1; `\r` leaks into fields, blank line yields zero fields)
- [`results/papaparse-5.7.1-skipempty-greedy.md`](results/papaparse-5.7.1-skipempty-greedy.md) — 9/12 pass, 2026-12-05 (PapaParse 5.7.1, skipEmptyLines "greedy"; all-empty row dropped, worse than "true" 10/12)
- [`results/csv-parse-7.0.3.md`](results/csv-parse-7.0.3.md) — 10/12 pass, 2026-12-05 (csv-parse 7.0.3; same two Invalid Record Length throws as v4/v5/v6, relaxed 11/12)
- [`results/rust-csv-1.4.0.md`](results/rust-csv-1.4.0.md) — 11/12 pass, 2026-12-05 (Rust csv 1.4.0; prediction exact — only blank line dropped by design, mixed endings pass)
- [`results/csvsync-1.3.3.md`](results/csvsync-1.3.3.md) — 10/12 pass, 2026-12-05 (csvsync 1.3.3; empty quoted field becomes a literal quote, quoted CRLF normalized to LF)
- [`results/csv-streamer-2.0.3.md`](results/csv-streamer-2.0.3.md) — 9/12 pass, 2026-12-05 (csv-streamer 2.0.3; unquoted empty fields become null, blank line throws Invalid array length)
- [`results/blazecsv-1.0.2.md`](results/blazecsv-1.0.2.md) — 1/12 pass, 2026-12-05 (blazecsv 1.0.2; no quote handling at all, phantom row after every trailing newline)
- [`results/simple-csv-reader-1.0.1.md`](results/simple-csv-reader-1.0.1.md) — 1/12 pass, 2026-12-05 (simple-csv-reader 1.0.1; unconditional 2-char strip eats every last field, CRLF-only default)
- [`results/csv-lite-0.0.82.md`](results/csv-lite-0.0.82.md) — 8/12 pass, 2026-12-05 (csv-lite 0.0.82; digits become floats, quoted empty double-counts, blank line trimmed, quoted CRLF normalised)
- [`results/csvster-0.1.1.md`](results/csvster-0.1.1.md) — 11/12 pass, 2026-12-05 (csvster 0.1.1; only the blank line fails — throws Missing columns; ignoreColumnCount: true makes it 12/12)
- [`results/csv-iter-parse-0.1.3.md`](results/csv-iter-parse-0.1.3.md) — 6/12 pass, 2026-12-05 (csv-iter-parse 0.1.3; 1-char tail after a quote dropped; multi-line cells become nested arrays)
- [`results/xlsx-0.18.5-raw-true.md`](results/xlsx-0.18.5-raw-true.md) — 9/12 pass, 2026-12-05 (xlsx 0.18.5 with raw: true; numbers stay numbers — costs case-02, fixes nothing; variant of batch 11's 10/12)
- [`results/postman-csv-parse-4.0.2.md`](results/postman-csv-parse-4.0.2.md) — 10/12 pass, 2026-12-05 (@postman/csv-parse 4.0.2; fork of csv-parse 4 — identical to upstream 4.16.3, same two Invalid Record Length throws)
- [`results/lyo-csv-parse-3.1.3.md`](results/lyo-csv-parse-3.1.3.md) — 11/12 pass, 2026-12-05 (@lyo/csv-parse 3.1.3; browser bundle of csv-parse 3 — blank line passes, only case-03 throws; best csv-parse-lineage score)
- [`results/async-csv-3.0.0.md`](results/async-csv-3.0.0.md) — 10/12 pass, 2026-12-05 (async-csv 3.0.0; Promise wrapper over csv 6.6.4 / csv-parse 7.0.3 — identical to bare umbrella and to csv-parse 7.0.3; final batch, Kill Criteria cap reached)

## Cases

| file | what it pins down |
|---|---|
| `case-01-quoted-escapes.csv` | `""` inside a quoted field is one literal `"` |
| `case-02-embedded-newline.csv` | a newline inside quotes does not end the record |
| `case-03-crlf-mix.csv` | CRLF, LF and a trailing CR are all record separators |
| `case-04-empty-fields.csv` | empty fields, including a row of only commas |
| `case-05-trailing-delimiter.csv` | a trailing comma means a trailing empty field |
| `case-06-quoted-empty.csv` | `""` is an empty field, not a missing one |
| `case-07-comma-in-field.csv` | a comma inside quotes is data, not a separator |
| `case-08-long-field.csv` | a 10,000-character field survives intact |
| `case-09-no-trailing-newline.csv` | the last record counts without a trailing newline |
| `case-10-header-only.csv` | a header with no data rows is one row |
| `case-11-blank-line.csv` | a blank line is a row with one empty field |
| `case-12-crlf-quoted.csv` | CRLF inside quotes stays inside the field |

Expected outputs live in `cases.json` (one entry per case file).

## Reference semantics

`run.mjs` ships a small strict-ish RFC 4180 parser used as the reference:

- Record separators: CRLF, LF, or a lone CR.
- A field starting with `"` is quoted; `""` inside it is a literal `"`.
- A closing quote must be followed by a comma, a record separator, or EOF.
- A bare `"` anywhere else is treated literally (lenient, documented here —
  strict parsers may reject it; the corpus has no such case).
- A separator at EOF does not create an extra empty row; a blank line in the
  middle does create a row with one empty field.
- Empty input parses to zero rows.

Where the RFC leaves room for interpretation, the choice above is the one the
expected outputs encode. If your parser disagrees on purpose, say so in your
own notes rather than silently changing `cases.json`.

## Why this exists

I needed a portable, dependency-free way to check a fast CSV parser against
the cases that actually break in production, without dragging in a test
framework. Each case is one file, one behaviour, and the runner is one file —
easy to vendor into any project.

## License

MIT — see `LICENSE`.
