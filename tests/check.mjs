import { Round } from "../src/game/sim.mjs";
import assert from "node:assert/strict";
for (let side of [0, 1]) {
  let m = new Round(3, 1, 544, side);
  assert.equal(m.tank.hp, m.tank.max);
}
let r = new Round(0),
  p = r.units[0];
r.damage(r.barrels[0], 50, p);
assert.ok(r.barrels[1].hp <= 0);
assert.equal(r.visible({ x: 500, y: 480 }, { x: 750, y: 480 }), false);
assert.equal(r.cover({ x: 746, y: 540 }, { x: 923, y: 540 }), true);
r.charge[0] = 5;
r.strike(p, { x: 575, y: 304 });
assert.equal(r.projectiles.length, 5);
console.log("passed");
import { cameraRoom, inView } from "../src/game/sim.mjs";
assert.equal(inView({ x: 520, z: 480 }, { x: 730, y: 480 }), false);
assert.equal(inView({ x: 390, z: 345 }, { x: 550, y: 345 }), true);
assert.ok(cameraRoom({ x: 510, y: 480 }, { x: 636, y: 480 }, 39, 60) < 0.6);
assert.equal(cameraRoom({ x: 400, y: 340 }, { x: 500, y: 340 }, 39, 60), 1);
let game = new Round(0);
game.player = 0;
let unit = game.units[0];
unit.cd = 0;
game.tick(1 / 30, { aim: { x: 560, y: 340 }, tapShot: true });
assert.equal(unit.ammo, 23);
for (let j = 0; j < 12; j++) game.tick(1 / 30, { aim: { x: 560, y: 340 } });
assert.equal(unit.ammo, 23);
console.log("Single click and release passed");

function arena() {
  const m = new Round(0, 1, 17);
  m.player = 0;
  for (const n of m.units.slice(1)) Object.assign(n, { hp: 0, dead: 100 });
  Object.assign(m.units[0], {
    x: 130,
    y: 390,
    cd: 0,
    inv: 0,
    angle: Math.PI / 2,
  });
  return m;
}
for (const [stance, speed] of [
  ["sprint", 184],
  ["crouch", 63],
  ["ads", 79],
  ["walk", 116],
]) {
  const m = arena(),
    u = m.units[0];
  m.tick(1 / 30, { dx: 1, [stance]: true });
  assert.ok(Math.abs(u.x - 130 - speed / 30) < 0.001);
}
for (const evade of ["slide", "roll"]) {
  const m = arena(),
    u = m.units[0];
  m.tick(1 / 30, { evade, dx: 1, fire: true, aim: { x: 270, y: 390 } });
  assert.equal(u.ammo, 24);
  assert.equal(u.action, evade);
  for (let i = 0; i < 20; i++) m.tick(1 / 30, {});
  assert.ok(u.x > 205 && u.x < 250);
  m.tick(1 / 30, { evade });
  assert.equal(u.action, null);
}
for (const headId of [-1, 6]) {
  const m = arena(),
    a = m.units[0],
    b = m.units[6];
  Object.assign(b, { x: 238, y: 390, hp: 100, inv: 0 });
  const events = [];
  m.emit = (...args) => events.push(args);
  m.shoot(a, { x: b.x, y: b.y, headId }, true);
  assert.equal(b.hp, headId === 6 ? 32 : 66);
  assert.equal(events.find((e) => e[0] === "hit")[2], headId === 6);
  m.damage(a, 10, b);
  assert.ok(events.some((e) => e[0] === "incoming"));
}
assert.ok(cameraRoom({ x: 730, y: 257 }, { x: 900, y: 257 }, 39, 53) < 0.6);
console.log(
  "Movement, cooldown, headshots, damage direction and camera checks passed",
);
const squad = new Round(0, 1, 889);
squad.player = 0;
let [lead, scout, heavy, sniper, engineer, medic, opponent] = squad.units;
squad.command("Hold", { x: 356, y: 343 }, 1);
assert.equal(squad.order.kind, "Hold");
assert.equal(squad.formation, 1);
assert.notDeepEqual(squad.slot(heavy), squad.slot(scout));
squad.command("Follow", lead, 0);
const initial = squad.slot(scout);
lead.x += 24;
assert.notDeepEqual(initial, squad.slot(scout));
squad.command("Focus", opponent, 1);
assert.equal(squad.order.target, opponent);
squad.command("Auto", lead);
assert.equal(squad.order, null);
Object.assign(lead, { x: 395, y: 385, inv: 0, hp: 0, dead: 2 });
Object.assign(medic, { x: 391, y: 385 });
squad.aid(medic, squad.patient(medic));
assert.equal(lead.hp, 42);
assert.equal(lead.revived, true);
squad.aid(medic, lead);
assert.equal(lead.hp, 42);
squad.command("Flank", lead, 2);
assert.notDeepEqual(squad.slot(scout), squad.slot(scout, squad.order, 0));
squad.order.until = 0.01;
squad.tick(1 / 30);
assert.equal(squad.order, null);
for (let i = 0; i < 6; i++) {
  opponent.inv = 0;
  opponent.hp = 1;
  squad.damage(opponent, 1, lead);
}
assert.ok(squad.recon[0] > 0 && squad.support[0] > 0);
console.log("Orders, formations, medic cooldowns and support checks passed");
for (const scenario of [
  "body",
  "head",
  "shield",
  "cover",
  "range",
  "wall",
  "aligned",
  "high",
]) {
  const m = arena(),
    a = m.units[0],
    b = m.units[6],
    log = [];
  m.emit = (...args) => log.push(args);
  Object.assign(b, {
    x: 238,
    y: 390,
    hp: 100,
    inv: scenario === "shield" ? 1 : 0,
  });
  if (scenario === "range") {
    a.gun = 1;
    b.x = 540;
  }
  if (scenario === "cover") {
    Object.assign(a, { x: 746, y: 540 });
    Object.assign(b, { x: 923, y: 540, kneel: true });
  }
  if (scenario === "wall") {
    Object.assign(a, { x: 500, y: 480 });
    Object.assign(b, { x: 750, y: 480 });
  }
  const fire = () => {
    a.cd = 0;
    m.shoot(
      a,
      {
        x: b.x,
        y: b.y,
        headId: scenario === "head" ? 6 : -1,
        locked: true,
        freeShot: ["high", "aligned"].includes(scenario),
        height: scenario === "high" ? 120 : 42,
      },
      true,
    );
  };
  fire();
  if (scenario === "cover") {
    assert.equal(b.hp, 100);
    assert(!log.some((e) => e[0] === "hit"));
    assert(log.some((e) => e[2] === "BLOCKED"));
  } else if (scenario === "aligned") assert.equal(b.hp, 66);
  else if (["body", "head"].includes(scenario)) {
    if (scenario === "body") fire();
    assert.ok(b.hp > 0);
    fire();
    assert.ok(b.hp <= 0);
    assert.equal(a.kills, 1);
  } else {
    assert.equal(b.hp, 100);
    if (["range", "shield"].includes(scenario))
      assert.equal(
        log.find((e) => e[0] === "notice")[2],
        scenario === "range" ? "OUT OF RANGE" : "PROTECTED",
      );
  }
}
const timed = arena();
for (let i = 0; i < 30; i++)
  timed.tick(1 / 30, { dx: 1, evade: i === 0 ? "roll" : null });
