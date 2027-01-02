import { custom } from "./layout.mjs";
export const guns = [
  ["Rifle", 24, 0.185, 24, 470, 1.5],
  ["Shotgun", 19, 0.8, 6, 230, 1.65],
  ["Machine gun", 15, 0.095, 60, 390, 2.4],
  ["Sniper", 104, 1.48, 5, 860, 2],
  ["Rocket launcher", 110, 1.65, 2, 600, 2.5],
];
// Only the controlled soldier gets a longer ballistic tail. Bots still
// decide when to approach and engage at the original distances.
export const reach = (gun) => [1400, 300, 840, 1400, 600][gun];
export const modes = [
  "Team battle",
  "Capture the flag",
  "Survival",
  "Tank hunt",
];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  pt = (x, y) => ({ x, y });
const rect = (x, y, w, d, angle, h) => ({
  x,
  y,
  w: w / 2,
  d: d / 2,
  c: Math.cos((angle * Math.PI) / 180),
  s: Math.sin((angle * Math.PI) / 180),
  h,
});
const deck = rect(228, 345, 376, 268, -19, 17),
  walls = custom
    ? custom.objects.flatMap(([name, x, y, w, d, h, t]) =>
        custom.surfaces && name === "laptop"
          ? [rect(x, y - d / 2, w, 9, 0, h), rect(x, y, w, d, 0, 12)]
          : [rect(x, y, w, d, t, h)],
      )
    : [
        rect(184, 218, 384, 20, -19, 250),
        rect(644, 119, 177, 264, 31, 27),
        rect(880, 257, 106, 106, 2, 112),
        rect(606, 480, 85, 221, 24, 94),
        rect(847, 535, 79, 134, -18, 47),
      ];
export const bases = [pt(66, 390), pt(1055, 390)];
function hit(a, b, o, p = 0) {
  let x = a.x - o.x,
    y = a.y - o.y,
    u = b.x - a.x,
    v = b.y - a.y,
    X = x * o.c + y * o.s,
    Y = y * o.c - x * o.s,
    U = u * o.c + v * o.s || 1e-9,
    V = v * o.c - u * o.s || 1e-9,
    w = o.w + p,
    d = o.d + p;
  let i = (-w - X) / U,
    j = (w - X) / U,
    k = (-d - Y) / V,
    l = (d - Y) / V;
  let t = Math.max(0, Math.min(i, j), Math.min(k, l));
  return t <= Math.min(1, Math.max(i, j), Math.max(k, l)) ? t : 2;
}
export const floor = (a) => {
  if (custom) return 0;
  const x = a.x - deck.x,
    y = a.y - deck.y,
    u = Math.abs(x * deck.c + y * deck.s),
    v = y * deck.c - x * deck.s;
  return u > deck.w || Math.abs(v) > deck.d
    ? 0
    : u < 174 && v > -119 && v < 24
      ? 18.6
      : 16.1;
};
// Intersect the full bullet segment with each solid cover volume.
// A descending shot can enter through the top after crossing the near edge.
const muzzleHeight = (a) => floor(a) + (a.kneel ? 27 : 36);
const centerHeight = (b) =>
  floor(b) +
  (b.barrel ? 18 : b.tank ? 22 : b.dive > 0 ? 12 : b.kneel ? 21 : 28);
function obstruction(a, b, start, end) {
  let first = 2;
  for (const box of walls) {
    const entry = hit(a, b, box);
    if (entry > 1 || entry >= first) continue;
    if (start + (end - start) * entry <= box.h) {
      first = entry;
      continue;
    }
    if (end >= box.h) continue;
    const top = (box.h - start) / (end - start);
    if (top <= 1 - hit(b, a, box)) first = Math.min(first, top);
  }
  return first;
}
const blocked = (a, b, p = 11) => walls.some((o) => hit(a, b, o, p) <= 1);
const inside = (a) =>
  a.x >= 0 && a.x <= 1120 && a.y >= -40 && a.y <= 650 && !blocked(a, a);
function clearSpot(origin, radius) {
  let best = pt(560, 10),
    cost = Infinity;
  if (!blocked(origin, origin, radius)) return origin;
  for (let x = 100; x <= 1020; x += 24)
    for (let y = 20; y <= 600; y += 24) {
      const q = pt(x, y),
        d = dist(q, origin);
      if (d < cost && !blocked(q, q, radius)) {
        best = q;
        cost = d;
      }
    }
  return best;
}
const nodes = [];
for (let o of walls)
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      let u = i * (o.w + 16),
        v = j * (o.d + 16),
        a = pt(o.x + u * o.c - v * o.s, o.y + u * o.s + v * o.c);
      if (inside(a)) nodes.push(a);
    }
let costs = nodes.map((a) =>
  nodes.map((b) => (blocked(a, b) ? 1e5 : dist(a, b))),
);
for (let k in nodes)
  for (let i in nodes)
    for (let j in nodes)
      costs[i][j] = Math.min(costs[i][j], costs[i][k] + costs[k][j]);
