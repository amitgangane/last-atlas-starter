import assert from "node:assert/strict";
import { Round, peekPlan, dist } from "../src/game/sim.mjs";
import { recorder } from "../src/game/replay.js";
import { relative } from "../src/render/spatial.mjs";
function arena(x, y, tx) {
  const m = new Round(0);
  m.player = 0;
  m.barrels = [];
  const a = m.units[0],
    b = m.units[6];
  m.units = [a, b];
  Object.assign(a, { x, y, cd: 0, inv: 0 });
  Object.assign(b, {
    x: tx,
    y,
    inv: 0,
    think: 100,
    cd: 100,
    way: { x: tx, y },
  });
  return { m, a, b, tick: (params) => m.tick(1 / 30, { aim: b, ...params }) };
}
{
  const { m, a, b, tick } = arena(810, 219, 1040);
  tick();
  assert(a.kneel && a.sheltered && !m.canShoot(b, a));
  for (let i = 0; i < 8; i++) tick({ ads: true });
  assert(a.peeking && !a.kneel && m.canShoot(b, a));
  tick({ fire: true });
  assert(b.hp < 100);
  for (let i = 0; i < 10; i++) tick();
  assert(a.kneel && dist(a, { x: 810, y: 219 }) < 0.01);
  tick({ tapShot: true });
  for (let i = 0; i < 8; i++) tick();
  assert.equal(a.ammo, 22);
  tick({ dx: -1 });
  assert(!a.peek);
}
{
  const { m, a, b, tick } = arena(518, 110, 780);
  tick();
  assert(a.kneel && !m.canShoot(b, a));
  tick({ fire: true });
  assert(a.peeking && b.hp < 100);
  tick();
  assert(a.kneel);
}
{
  const { m, a, b, tick } = arena(810, 250, 1040);
  tick({ fire: true });
  assert.equal(a.ammo, 24);
  assert.equal(a.coverState, "MOVE TO EDGE");
}
const tape = recorder(),
  m = new Round(0);
for (let i = 0; i < 60; i++) {
  m.units[0].x = i;
  tape.capture(m);
}
assert.equal(tape.count, 40);
assert.equal(tape.at(0).units[0].x, 20);
assert.equal(tape.at(39).units[0].x, 59);
const ear = { x: 0, y: 0 };
for (const heading of [0, Math.PI / 2, Math.PI]) {
  const pos = (a) => ({ x: Math.sin(a), y: Math.cos(a) });
  assert(relative(pos(heading), ear, heading).forward > 0.99);
  assert(relative(pos(heading + Math.PI), ear, heading).forward < -0.99);
  assert(relative(pos(heading - Math.PI / 2), ear, heading).right > 0.99);
  assert(relative(pos(heading + Math.PI / 2), ear, heading).right < -0.99);
}
console.log("Cover, peeking, playback buffer and listener rotation passed");
