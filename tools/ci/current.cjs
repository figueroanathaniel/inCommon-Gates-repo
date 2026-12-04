// Read the two UMD consumer modules as a browser would. Exercise only synthetic chart data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { extractBaziCurrentSignals } = require(path.resolve(process.argv[2]));
const browser = vm.createContext({});
for (const name of ["arena-grid", "consensus-ledger"]) {
  const code = fs.readFileSync(path.join(process.argv[3], name + ".js"), "utf8");
  vm.runInContext(code, browser, { timeout: 2000 });
}
const year = 2027;
const signals = extractBaziCurrentSignals({
  year: "甲戌", month: "丙寅", day: "甲戌", hour: "甲子", ianaTz: "America/New_York",
}, year);
const baseline = signals.find(row => row.start === "baseline");
assert.ok(baseline && signals.some(row => row.start.startsWith("2027-")));
const companion = { ...baseline, system: "ASTROLOGY", label: "Synthetic reference" };
const grid = browser.ArenaGrid.buildArenaGrid([...signals, companion], year);
const entries = grid.rows.flatMap(row => grid.cells[row].general).filter(entry => entry.system === "BAZI");
for (const signal of signals) {
  const cell = entries.find(entry => entry.meta?.sourceTraceId === signal.sourceTraceId);
  assert.ok(cell, "A BaZi signal lost its source trace in the host grid");
  assert.deepEqual(Array.from(cell.meta.bridgeThemes), signal.bridgeThemes);
}
const ledger = browser.ConsensusLedger.buildLedger(grid);
assert.ok(ledger.convergence.some(group => group.signals.some(entry =>
  entry.system === "BAZI" && entry.meta.sourceTraceId === baseline.sourceTraceId)));
console.log("The host grid and consensus ledger retained the Academy reference.");