function nearest(a) {
  if (!nodes.length) return bases[0];
  return nodes.reduce((b, n) => (dist(a, n) < dist(a, b) ? n : b));
}
function nav(a, b) {
  if (!inside(b)) b = nearest(b);
  if (!blocked(a, b)) return b;
  let best = 1e6,
    p = b,
    ends = nodes.map((n) => (blocked(n, b) ? 1e6 : dist(n, b)));
  nodes.forEach((n, i) => {
    let d = dist(a, n);
    if (d < 2 || blocked(a, n)) return;
    ends.forEach((e, j) => {
      let c = d + costs[i][j] + e;
      if (c < best) {
        best = c;
        p = n;
      }
    });
  });
  return p;
}
function circle(a, b, o, r) {
  let x = b.x - a.x,
    y = b.y - a.y,
    l = x * x + y * y || 0.01,
    t = clamp(((o.x - a.x) * x + (o.y - a.y) * y) / l, 0, 1);
  return (o.x - a.x - t * x) ** 2 + (o.y - a.y - t * y) ** 2 < r * r ? t : 2;
}
const lerp = (a, b, t) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
export const roles = [
  "Leader",
  "Scout",
  "Heavy",
  "Sniper",
  "Engineer",
  "Medic",
];
export const commands = ["Auto", "Follow", "Hold", "Flank", "Focus"];
export const formations = ["Wedge", "Line", "Split"];
// Choose a reversible, collision-free step along the face of nearby cover.
export function peekPlan(a, b) {
  if (!b || dist(a, b) < 20) return null;
  const length = dist(a, b);
  let wall,
    near = 52;
  for (const o of walls) {
    const r = hit(a, b, o);
    if (r < 1 && r * length < near) {
      near = r * length;
      wall = o;
    }
  }
  if (!wall) return null;
  const target = b.height ?? (b.hp != null ? centerHeight(b) : floor(b) + 28);
  // Free aim moves with the camera during a sidestep. A locked target stays in world space.
  const clear = (p) =>
    obstruction(
      p,
      b.freeShot ? pt(b.x + p.x - a.x, b.y + p.y - a.y) : b,
      floor(p) + 36,
      target,
    ) > 1;
  const origin = pt(a.x, a.y);
  if (clear(origin)) return { origin, edge: origin, kind: "UP" };
  const { c, s, w, d } = wall;
  const x = a.x - wall.x,
    y = a.y - wall.y,
    u = x * c + y * s,
    v = y * c - x * s;
  const moves = [];
  if (Math.abs(u) > w)
    for (const margin of [16, 25, 34])
      for (const sign of [-1, 1]) moves.push([0, sign * (d + margin) - v]);
  if (Math.abs(v) > d)
    for (const margin of [16, 25, 34])
      for (const sign of [-1, 1]) moves.push([sign * (w + margin) - u, 0]);
  for (const [du, dv] of moves.sort(
    (a, b) => Math.hypot(...a) - Math.hypot(...b),
  )) {
    if (Math.hypot(du, dv) > 58) continue;
    const edge = pt(a.x + c * du - s * dv, a.y + s * du + c * dv);
    if (!inside(edge) || blocked(a, edge, 9) || !clear(edge)) continue;
    const kind =
      (edge.x - a.x) * (a.y - b.y) + (edge.y - a.y) * (b.x - a.x) > 0
        ? "RIGHT"
        : "LEFT";
    return { origin, edge, kind, wall };
  }
  return { origin, edge: null, kind: "BLOCKED", wall };
}
function resetPeek(a) {
  a.peek = null;
  a.peeking = false;
  a.coverState = "";
  a.queuedShot = false;
}
function takeCover(a, target, expose, dt) {
  const plan = a.peek;
  if (!plan) return;
  const out = expose && !!plan.edge && !a.reload && !a.throw;
  const dest = out ? plan.edge : plan.origin;
  const d = dist(a, dest),
    k = d ? Math.min(1, (dt * 192) / d) : 1;
  a.x += (dest.x - a.x) * k;
  a.y += (dest.y - a.y) * k;
  a.angle = Math.atan2(target.x - a.x, target.y - a.y);
  a.sheltered = !out;
  a.kneel = !out;
  a.run = k < 1;
  a.peeking = out && k === 1;
  a.coverState = out
    ? "PEEK " + plan.kind
    : k < 1
      ? "RETURN"
      : !plan.edge
        ? "MOVE TO EDGE"
        : "IN COVER";
}