assert.equal(timed.units[0].evade, 0);
assert.ok(timed.units[0].run);
console.log(
  "Body, head, shield, cover, range, wall, free aim and roll recovery passed",
);
// Exercise a moving target after selection and check exact damage feedback.
for (let ads of [true, false])
  for (let distance of [150, 470, 600, 900]) {
    for (let i = 0; i < 20; i++) {
      const m = arena(),
        a = m.units[0],
        b = m.units[6],
        hits = [];
      m.rand = () => i / 19;
      Object.assign(a, { x: 100, y: 330, ads, run: true });
      Object.assign(b, { x: 100 + distance, y: 330, hp: 100, inv: 0 });
      m.barrels = [];
      m.emit = (...args) => {
        if (args[0] === "hit") hits.push(args);
      };
      m.shoot(
        a,
        { target: b, x: b.x, y: 285, locked: true, headId: -1, height: 28 },
        true,
      );
      assert.equal(hits.length, 1, JSON.stringify({ ads, distance, i }));
      assert.equal(hits[0][4], 100 - b.hp);
      if (distance <= 470) assert.equal(b.hp, 66);
      else assert(b.hp > 66 && b.hp < 80);
    }
  }
{
  const m = arena(),
    a = m.units[0],
    b = m.units[6],
    hits = [];
  Object.assign(b, { x: 245, y: 390, hp: 8, inv: 0 });
  m.emit = (...args) => {
    if (args[0] === "hit") hits.push(args);
  };
  m.shoot(a, { x: 245, y: 390 }, true);
  assert.equal(hits[0][4], 8);
}
console.log(
  "160 moving target shots, falloff and capped elimination damage passed",
);
{
  const m = arena(),
    a = m.units[0],
    b = m.units[6],
    log = [];
  const edgeY = 257 + 53 * (Math.cos(Math.PI / 90) + Math.sin(Math.PI / 90));
  Object.assign(a, { x: 100, y: edgeY + 2, ads: false, run: true });
  Object.assign(b, { x: 1000, y: edgeY + 2, hp: 100, inv: 0 });
  m.rand = () => 1;
  m.barrels = [];
  m.emit = (...args) => log.push(args);
  m.shoot(
    a,
    { target: b, x: b.x, y: b.y, locked: true, headId: -1, height: 28 },
    true,
  );
  assert.equal(b.hp, 100);
  assert(log.some((e) => e[2] === "BLOCKED"));
  assert(!log.some((e) => e[0] === "hit"));
}
{
  const m = arena(),
    a = m.units[0],
    b = m.units[6],
    log = [];
  const edgeY = 257 + 53 * (Math.cos(Math.PI / 90) + Math.sin(Math.PI / 90));
  Object.assign(a, { x: 100, y: edgeY + 12, ads: false, run: true });
  Object.assign(b, { x: 1000, y: edgeY + 12, hp: 100, inv: 0 });
  m.rand = () => 1;
  m.barrels = [];
  m.emit = (...args) => log.push(args);
  m.shoot(
    a,
    { target: b, x: b.x, y: b.y, locked: true, headId: -1, height: 28 },
    true,
  );
  assert(b.hp < 100);
  assert(log.some((e) => e[0] === "hit"));
}
console.log(
  "Grazing shot into pen holder is blocked without false hit feedback",
);
{
  const m = arena(),
    a = m.units[0],
    v = m.units[6];
  Object.assign(v, { x: 200, y: 390, hp: 100, inv: 1, angle: 0 });
  m.damage(v, 14, a);
  assert.ok(!v.impact);
  v.inv = 0;
  m.damage(v, 14, a);
  const light = v.impact;
  assert.ok(light.x > 0.99);
  a.x = 270;
  m.time += 0.2;
  m.damage(v, 48, a, true);
  assert.ok(
    v.impact.x < -0.99 && v.impact.power > light.power && v.impact.head,
  );
  m.spawn(v);
  assert.equal(v.impact, null);
}
console.log("Impact direction, intensity, invulnerability and respawn passed");
// Reproduce the old sniper kill through the mouse, from both sides.
for (const human of [true, false])
  for (const reverse of [true, false])
    for (let roll of [0.01, 0.5, 0.8, 0.99]) {
      const m = new Round(0),
        a = m.units[9],
        b = m.units[0];
      m.units = [a, b];
      m.barrels = [];
      m.player = 0;
      Object.assign(a, { x: reverse ? 923 : 746, y: 540, cd: 0, gun: 3 });
      Object.assign(b, { x: reverse ? 746 : 923, y: 540, kneel: true, inv: 0 });
      m.rand = () => roll;
      assert.equal(m.canShoot(a, b), false);
      m.shoot(a, b, human);
      assert.equal(b.hp, 100);
      assert.equal(b.lastHit, null);
    }
{
  const m = new Round(0),
    a = m.units[9],
    b = m.units[0];
  m.units = [a, b];
  m.barrels = [];
  m.player = 0;
  Object.assign(a, { x: 455, y: 110, cd: 0, gun: 3 });
  Object.assign(b, { x: 780, y: 110, kneel: true, inv: 0 });
  m.rand = () => 0.5;
  // A descending shot passes the book's front edge but meets its top.
  assert.equal(m.canShoot(a, b), false);
  m.shoot(a, b, false);
  assert.equal(b.hp, 100);
  b.kneel = false;
  a.cd = 0;
  assert(m.canShoot(a, b));
  m.shoot(a, b, false);
  assert(b.hp <= 0);
  assert.equal(b.lastHit.cause, "Sniper");
  assert.equal(b.lastHit.loss, 100);
  m.spawn(b);
  assert.equal(b.lastHit, null);
  for (const cause of [
    "Fuel barrel",
    "Airstrike",
    "Rocket",
    "Grenade",
    "Gunship",
  ]) {
    b.hp = 100;
    b.inv = 0;
    m.blast({ x: b.x + 10, y: b.y }, 116, 156, a, cause);
    assert.equal(b.lastHit.cause, cause);
    assert.equal(b.lastHit.angle, Math.PI / 2);
  }
}
console.log("Sniper, crouching, cover height and damage attribution passed");
{
  const m = new Round(),
    p = m.units[0],
    bot = m.units[9];
  p.inv = 0;
  m.damage(p, 20, bot);
  m.time = 6;
  m.damage(p, 40, bot);
  m.damage(p, 104, bot);
  assert.deepEqual(
    p.recent.map((h) => h.loss),
    [40, 40],
  );
  assert.equal(p.lastHit.cause, "Sniper");
  m.spawn(p);
  assert.equal(p.recent.length, 0);
}
