// results.js: loads the query results written by scripts/run_analysis.py,
// shared by build_deck.js and build_summary.js so both read identical numbers.

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

// The result CSVs are written by pandas from our own queries: no quoted fields or embedded commas.
function csv(name) {
  const [head, ...lines] = fs.readFileSync(path.join(ROOT, "results", `${name}.csv`), "utf8").trim().split("\n");
  const cols = head.split(",");
  return lines.map((l) => {
    const vals = l.split(",");
    if (vals.length !== cols.length) throw new Error(`${name}.csv: unexpected field count in "${l}"`);
    return Object.fromEntries(cols.map((c, i) => [c, vals[i] === "" ? null : isNaN(vals[i]) ? vals[i] : Number(vals[i])]));
  });
}
const by = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r]));

const n = (v) => Number(v).toLocaleString("en-US");
const p2 = (v) => `${Number(v).toFixed(2)}%`;

module.exports = { ROOT, csv, by, n, p2 };
