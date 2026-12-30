import assert from "node:assert/strict";
import { regions, relief } from "../src/ui/photomap.js";
const book = {
  label: "book",
  score: 0.95,
  box: { xmin: 0.21, ymin: 0.12, xmax: 0.55, ymax: 0.45 },
};
const areas = regions([
  book,
  { ...book, score: 0.6 },
  { ...book, label: "person" },
]);
assert.equal(areas.length, 1);
const depth = new Uint8Array(608 * 352);
for (let y = 45; y < 154; y++) depth.fill(80, y * 608 + 134, y * 608 + 324);
const flat = relief(null, areas[0]),
  raised = relief(depth, areas[0]);
assert.ok(raised.height > flat.height);
assert.equal(raised.grid.length, 289);
assert.equal(raised.grid[144], 1);
assert.ok(raised.grid.every((v) => v >= 0 && v <= 1));
console.log("Duplicate suppression and relative depth checks passed");
