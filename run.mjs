// csv-edge-cases — reference parser + differential test runner.
// Usage:
//   node run.mjs                 # check every case in cases.json with the built-in parser
//   node run.mjs --parser ./my-parser.mjs   # check another parser (must export parse(text))
//   node run.mjs --list          # list case names
// Exit code: 0 when every case passes, 1 otherwise.
// A parser module must export `parse(text)` returning an array of rows,
// each row an array of strings. The built-in parser below is the reference
// implementation of the semantics documented in README.md.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));

// --- Reference parser (RFC 4180, lenient on bare quotes) -------------------
export function parse(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let fieldStarted = false;
  let i = 0;
  const endField = () => { row.push(field); field = ""; fieldStarted = false; };
  const endRow = () => { endField(); rows.push(row); row = []; };
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; }
        else { inQuotes = false; i += 1; }
      } else { field += ch; i += 1; }
      continue;
    }
    if (ch === '"' && field === "" && !fieldStarted) { inQuotes = true; fieldStarted = true; i += 1; continue; }
    if (ch === ",") { endField(); i += 1; continue; }
    if (ch === "\r" || ch === "\n") {
      endRow();
      if (ch === "\r" && text[i + 1] === "\n") i += 2; else i += 1;
      continue;
    }
    field += ch; fieldStarted = true; i += 1;
  }
  // EOF: a pending row exists only if something was consumed for it.
  if (row.length > 0 || fieldStarted || field !== "") endRow();
  return rows;
}

// --- Runner ----------------------------------------------------------------
function deepEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--list")) {
    for (const c of JSON.parse(readFileSync(path.join(here, "cases.json"), "utf8"))) console.log(c.file);
    return 0;
  }
  let parseFn = parse;
  let parserName = "built-in reference parser";
  const pIdx = args.indexOf("--parser");
  if (pIdx !== -1) {
    const mod = await import(path.resolve(args[pIdx + 1]));
    parseFn = mod.parse ?? mod.default;
    parserName = args[pIdx + 1];
    if (typeof parseFn !== "function") { console.error(`parser module must export parse(text): ${args[pIdx + 1]}`); return 2; }
  }
  const manifest = JSON.parse(readFileSync(path.join(here, "cases.json"), "utf8"));
  console.log(`parser: ${parserName} — ${manifest.length} cases`);
  let passed = 0;
  for (const c of manifest) {
    const text = readFileSync(path.join(here, c.file), "utf8");
    let got;
    try { got = await parseFn(text); } catch (e) { console.log(`FAIL ${c.file} (threw: ${e.message})`); continue; }
    if (deepEqual(got, c.expected)) { passed += 1; console.log(`PASS ${c.file}`); }
    else {
      console.log(`FAIL ${c.file}`);
      console.log(`  expected: ${JSON.stringify(c.expected).slice(0, 300)}`);
      console.log(`  got:      ${JSON.stringify(got).slice(0, 300)}`);
    }
  }
  console.log(`${passed}/${manifest.length} passed`);
  return passed === manifest.length ? 0 : 1;
}

process.exitCode = await main();