export class Round {
  constructor(mode = 0, diff = 1, seed = 1, flip = 0, emit = () => {}) {
    this.rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    this.formation = 0;
    this.order = null;
    this.contact = [null, null];
    this.nextGrenade = [0, 0];
    this.recon = [0, 0];
    this.support = [0, 0];
    this.supportTime = [0, 0];
    this.mode = mode;
    this.diff = diff;
    this.flip = flip;
    this.emit = emit;
    this.time = 0;
    this.score = [0, 0];
    this.kills = [0, 0];
    this.charge = [0, 0];
    this.wave = 1;
    this.winner = -1;
    this.projectiles = [];
    this.flags = [null, null];
    this.bases = flip ? [bases[1], bases[0]] : bases;
    this.goals = this.bases.map((b) => pt(b.x < 500 ? 340 : 771, 406));
    this.priority = seed % 2;
    this.player = -1;
    this.units = [];
    this.barrels = [
      [396, 514],
      [450, 564],
      [mode === 3 ? 685 : 728, mode === 3 ? 287 : 344],
      [789, 373],
      [385, 66],
      [927, 125],
    ].map(([x, y]) => ({ ...pt(x, y), hp: 26, barrel: true }));
    if (custom)
      for (const d of this.barrels) Object.assign(d, clearSpot(d, 18));
    for (let i = 0; i < 12; i++) {
      let a = {
        id: i,
        role: roles[i % 6],
        team: i >= 6 ? 1 : 0,
        gun: [0, 1, 2, 3, 4, 0][i % 6],
        kills: 0,
      };
      this.units.push(a);
      this.spawn(a);
    }
    if (mode == 3) {
      let a = (this.tank = {
        ...pt(flip ? 398 : 725, 345),
        hp: flip ? 6700 : 8980,
        max: flip ? 6700 : 8980,
        team: 1,
        tank: true,
        id: 12,
        angle: 0,
        cd: 2,
        kills: 0,
      });
      if (custom) Object.assign(a, clearSpot(a, 48));
      this.units.push(a);
    }
  }
  spawn(a) {
    resetPeek(a);
    a.impact = null;
    a.lastHit = null;
    a.recent = [];
    let b = this.bases[a.team],
      h = this.mode == 2 && a.team ? 43 + this.wave * 10.5 : 100;
    Object.assign(a, {
      x: b.x + (b.x < 500 ? 1 : -1) * (a.id % 3) * 29,
      y: 325 + (a.id % 6) * 51,
      hp: h,
      max: h,
      streak: 0,
      aid: 0,
      revived: false,
      cd: 0.3,
      inv: this.mode === 0 && b.x < 500 ? 1.53 : 1.4,
      reload: 0,
      ammo: guns[a.gun][3],
      think: 0,
      gren: 5 + this.rand() * 8,
      angle: b.x < 500 ? 1.57 : -1.57,
      run: false,
      dive: 0,
      hurt: 0,
      throw: 0,
      dead: 0,
      target: null,
      way: null,
      kneel: false,
      sprint: false,
      evade: 0,
      evadeCD: 0,
      action: null,
      flash: 0,
      ads: false,
    });
    if (custom) Object.assign(a, clearSpot(a, 11));
  }
  equip(a, g) {
    if (a.gun === g) return;
    a.gun = g;
    a.reload = guns[g][5];
    a.ammo = 0;
  }
  visible(a, b) {
    return !walls.some((o) => o.h > 50 && hit(a, b, o) <= 1);
  }
  cover(a, b) {
    return (
      walls.some(
        (o) => o.h < 50 && hit(a, b, o) < 1 && dist(b, o) < o.d + 105,
      ) ||
      this.barrels.some(
        (o) => o.hp > 0 && dist(o, b) < 64 && circle(a, b, o, 20) <= 1,
      )
    );
  }
  canShoot(a, b) {
    return obstruction(a, b, muzzleHeight(a), centerHeight(b)) > 1;
  }
  damage(
    b,
    n,
    a,
    head = false,
    covered = false,
    cause = guns[a.gun]?.[0] || "Shot",
    source = a,
  ) {
    if (b.hp <= 0 || b.inv > 0) return;
    const previousHP = b.hp;
    b.hp -=
      n *
      (b.tank && a.role === "Engineer" ? 1.4 : 1) *
      (this.mode === 1 && !b.barrel ? 0.68 : 1);
    b.hurt = 0.16;
    if (b.barrel) {
      if (b.hp <= 0) this.blast(b, 115, 142, a, "Fuel barrel");
      return;
    }
    if (!b.tank) {
      const theta = Math.atan2(b.x - a.x, b.y - a.y) - b.angle;
      const power = Math.min(
        1.3,
        (previousHP - b.hp) / 48 + (head ? 0.38 : 0.13),
      );
      const extra = b.impact?.time === this.time ? b.impact.power : 0;
      b.impact = {
        time: this.time,
        x: Math.sin(theta),
        z: Math.cos(theta),
        head,
        power: Math.min(1.45, power + extra),
      };
    }
    if (a.id === this.player && b.team !== a.team)
      this.emit("hit", b, head, covered, previousHP - Math.max(0, b.hp));
    if (!b.tank) {
      const angle = Math.atan2(source.x - b.x, source.y - b.y);
      b.lastHit = {
        killer: a.id,
        source: pt(source.x, source.y),
        flight: source.flight,
        cause,
        angle,
        loss: Math.ceil(previousHP) - Math.max(0, Math.ceil(b.hp)),
        time: this.time,
        blast: source !== a,
        head,
      };
      b.recent = (b.recent || []).filter((hit) => this.time - hit.time <= 5);
      b.recent.push(b.lastHit);
    }
    if (b.id === this.player) this.emit("incoming", a, b);
    if (b.hp > 0) return;
    b.dead = this.mode === 1 ? (this.bases[b.team].x < 500 ? 3.24 : 2.98) : 3.1;
    b.run = false;
    this.last = b;
    if (this.flags[b.team] === b) this.flags[b.team] = null;
    if (a.team !== b.team) {
      a.kills++;
      this.kills[a.team]++;
      this.charge[a.team] = Math.min(5, this.charge[a.team] + 1);
      if (!this.mode) this.score = this.kills.slice();
    }
    if (a.team !== b.team && !a.tank && a.hp > 0) {
      a.streak++;
      if (a.streak === 3) {
        this.recon[a.team] = this.time + 9;
        this.emit("scan", a);
      }
      if (a.streak === 6) {
        this.support[a.team] = this.time + 6;
        this.supportTime[a.team] = this.time;
        this.emit("support", a);
      }
    }
    this.emit("kill", b, a);
    if (b.tank) {
      this.winner = 0;
      this.blast(b, 135, 140, a, "Tank blast");
    }
  }
  blast(p, r, n, a, cause = "Explosion") {
    this.emit("blast", p, r);
    for (let b of [...this.barrels, ...this.units]) {
      if (b.hp <= 0 || b.team === a.team) continue;
      let d = dist(p, b);
      if (d < r)
        this.damage(
          b,
          n *
            (1 - (0.8 * d) / r) *
            (this.visible(p, b) ? 1 : 0.35) *
            (b.tank ? 1.6 : 1),
          a,
          false,
          false,
          cause,
          p,
        );
    }
  }
  launch(
    a,
    b,
    type = "grenade",
    delay = 0,
    cause = type === "grenade"
      ? "Grenade"
      : type === "air"
        ? "Airstrike"
        : a.tank
          ? "Tank rocket"
          : "Rocket",
  ) {
    let rocket = type === "rocket",
      air = type === "air",
      end = pt(b.x, b.y);
    if (rocket) {
      let t = 1;
      for (let o of walls) if (o.h > 50) t = Math.min(t, hit(a, b, o));
      end = lerp(a, b, Math.max(0, t - 0.01));
    }
    let life = air ? 1.35 + delay : rocket ? dist(a, end) / 520 + 0.02 : 1.55;
    this.projectiles.push({
      a,
      start: pt(a.x, a.y),
      end,
      life,
      total: life,
      type,
      cause,
    });
    if (!air && !rocket) {
      a.throw = 0.45;
      a.gren = 11;
      this.emit("throw", a);
    }
  }
  strike(a, p) {
    if (this.charge[a.team] < 5) return;
    this.charge[a.team] = 0;
    for (let j = -2; j <= 2; j++)
      this.launch(a, pt(p.x + j * 62, p.y + j * 24), "air", (j + 2) * 0.14);
    this.emit("strike", p);
  }
  shoot(a, b, human) {
    if (
      a.evade > 0 ||
      a.cd > 0 ||
      a.reload > 0 ||
      a.dive > 0 ||
      a.throw > 0 ||
      !b
    )
      return;
    if (human && b.target?.hp > 0) b = { ...b, x: b.target.x, y: b.target.y };
    let [name, damage, rate, mag, range, reload] = guns[a.gun],
      d = dist(a, b) || 1,
      ang = Math.atan2(b.x - a.x, b.y - a.y);
    a.angle = ang;
    a.cd = rate * (a.team ? [1.24, 1, 0.9][this.diff] : 1);
    a.ammo--;
    a.flash = 0.065;
    this.emit("shot", a);
    if (!a.ammo) {
      a.reload = reload;
      this.emit("reload", a);
    }
    let spread =
      (human
        ? a.ads
          ? 0.003
          : a.kneel
            ? 0.007
            : a.run
              ? 0.019
              : 0.012
        : a.team
          ? [0.165, 0.092, 0.051][this.diff]
          : 0.092) * (a.gun === 3 ? 0.52 : a.gun === 2 ? 1.45 : 1);
    const effective = range;
    if (human) {
      range = reach(a.gun);
      if (a.gun === 0) damage = 34;
      if (a.gun !== 1) spread = Math.min(spread, (a.ads ? 3 : 9) / range);
    }
    if (human && d > range && !b.freeShot && (b.locked || b.hp > 0))
      this.emit("notice", a, "OUT OF RANGE");
    if (a.gun === 4) {
      this.launch(a, lerp(a, b, Math.min(1, range / d)), "rocket");
      return;
    }
    for (let j = 0; j < (a.gun === 1 ? 8 : 1); j++) {
      let u =
          ang +
          (human && j === 0 && (a.ads || a.gun === 1 || b.headId >= 0)
            ? 0
            : (this.rand() - 0.5) * (spread * 2 + (a.gun == 1 ? 0.32 : 0))),
        end = pt(a.x + Math.sin(u) * range, a.y + Math.cos(u) * range),
        t = 1,
        victim;
      const muzzle = muzzleHeight(a);
      const height = b.height ?? (b.hp != null ? centerHeight(b) : muzzle);
      const slope = (height - muzzle) / d;
      const wall = obstruction(a, end, muzzle, muzzle + slope * range);
      t = Math.min(t, wall);
      for (let o of [...this.units, ...this.barrels]) {
        if (o.hp <= 0 || o.team === a.team) continue;
        let q = circle(a, end, o, o.tank ? 39 : o.barrel ? 15 : 12);
        if (
          q > 1 ||
          q >= wall ||
          (q >= t && !(human && q === 1 && t === 1 && dist(a, o) <= range))
        )
          continue;
        if (
          (!human && o !== b) ||
          (human && b.locked && b.target && o !== b.target && b.height != null)
        ) {
          const y = muzzle + slope * range * q - floor(o);
          if (y < 0 || y > (o.tank ? 44 : o.barrel ? 36 : o.kneel ? 39 : 50))
            continue;
        }
        if (human && b.freeShot) {
          const y = muzzle + slope * range * q - floor(o);
          if (y < 0 || y > (o.tank ? 44 : o.barrel ? 36 : o.kneel ? 39 : 50))
            continue;
        }
        victim = o;
        t = q;
      }
      if (victim) {
        let head =
          human &&
          b.headId === victim.id &&
          !victim.tank &&
          !victim.barrel &&
          Math.abs(u - ang) * range * t < 5;
        let low = !victim.barrel && this.cover(a, victim);
        if (human && victim.inv > 0) this.emit("notice", a, "PROTECTED");
        const covered = low && !head;
        const falloff =
          human && range > effective
            ? 1 -
              0.42 * clamp((range * t - effective) / (range - effective), 0, 1)
            : 1;
        const factor = human && covered ? (victim.kneel ? 0.45 : 0.7) : 1;
        this.damage(
          victim,
          damage *
            factor *
            falloff *
            (head ? 2 : 1) *
            (victim.dive > 0 ? 0.3 : victim.evade > 0 ? 0.55 : 1),
          a,
          head,
          covered,
        );
      }
      if (j < 3) {
        let tip = lerp(a, end, t);
        tip.height = Math.max(1, muzzle + slope * range * t);
        if (human && victim)
          tip.height =
            victim === b.target && b.height != null
              ? b.height
              : floor(victim) + (victim.kneel ? 19 : victim.barrel ? 18 : 27);
        if (human && victim?.barrel && j === 0)
          this.emit("notice", a, "BARREL");
        if (human && !victim && t < 1 && j === 0)
          this.emit("notice", a, "BLOCKED");
        if (human && victim && b.headId >= 0 && victim.id === b.headId)
          tip.height = floor(victim) + (victim.kneel ? 34 : 46);
        if (human && b.freeShot) {
          let y = floor(a) + (a.kneel ? 27 : 36);
          tip.height = Math.max(1, y + ((b.height - y) * range * t) / d);
        }
        tip.body = !!victim && !victim.barrel;
        tip.free = human && b.freeShot && !victim;
        this.emit("line", a, tip);
      }
    }
  }
  move(a, dx, dy, dt, speed = 0) {
    let l = Math.hypot(dx, dy);
    a.run = l > 0.05;
    if (!a.run) return;
    let v =
      ((speed || (a.dive > 0 ? 264 : this.flags[a.team] === a ? 165 : 116)) *
        dt) /
      Math.max(1, l);
    let x = clamp(a.x + dx * v, 0, 1120),
      y = clamp(a.y + dy * v, -40, 650);
    if (inside(pt(x, a.y))) a.x = x;
    if (inside(pt(a.x, y))) a.y = y;
  }
  command(kind, point, formation = this.formation) {
    this.formation = formation;
    this.order = null;
    if (kind !== "Auto") {
      let p = pt(clamp(point.x, 0, 1120), clamp(point.y, -40, 650));
      if (!inside(p)) p = nearest(p);
      let target =
        kind === "Focus"
          ? this.units
              .filter((u) => u.team && u.hp > 0)
              .sort((a, b) => dist(a, point) - dist(b, point))[0]
          : null;
      this.order = {
        ...p,
        kind,
        target,
        until:
          this.time +
          ({ Hold: 18, Follow: 90, Focus: 10, Flank: 12 }[kind] || 9),
      };
    }
    for (let a of this.units) if (!a.team) a.think = 0;
  }
  slot(a, o = this.order, formation = this.formation) {
    const leader = this.units[this.player],
      p = o.kind === "Follow" ? leader : o.target || o;
    let j = a.id - (a.id > this.player ? 1 : 0),
      side = j % 2 ? 1 : -1,
      row = 1 + (j >> 1);
    const heading =
      o.kind === "Follow"
        ? leader.angle
        : Math.atan2(p.x - this.bases[0].x, p.y - this.bases[0].y);
    let lateral = [
      j === 4 ? 0 : side * row * 42,
      (j - 2) * 51,
      j === 4 ? 0 : side * 106,
    ][formation];
    let back = [row * 44, 38, j === 4 ? 72 : row * 39][formation];
    if (o.kind === "Hold") back -= 45;
    if (o.kind === "Flank") {
      lateral = j === 4 ? 0 : side * ([99, 114, 141][formation] + row * 13);
      back = j === 4 ? 82 : [row * 37 - 68, 0, row * 55 - 100][formation];
    }
    if (o.kind === "Focus") back += a.role === "Sniper" ? 230 : 90;
    let f = Math.sin(heading),
      g = Math.cos(heading);
    const dest = pt(
      clamp(p.x - f * back + g * lateral, 10, 1110),
      clamp(p.y - g * back - f * lateral, -30, 640),
    );
    return inside(dest) ? dest : nearest(dest);
  }
  patient(a) {
    let best = null,
      score = 1e6;
    for (let u of this.units) {
      if (
        u === a ||
        u.team !== a.team ||
        u.tank ||
        u.hp > 65 ||
        (u.hp <= 0 && (u.revived || u.dead < 0.35))
      )
        continue;
      let d = dist(a, u);
      if (
        d > 165 ||
        (d > 39 && u.hp <= 0 && d > u.dead * 100) ||
        !this.visible(a, u)
      )
        continue;
      let cost = d + (u.hp <= 0 ? -150 : u.hp);
      if (cost < score) {
        best = u;
        score = cost;
      }
    }
    return best;
  }
  aid(a, u) {
    if (!u || dist(a, u) > 39 || a.aid > this.time) return;
    let revive = u.hp <= 0;
    if (revive) {
      u.recent = [];
      u.lastHit = null;
      u.revived = true;
      u.hp = 42;
      u.dead = 0;
      u.inv = 0.55;
      u.reload = 0;
      u.ammo = guns[u.gun][3];
      u.think = 0;
      u.cd = 0.22;
      u.dive = 0;
      u.hurt = 0;
    } else u.hp = Math.min(u.max, u.hp + 35);
    a.aid = this.time + (revive ? 6 : 3);
    u.care = this.time + 0.8;
    this.emit(revive ? "revive" : "heal", u, a);
  }
  think(a) {
    const team = a.team,
      foes = this.units.filter((b) => b.team !== team && b.hp > 0),
      base = this.goals[team],
      enemy = this.goals[1 - team],
      order = !team && this.player >= 0 && this.order;
    const range = guns[a.gun][4],
      report = this.contact[team],
      shared =
        report && report.until > this.time && report.unit.hp > 0
          ? report.unit
          : null;
    let best = Infinity,
      t = null;
    for (let b of foes) {
      if (!this.canShoot(a, b)) continue;
      let d = dist(a, b),
        cost =
          d +
          (b.hp < 40 ? -125 : 0) -
          (b === this.flags[1 - team] ? 255 : 0) -
          (b.tank ? (a.role === "Engineer" ? 320 : 120) : 0);
      if (b === shared && d < range) cost -= 65;
      if (b === order?.target) cost -= 900;
      if (cost < best) {
        best = cost;
        t = b;
      }
    }
    if (t && (!shared || t.hp < shared.hp || t === order?.target))
      this.contact[team] = { unit: t, until: this.time + 1.4 };
    a.target = t;
    let goal =
      t ||
      shared ||
      foes.reduce((b, n) => (!b || dist(a, n) < dist(a, b) ? n : b), null) ||
      enemy;
    const danger = this.projectiles.find(
      (p) =>
        p.a.team !== team &&
        dist(a, p.end) < (p.type === "rocket" ? 65 : 104) &&
        p.life < 0.84,
    );
    const patient =
      a.role === "Medic" && a.aid <= this.time ? this.patient(a) : null;
    a.sheltered = false;
    a.kneel = false;
    if (danger) {
      const angle = Math.atan2(a.x - danger.end.x, a.y - danger.end.y);
      a.dive = 0.36;
      for (let offset of [0, 1.3, -1.3, 3.14]) {
        let p = pt(
          a.x + Math.sin(angle + offset) * 110,
          a.y + Math.cos(angle + offset) * 110,
        );
        if (inside(p) && !blocked(a, p)) {
          goal = p;
          break;
        }
      }
    } else if (this.flags[team] === a) goal = base;
    else if (patient && (!order || dist(patient, a) < 65)) {
      goal = patient;
      this.aid(a, patient);
    } else if (order) {
      goal = this.slot(a);
      if (dist(a, goal) < 22) {
        goal = a;
        a.kneel = true;
      }
    } else if (this.mode === 1 && a.id % 6 < 4)
      goal = this.flags[1 - team] || this.flags[team] || enemy;
    else if (this.mode === 3 && !team && a.id % 3 !== 1 && this.tank.hp > 0)
      goal = this.tank;
    else if ((a.hp < 46 || a.reload > 0) && t) {
      let n = nodes
        .filter((n) => dist(a, n) < 190 && !this.visible(n, t))
        .sort((b, c) => dist(a, b) - dist(a, c))[0];
      if (n) goal = n;
    } else if (t && dist(a, t) < range * 0.79) {
      if (
        (a.role === "Scout" || a.role === "Engineer") &&
        dist(a, t) > 115 &&
        !this.cover(t, a)
      ) {
        const sign =
          (a.role === "Scout" ? 1 : -1) * (this.bases[team].x > 500 ? 1 : -1);
        goal = pt((t.x + a.x) / 2, clamp(t.y + sign * 139, 0, 611));
      } else {
        goal = a;
        a.kneel = true;
        a.sheltered = this.cover(t, a);
        if (!a.sheltered && a.hp < 85 && dist(a, t) > 115) {
          let best = 96;
          for (const n of nodes) {
            const d = dist(a, n);
            if (
              d < best &&
              this.cover(t, n) &&
              this.visible(n, t) &&
              !blocked(a, n)
            ) {
              goal = n;
              best = d;
              a.kneel = false;
            }
          }
        }
      }
    } else if (!t && this.time < 6) goal = pt(560, 45 + (a.id % 6) * 110);
    if (
      a.dive <= 0 &&
      t &&
      a.gren <= 0 &&
      this.nextGrenade[team] < this.time &&
      dist(a, t) < 305 &&
      dist(a, t) > 70
    ) {
      this.launch(a, t);
      this.nextGrenade[team] = this.time + 0.75;
    }
    if (t && this.charge[team] >= 5 && (team || this.player < 0))
      this.strike(a, t);
    if (
      !danger &&
      !order &&
      !patient &&
      !a.reload &&
      !a.throw &&
      a.dive <= 0 &&
      this.flags[team] !== a &&
      (a.nextPeek || 0) <= this.time
    ) {
      const foe = t || goal;
      if (foe?.hp > 0 && foe.team !== team && dist(a, foe) < range * 0.88) {
        const p = peekPlan(a, foe);
        if (p?.edge) {
          a.peek = { ...p, bot: true, foe, until: this.time + 0.66 };
          a.way = pt(a.x, a.y);
          a.think = 0.2;
          return;
        }
      }
    }
    a.way = nav(a, pt(goal.x, goal.y));
    a.think = (team ? [0.32, 0.18, 0.1][this.diff] : 0.18) + this.rand() * 0.14;
  }
  tick(dt, input = {}) {
    if (this.winner >= 0) return;
    this.time += dt;
    if (
      this.order &&
      (this.order.until <= this.time || this.order.target?.hp <= 0)
    )
      this.order = null;
    for (let team = 0; team < 2; team++)
      if (
        this.support[team] > this.time &&
        this.supportTime[team] <= this.time
      ) {
        this.supportTime[team] = this.time + 1.85;
        let owner = this.units.find(
            (u) => u.team === team && !u.tank && u.hp > 0,
          ),
          enemy = this.units.find((u) => u.team !== team && u.hp > 0);
        if (owner && enemy) this.launch(owner, enemy, "air", 0, "Gunship");
      }
    for (let p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0)
        this.blast(
          {
            ...p.end,
            flight: { start: p.start, total: p.total, type: p.type },
          },
          p.type === "rocket" ? 81 : 116,
          p.type === "rocket" ? 113 : 156,
          p.a,
          p.cause,
        );
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
    let first = Math.floor(this.rand() * this.units.length);
    for (let i = 0; i < this.units.length; i++) {
      let a =
        this.units[(i + first + (this.priority ? 6 : 0)) % this.units.length];
      if (a.hp <= 0) {
        a.dead -= dt;
        if (a.dead <= 0 && !a.tank && !(this.mode === 2 && a.team))
          this.spawn(a);
        continue;
      }
      a.cd -= dt;
      if (a.tank) {
        let b = this.units
          .slice(0, 6)
          .filter((n) => n.hp > 0)
          .sort((j, k) => dist(a, j) - dist(a, k))[0];
        a.y =
          351 + Math.sin(this.time * (a.hp < a.max * 0.5 ? 1.12 : 0.7)) * 61;
        if (b) {
          a.angle = Math.atan2(b.x - a.x, b.y - a.y);
          if (a.cd <= 0) {
            this.launch(a, b, "rocket");
            a.cd = a.hp < a.max * 0.5 ? 1.63 : 2.2;
            this.emit("shot", a);
          }
        }
        continue;
      }
      for (let k of [
        "evade",
        "evadeCD",
        "inv",
        "gren",
        "dive",
        "throw",
        "hurt",
        "think",
        "flash",
      ])
        a[k] = Math.max(0, (a[k] || 0) - dt);
      if (a.reload > 0) {
        a.reload = Math.max(0, a.reload - dt);
        if (a.reload <= 0) a.ammo = guns[a.gun][3];
      }
      if (a.id === this.player) {
        if (
          a.role === "Medic" &&
          a.aid <= this.time &&
          (a.aidCheck || 0) <= this.time
        ) {
          a.aidCheck = this.time + 0.25;
          this.aid(a, this.patient(a));
        }
        const x = input.dx || 0,
          y = input.dy || 0,
          len = Math.hypot(x, y);
        a.ads = !!input.ads;
        a.sprint =
          !!input.sprint &&
          len > 0.1 &&
          !input.crouch &&
          !a.ads &&
          !input.fire &&
          !input.tapShot &&
          a.reload <= 0;
        if (input.evade && a.evadeCD <= 0 && a.throw <= 0) {
          a.action = input.evade;
          a.leapYaw = input.leapYaw ?? a.angle;
          a.evade = a.duration =
            a.action === "leap" ? 0.58 : a.action === "roll" ? 0.56 : 0.47;
          a.evadeCD = 1.65;
          a.ex = len > 0.1 ? x / len : Math.sin(a.angle);
          a.ey = len > 0.1 ? y / len : Math.cos(a.angle);
        }
        if (a.evade > 0) {
          resetPeek(a);
          a.angle = a.action === "leap" ? a.leapYaw : Math.atan2(a.ex, a.ey);
          a.sprint = false;
          a.kneel = a.action !== "leap";
          this.move(a, a.ex, a.ey, dt, 130 + (112 * a.evade) / a.duration);
          continue;
        }
        a.action = null;
        this.move(
          a,
          x,
          y,
          dt,
          input.crouch ? 63 : a.ads ? 79 : a.sprint ? 184 : 0,
        );
        if (input.reload && !a.reload && a.ammo < guns[a.gun][3]) {
          a.reload = guns[a.gun][5];
          this.emit("reload", a);
        }
        let b = input.aim;
        if (input.auto)
          b =
            this.units
              .concat(this.barrels)
              .filter(
                (n) =>
                  n.team !== 0 &&
                  n.hp > 0 &&
                  this.canShoot(a, n) &&
                  dist(a, n) <= reach(a.gun),
              )
              .sort(
                (j, k) =>
                  dist(a, j) +
                  (j.barrel ? 250 : 0) -
                  dist(a, k) -
                  (k.barrel ? 250 : 0),
              )[0] || b;
        if (len > 0.05 || !b || a.peek?.bot) {
          resetPeek(a);
        }
        if (!a.run && b) {
          if (!a.peek || (dist(a, a.peek.origin) < 0.01 && !a.queuedShot)) {
            const next = peekPlan(a, b);
            // Preserve a usable corner when sight zoom changes the free-aim ray.
            if (
              !next ||
              next.edge ||
              !a.peek?.edge ||
              a.peek.kind === "UP" ||
              a.peek.wall !== next.wall
            )
              a.peek = next;
          }
        }
        a.sheltered = false;
        a.kneel = !!input.crouch;
        if (a.peek) {
          if (input.tapShot && !a.reload && a.peek.edge) a.queuedShot = true;
          takeCover(
            a,
            b,
            input.fire || input.ads || input.tapShot || a.queuedShot,
            dt,
          );
        } else a.coverState = "";
        const shootNow =
          (!a.peek || a.peeking) &&
          (input.fire || input.tapShot || a.queuedShot);
        if (shootNow || a.reload) a.queuedShot = false;
        if (b) {
          a.angle = Math.atan2(b.x - a.x, b.y - a.y);
          if (shootNow) this.shoot(a, b, true);
          if (input.grenade && a.gren <= 0)
            this.launch(a, lerp(a, b, Math.min(1, 340 / (dist(a, b) || 1))));
          if (input.strike) this.strike(a, b);
        }
      } else {
        a.sprint = a.ads = false;
        a.evade = 0;
        a.action = null;
        if (a.peek && !a.peek.bot) resetPeek(a);
        if (a.peek?.bot) {
          const p = a.peek;
          const danger = this.projectiles.some(
            (q) => q.a.team !== a.team && dist(a, q.end) < 110 && q.life < 0.84,
          );
          if (danger || (this.order && !a.team)) {
            resetPeek(a);
            a.think = 0;
          } else {
            const expose = p.foe.hp > 0 && this.time < p.until;
            takeCover(a, p.foe, expose, dt);
            if (a.peeking && this.canShoot(a, p.foe))
              this.shoot(a, p.foe, false);
            if (!expose && dist(a, p.origin) < 0.01) {
              resetPeek(a);
              a.think = 0;
              a.nextPeek = this.time + 0.55;
            }
            continue;
          }
        }
        if (a.think <= 0) this.think(a);
        let p = a.way || a,
          dx = p.x - a.x,
          dy = p.y - a.y;
        for (let b of this.units)
          if (b !== a && b.hp > 0 && dist(a, b) < 26) {
            dx += (a.x - b.x) * 0.65;
            dy += (a.y - b.y) * 0.65;
          }
        if (Math.hypot(dx, dy) > 5) {
          this.move(a, dx, dy, dt);
          a.angle = Math.atan2(dx, dy);
        } else a.run = false;
        if (
          a.target?.hp > 0 &&
          dist(a, a.target) < guns[a.gun][4] &&
          this.canShoot(a, a.target)
        ) {
          a.angle = Math.atan2(a.target.x - a.x, a.target.y - a.y);
          this.shoot(a, a.target, false);
        }
      }
      if (this.mode === 1) {
        let t = a.team;
        if (!this.flags[t] && dist(a, this.goals[1 - t]) < 39) {
          this.flags[t] = a;
          a.inv = this.bases[t].x > 500 ? 2.52 : 0.83;
          this.emit("taken", a);
        }
        if (this.flags[t] === a && dist(a, this.goals[t]) < 39) {
          this.score[t]++;
          this.flags[t] = null;
          this.emit("flag", a);
        }
      }
    }
    if (this.mode === 2 && this.kills[1] >= 16) this.winner = 1;
    if (this.mode === 2 && this.units.slice(6).every((a) => a.hp <= 0)) {
      if (this.wave >= 3) this.winner = 0;
      else {
        this.wave++;
        for (let a of this.units.slice(6)) this.spawn(a);
        this.emit("wave", this.wave);
      }
    }
    if (this.mode < 2) {
      let [x, y] = this.score;
      if (
        (Math.max(x, y) >= (this.mode ? 2 : 15) || this.time >= 75) &&
        x !== y
      )
        this.winner = +(y > x);
      if (this.time >= 75 && x === y && this.kills[0] !== this.kills[1])
        this.winner = +(this.kills[1] > this.kills[0]);
      if (this.time >= 90 && this.winner < 0)
        this.winner = +(
          this.units.reduce(
            (v, a) => v + (a.team ? -1 : 1) * Math.max(0, a.hp),
            0,
          ) < 0
        );
    } else if (this.time >= 75 && this.winner < 0) this.winner = 1;
  }
}

export function cameraRoom(a, b, h, end) {
  let k = 1;
  for (let o of walls) {
    let t = hit(a, b, o, 9);
    if (t <= 1 && Math.min(h + (end - h) * t, end) < o.h + 6)
      k = Math.min(k, Math.max(0.08, t - 0.035));
  }
  return k;
}
export function inView(eye, target) {
  const a = pt(eye.x, eye.z);
  // A tall obstacle can block the shoulder camera independently of the muzzle.
  return !walls.some((o) => o.h > 50 && hit(a, target, o) <= 1);
}
