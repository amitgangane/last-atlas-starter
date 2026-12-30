import assert from "node:assert/strict";
import { analyze, W, H } from "../src/game/reconstruct.mjs";
const frame = new Uint8Array(W * H * 4).fill(170);
assert.equal(analyze(frame).objects.length, 0);
function paint(x, y, w, h, r, g, b) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) frame.set([r, g, b, 255], 4 * (j * W + i));
}
paint(0, 0, W, 12, 70, 30, 20);
paint(21, 27, 60, 24, 218, 28, 52);
paint(160, 80, 28, 28, 30, 45, 65);
const map = analyze(frame);
assert.equal(map.objects.length, 2);
assert.ok(map.objects[0][5] < 40 && map.objects[1][5] > 40);
globalThis.CUSTOM_LAYOUT = map;
const { Round } = await import("../src/game/sim.mjs");
for (let mode = 0; mode < 4; mode++)
  for (const flip of [0, 1]) {
    const game = new Round(mode, 1, 42, flip);
    for (const point of [...game.units, ...game.barrels]) {
      for (const [, x, y, w, d] of map.objects)
        assert.ok(
          Math.abs(point.x - x) > w / 2 || Math.abs(point.y - y) > d / 2,
        );
    }
    for (let i = 0; i < 300; i++) game.tick(1 / 30, {});
    assert.ok(game.units.every((u) => Number.isFinite(u.x + u.y)));
  }
console.log("Automatic cover and four-mode simulation checks passed");
