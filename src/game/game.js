import { custom } from "./layout.mjs";
import { recorder } from "./replay.js";
import { relative, spatial, makeStep } from "../render/spatial.mjs";
import { soldierShadows } from "../render/shadows.js";
import { mobileScale, frameStats } from "../render/adaptive.mjs";
import { displayControls } from "../ui/display.js";
import { briefing } from "../ui/orders.js";
import { aircraft } from "../render/support.js";
import { glass, alloy } from "../render/world.js";
import { createDamage } from "../render/damage.js";
import { sight, warning, optics } from "../render/optics.js";
import * as T from "three";
import {
  batch,
  r,
  c,
  s,
  light,
  props,
  mob,
  V,
  round,
  group,
  add,
  shadow,
  mat,
} from "../render/world.js";
import { soldiers } from "../render/soldier.js";
import {
  inView,
  cameraRoom,
  Round,
  guns,
  reach,
  modes,
  pt,
  clamp,
  dist,
  floor,
} from "./sim.mjs";
import sounds from "../../assets/audio.json";
const $ = (id) => document.getElementById(id),
  text = (id, x) => {
    if ($(id).textContent !== String(x)) $(id).textContent = x;
  };
let model,
  actors = [],
  state = "home",
  mode = 0,
  level = 1,
  weapon = 0,
  skin = 0,
  match,
  wins = [0, 0],
  number = 0,
  clock = 0,
  phase = 0,
  quality = mob ? 1 : 2,
  roundKills = 0,
  total = 0,
  toastEnd = 0,
  shake = 0,
  acc = 0,
  keys = {},
  input = {},
  pointer,
  slow = 0,
  frames = 0,
  elapsed = 0,
  muted = false,
  playerId = 0,
  startSide = 0,
  save = { best: [0, 0, 0, 0], wins: 0 };
try {
  Object.assign(save, JSON.parse(localStorage.atlas3 || "{}"));
} catch {}
const ctx = $("hud").getContext("2d"),
  canvas = r.domElement;
document.body.classList.toggle("touch", mob);
let ac,
  buf = [],
  music = new Audio(sounds[6]),
  bus;
music.volume = 0.39;
music.loop = true;
music.setAttribute("playsinline", "");
function unlock() {
  if (muted) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {}
  if (!ac) {
    ac = new AudioContext();
    buf[12] = makeStep(ac);
    bus = ac.createDynamicsCompressor();
    Object.assign(bus.threshold, { value: -13 });
    bus.knee.value = 9;
    bus.ratio.value = 5;
    bus.attack.value = 0.003;
    bus.release.value = 0.18;
    master = ac.createGain();
    master.gain.value = 0.85;
    bus.connect(master);
    master.connect(ac.destination);
    sounds.forEach((u, i) => {
      if (i != 6)
        ac.decodeAudioData(
          Uint8Array.from(atob(u.split(",")[1]), (x) => x.charCodeAt(0)).buffer,
        ).then((b) => (buf[i] = b));
    });
  }
  ac.resume();
  if (state !== "home") music.play().catch(() => {});
}
let voices = 0,
  lastBlast = -1,
  master;
function sound(i, v = 1, pitch = 1, p = null) {
  if (!ac || muted || !buf[i]) return;
  const boom = i === 5 || i === 9,
    local = !p || p === me();
  if ((!local && !boom && voices >= (mob ? 12 : 20)) || voices >= 30) return;
  const d = local ? 0 : dist(p, me()),
    k = clamp(d / 700, 0, 1);
  if (boom) {
    if (ac.currentTime - lastBlast < 0.055) v *= 0.38;
    lastBlast = ac.currentTime;
  }
  let a = ac.createBufferSource(),
    g = ac.createGain();
  // Alternate timbre per shooter rather than stretching one sample every time.
  const alt = (i === 0 || i === 2) && p && (p.altShot = !p.altShot);
  const sample = alt ? (i === 0 ? 10 : 11) : i;
  g.gain.value = v * (boom ? 0.78 : local ? 0.94 : 0.61) * (i === 2 ? 0.69 : 1);
  a.buffer = buf[sample] || buf[i];
  a.playbackRate.value = pitch;
  a.connect(g);
  let tail = g;
  if (p && !local) {
    const obstruction = !match.visible(me(), p);
    g.gain.value *= obstruction ? 0.54 : 1;
    tail = spatial(
      ac,
      tail,
      relative(p, me(), shoulder ? yaw : Math.PI),
      obstruction,
      k,
      voices < 5 && d < 340,
    );
  }
  tail.connect(bus);
  voices++;
  a.onended = () => {
    voices--;
    a.disconnect();
    g.disconnect();
    tail.disconnect();
  };
  a.start(ac.currentTime + (local || boom ? 0 : Math.min(0.085, d * 0.00011)));
}
$("sound").onclick = () => {
  muted = !muted;
  text("sound", muted ? "Audio off" : "Audio on");
  if (master)
    master.gain.setTargetAtTime(muted ? 0 : 0.85, ac.currentTime, 0.012);
  if (muted) music.pause();
  else unlock();
};
const icons = [
  "M3 3l16 16m-3 1 4-4M21 3 5 19m-1-3 4 4M6 3H3v3M18 3h3v3",
  "M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 13l4-4 4 4",
  "M3 13h17l2 3-3 4H5l-3-4zM6 13l2-6h7l2 6M15 8l7-3M7 16h.1m5 0h.1m5 0h.1",
];
let brief = [
  "First to 15 kills or the lead at 75 seconds. Win two rounds.",
  "Bring two enemy flags home. A tied score goes to kills.",
  "Clear three waves in 75 seconds with fewer than 16 squad losses.",
  "Destroy the boss tank in 75 seconds. Its six escorts respawn.",
];
$("modes").innerHTML = modes
  .map(
    (m, i) =>
      '<button><svg viewBox="0 0 24 24"><path d="' +
      icons[i] +
      '"/></svg>' +
      m +
      "</button>",
  )
  .join("");
$("gun").innerHTML = guns.map((g) => "<option>" + g[0] + "</option>").join("");
$("gun").onchange = () => (weapon = $("gun").selectedIndex);
$("skin").onchange = () => (skin = $("skin").selectedIndex);
function menu() {
  for (let id of ["levels", "modes"])
    Array.from($(id).children).forEach((b, i) => {
      b.classList.toggle("active", i === (id === "levels" ? level : mode));
      b.onclick = () => {
        if (id === "levels") level = i;
        else mode = i;
        menu();
      };
    });
  $("skin").innerHTML = ["Pacific blue", "Jade", "Violet", "Frost"]
    .map(
      (x, i) =>
        "<option " +
        (save.wins < [0, 1, 3, 5][i] ? "disabled" : "") +
        ">" +
        x +
        (save.wins < [0, 1, 3, 5][i] ? " · " + [0, 1, 3, 5][i] + "W" : "") +
        "</option>",
    )
    .join("");
  $("skin").selectedIndex = skin;
  text("brief", brief[mode]);
  text("best", "Best " + save.best[mode] + " K · " + save.wins + " W");
}
menu();
function dialog(title, body, buttons, tag = "Last Atlas") {
  $("overlay").hidden = false;
  $("card").innerHTML =
    '<div class="eyebrow">' +
    tag +
    "</div><h2>" +
    title +
    "</h2>" +
    body +
    '<div class="cluster">' +
    buttons
      .map(
        ([name], i) =>
          '<button class="' + (i ? "" : "primary") + '">' + name + "</button>",
      )
      .join("") +
    "</div>";
  Array.from($("card").querySelectorAll("button")).forEach(
    (b, i) =>
      (b.onclick = () => {
        $("overlay").hidden = true;
        buttons[i][1]();
      }),
  );
}
const touchPrefs = { upper: false, speed: 100 };
function applyTouch(upper, speed) {
  touchPrefs.upper = upper === true;
  touchPrefs.speed = [50, 75, 100, 125, 150, 200].includes(speed) ? speed : 100;
  document.body.classList.toggle("extraFire", mob && touchPrefs.upper);
}
try {
  const saved = JSON.parse(localStorage.atlasTouch || "{}");
  applyTouch(saved.upper, saved.speed);
} catch {}
function customize(back) {
  function commit(upper, speed) {
    applyTouch(upper, speed);
    try {
      localStorage.atlasTouch = JSON.stringify(touchPrefs);
    } catch {}
    back();
  }
  dialog(
    "Customize",
    `
  <label class="customRow">Upper-right Fire button<input id="upperFire" type="checkbox"></label>
  <label class="customRow">Swipe sensitivity<select id="swipeSpeed">
   ${[50, 75, 100, 125, 150, 200].map((n) => `<option value="${n}">${n}%</option>`).join("")}
  </select></label>`,
    [
      [
        "Save",
        () => commit($("upperFire").checked, Number($("swipeSpeed").value)),
      ],
      ["Reset", () => commit(false, 100)],
      ["Cancel", back],
    ],
    "Touch controls",
  );
  $("upperFire").checked = touchPrefs.upper;
  $("swipeSpeed").value = String(touchPrefs.speed);
}
function help(back) {
  dialog(
    "Field manual",
    "<p><b>Desktop</b> &nbsp; T opens squad orders. V switches views. Move the mouse to aim. Click once for one shot or hold for repeated fire. Hold Shift for sights. B swaps shoulders. Hold X to sprint. C crouches or slides during a sprint. E rolls and Z slides. Esc releases. WASD moves. Arrow keys and Space also aim and fire. Right click sends your squad. Use G for grenades, F for an airstrike, Q for weapons, R to reload and 1–6 to switch. Esc pauses.</p><p><b>Touch</b> &nbsp; Tap Squad to pause, choose a formation and mark a target. Swipe the open area on the right to aim without shooting. Tap or hold Fire at the bottom right. Drag on Fire to aim while shooting. Pause and choose Customize to enable upper-right Fire or change swipe sensitivity. Push the stick fully to sprint. Tap Crouch during a sprint to slide or tap Roll to evade. Strafe left in third person and tap Leap (E on desktop) for a side jump. Aim toggles sights. Side swaps shoulders. Tap the view button to switch. Tap the desk to rally. Tap your weapon to cycle or a soldier number to take control.</p><p>Unit 6 heals or revives nearby allies. Unit 5 deals extra tank damage. Cyan rings in Squad show planned positions. A three-kill streak calls recon and six calls a gunship. Five squad kills charge a strike. Fire at red drums to start a chain reaction. Shots and blasts break pencils, notes and erasers. Marks last until the next round. Center your sight on a helmet for double damage. Shots stop at solid cover. Crouch to lower your profile. Red arcs point toward incoming damage. Stop facing cover to crouch. Aim or fire to peek, then release to return. Move closer to a corner if blocked. Headphones help locate footsteps. Tap Skip or press Space during a kill cam.</p><p>Best of three. Switch sides each round. Ties use kills, then sudden death for up to 15s and remaining HP. Uniforms unlock at 1, 3 and 5 match wins.</p>",
    [["Got it", back], ...(mob ? [["Customize", () => customize(back)]] : [])],
  );
}
$("help").onclick = () => help(() => {});
let colors = [0x4ce0ff, 0xff5c35],
  battle = new T.Group();
s.add(battle);
battle.visible = false;
let tank = group(battle, 0, 0, 0),
  turret = group(tank, 0, 0, 23);
round(tank, 66, 22, 86, 6, 0x5e5a42, 0, 0, 16);
for (let i of [-1, 1]) {
  round(tank, 15, 20, 91, 7, 0x212425, 31 * i, 0, 11);
  for (let j = -3; j <= 3; j++)
    round(tank, 16, 21, 4, 1, 0x343739, i * 31, j * 12, 11);
  round(turret, 4, 12, 31, 2, 0xc33920, 22 * i, 0, 9);
}
round(turret, 44, 20, 47, 5, 0x535342, 0, 0, 10);
round(turret, 8, 8, 69, 3, 0x262924, 0, 41, 12);
round(turret, 12, 12, 16, 2, 0x4c4c3c, 0, 70, 12);
let drums = Array.from({ length: 6 }, () => {
  let o = group(battle, 0, 0, 0);
  shadow(o, 28, 28, 14, 4, 0.58);
  add(new T.CylinderGeometry(3, 3, 1.8, 12), 0x48363a, [6, 4, 36.4], o);
  add(new T.CylinderGeometry(1.8, 1.8, 2, 12), 0x111524, [6, 4, 36.55], o);
  add(new T.CylinderGeometry(14, 14, 36, 18), 0xc92014, [0, 0, 18], o);
  for (let h of [1, 11, 26, 35])
    add(new T.CylinderGeometry(14.6, 14.6, 2, 18), 0x352b26, [0, 0, h], o);
  add(new T.CylinderGeometry(14.2, 14.2, 6, 18), 0xff9c28, [0, 0, 19], o);
  return o;
});
let flags = colors.map((col) => {
  let o = group(battle, 0, 0, 0);
  round(o, 2, 68, 2, 1, 0xdad8cf, 0, 0, 34);
  round(o, 33, 20, 2, 1, col, 16, 0, 56);
  return o;
});
for (let o of [...drums, tank, turret, ...flags]) batch(o);
let sun = new T.PointLight(0xffad43, 0, 335);
s.add(sun);
let rim = new T.DirectionalLight(0xffdaa2, 2.2);
rim.position.set(1, 1, 1);
s.add(rim);
let fx = [],
  scorches = [];
let sphere = new T.IcosahedronGeometry(1, 1),
  cube = new T.BoxGeometry(1, 1, 1),
  ring = new T.RingGeometry(0.92, 1, 40);
function cloudMap(fiery) {
  let can = document.createElement("canvas");
  can.width = can.height = 128;
  let cx = can.getContext("2d"),
    img = cx.createImageData(128, 128);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      let x = i / 64 - 1,
        y = j / 64 - 1,
        r = Math.hypot(x, y),
        n = 0;
      for (let k = 1; k < 32; k *= 2)
        n +=
          (Math.sin(x * 7 * k + Math.cos(y * 7 * k)) *
            Math.cos(y * 9 * k + x * 5 * k)) /
          Math.pow(k, 0.62);
      let p = clamp(1 - r + 0.17 * n, 0, 1),
        v = Math.floor(80 + 165 * p);
      img.data.set(
        fiery
          ? [
              255,
              Math.floor(46 + 209 * p),
              Math.floor(155 * p * p),
              Math.floor(250 * Math.min(1, p * 2)),
            ]
          : [
              v * 0.54,
              v * 0.5,
              v * 0.46,
              Math.floor(207 * Math.min(1, p * 1.45)),
            ],
        4 * (j * 128 + i),
      );
    }
  cx.putImageData(img, 0, 0);
  let map = new T.CanvasTexture(can);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
let flame = cloudMap(true),
  smog = cloudMap(false);

const pool = new Map();
function recycle(o) {
  s.remove(o);
  o.userData.cache.push(o);
}
function particle(
  p,
  h,
  g,
  color,
  life,
  size,
  growth,
  vx,
  vy,
  vz,
  gravity = 0,
  flat = false,
  opacity = 1,
) {
  if (fx.length > (mob ? (quality ? 92 : 55) : 230)) return;
  const hot = color !== 0x383335,
    key = g === sphere ? (hot ? flame : smog) : g;
  if (!pool.has(key)) pool.set(key, []);
  const cache = pool.get(key);
  let o = cache.pop();
  if (!o) {
    o =
      g === sphere
        ? new T.Sprite(
            new T.SpriteMaterial({
              map: key,
              depthWrite: false,
              blending: hot ? T.AdditiveBlending : T.NormalBlending,
            }),
          )
        : new T.Mesh(
            g,
            new T.MeshBasicMaterial({
              transparent: true,
              depthWrite: false,
              side: g === cube ? T.FrontSide : T.DoubleSide,
              forceSinglePass: true,
            }),
          );
    o.userData.cache = cache;
  }
  o.rotation.set(0, 0, 0);
  o.scale.setScalar(1);
  o.material.opacity = opacity;
  o.userData.flake = false;
  if (g === sphere) {
    o.material.rotation = Math.random() * 6;
    size *= 2.45;
    growth *= 2.45;
  } else o.material.color.set(color);
  o.position.set(p.x, h, p.y);
  if (flat) o.rotation.x = -Math.PI / 2;
  s.add(o);
  fx.push({
    o,
    life,
    max: life,
    size,
    growth,
    vx,
    vy,
    vz,
    gravity,
    flat,
    opacity,
  });
  return o;
}
function clearFX() {
  for (let { o } of fx) {
    recycle(o);
  }
  fx = [];
  sun.intensity = 0;
  shake = 0;
}
function effects(dt) {
  sun.intensity *= Math.exp(-dt * (sun.intensity <= 3000 ? 34 : 10));
  shake *= Math.exp(-dt * 8);
  for (let i = fx.length - 1; i >= 0; i--) {
    let f = fx[i],
      o = f.o;
    f.life -= dt;
    if (f.life <= 0) {
      recycle(o);
      fx.splice(i, 1);
      continue;
    }
    let k = 1 - f.life / f.max;
    if (f.size === -1) {
      o.material.opacity = 1 - k;
      continue;
    }
    o.scale.setScalar(f.size + f.growth * k);
    o.position.x += f.vx * dt;
    o.position.y += f.vy * dt;
    o.position.z += f.vz * dt;
    f.vy -= dt * f.gravity;
    o.material.opacity = f.opacity * (1 - k * k);
    if (o.isSprite) o.material.rotation += dt * 0.8;
    else if (!f.flat) {
      o.rotation.x += dt * 7;
      if (o.userData.flake) {
        o.scale.x *= 4;
        o.scale.z *= 0.1;
      }
      if (o.material.color.r > 0.8) o.scale.y *= 3;
    }
  }
}
function toast(x) {
  text("toast", x);
  toastEnd = clock + 1.6;
}
let feedback = "",
  feedbackUntil = 0,
  feedbackColor;
function report(message, color) {
  feedback = message;
  feedbackUntil = clock + 0.65;
  feedbackColor = color;
}
// Damage confirmations use a separate short envelope so bursts stay legible.
let impact = null,
  lastTick = -1,
  hitBuffer;
function confirmHit(enemy, head, covered, loss) {
  const kill = enemy.hp <= 0;
  const total =
    impact?.time === clock && impact.enemy === enemy
      ? impact.loss + loss
      : loss;
  impact = { time: clock, enemy, loss: total, kill, head, covered };
  report(
    kill
      ? "ELIMINATED"
      : (covered ? "COVER  ·  " : head ? "HEAD  ·  " : "") +
          Math.ceil(enemy.hp) +
          " HP",
    kill ? red : gold,
  );
  if (
    !ac ||
    muted ||
    ac.state !== "running" ||
    (ac.currentTime - lastTick < 0.052 && !kill)
  )
    return;
  lastTick = ac.currentTime;
  if (!hitBuffer) {
    hitBuffer = ac.createBuffer(
      1,
      Math.ceil(ac.sampleRate * 0.116),
      ac.sampleRate,
    );
    const data = hitBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ac.sampleRate;
      data[i] =
        Math.min(1, 1100 * t) *
        ((Math.random() - 0.5) * Math.exp(-105 * t) +
          (0.56 * Math.sin(9250 * t) + 0.29 * Math.sin(14610 * t)) *
            Math.exp(-48 * t));
    }
  }
  const src = ac.createBufferSource(),
    gain = ac.createGain();
  src.buffer = hitBuffer;
  src.playbackRate.value = kill ? 0.7 : head ? 1.3 : 1;
  gain.gain.value = kill ? 0.34 : 0.23;
  src.connect(gain);
  gain.connect(bus);
  src.start(lastTick + 0.036);
}
function impactHUD() {
  if (!impact) return;
  const { time, enemy, loss, kill, head, covered } = impact,
    age = clock - time;
  if (age > 0.42) return;
  const v = visual(enemy),
    q = project(v.x, v.y, chestHeight(enemy));
  if (q.x < 0 || q.y < 0 || q.x > innerWidth || q.y > innerHeight) return;
  const color = kill ? "#ff6846" : head ? "#ffcf50" : "#fff";
  ctx.save();
  if (age < 0.195) {
    const pos = shoulder && focusAim ? center() : q;
    ctx.translate(pos.x, pos.y);
    ctx.globalAlpha = Math.min(1, (0.195 - age) * 14);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let j = 0; j < 4; j++) {
      const k = 5 + 6 * Math.exp(-age * 23),
        end = k + (kill ? 10 : 6);
      ctx.moveTo(k, k);
      ctx.lineTo(end, end);
      ctx.rotate(Math.PI / 2);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#110f15bd";
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.translate(-pos.x, -pos.y);
  }
  ctx.globalAlpha = Math.min(1, (0.42 - age) * 8);
  label(
    pt(q.x + 29, q.y - 14 - age * 43),
    "−" + Math.round(loss),
    color,
    kill ? 18 : 15,
  );
  ctx.restore();
}
// Two decaying impulses give each weapon a quick rise and slower settling.
let kick = 0,
  sideKick = 0,
  sideReturn = 0,
  quick = 0,
  settle = 14,
  burst = 0,
  previousShot = -1;
function resetKick() {
  kick = quick = sideKick = sideReturn = recoil = burst = 0;
  previousShot = -1;
}
function impulse(p) {
  const gun = p.gun;
  burst = clock - previousShot < 0.28 ? Math.min(6, burst + 1) : 0;
  previousShot = clock;
  settle = [15, 9, 13, 8, 10][gun];
  const force =
    [0.031, 0.079, 0.021, 0.094, 0.067][gun] *
    (focusAim ? (gun === 3 ? 0.28 : 0.62) : 1) *
    (p.kneel ? 0.7 : 1) *
    (1 + burst * 0.055);
  kick = Math.min(0.142, kick + force);
  quick += force * 0.82;
  const side = force * (0.06 + 0.14 * Math.sin(2.5 * burst + 1.4));
  sideKick += side;
  sideReturn += side;
  recoil = Math.max(0, kick - quick);
}
let recapUntil = 0;
function incoming(b) {
  const hit = b.lastHit;
  if (!hit) return;
  sourceAngle = hit.angle;
  warningLife = 0.85;
  const angle = shoulder ? yaw - sourceAngle : Math.PI - sourceAngle;
  const direction = [
    "front",
    "front right",
    "right",
    "back right",
    "behind",
    "back left",
    "left",
    "front left",
  ][(Math.round((angle * 4) / Math.PI) + 8) % 8];
  const from = hit.blast ? "" : " · " + direction;
  const detail = hit.cause + from + " · −" + hit.loss + " HP";
  if (b.hp > 0) {
    if (clock >= recapUntil) toast(detail);
    return;
  }
  recapUntil = clock + 3;
  const card = $("deathCard");
  card.hidden = false;
  card.firstElementChild.textContent = "Unit " + (b.id + 1) + " down";
  const total = b.recent.reduce((n, h) => n + h.loss, 0);
  card.querySelector("span").textContent = "Final hit · " + detail;
  card.lastElementChild.textContent =
    b.recent.length > 1
      ? b.recent.length + " hits in last 5s · " + total + " damage"
      : "";
}
function event(type, p, b, covered, loss) {
  if (type === "notice" && impact?.time !== clock) report(b, white);
  if (type === "hit") confirmHit(p, b, covered, loss);
  if (type === "revive" && !p.team) toast("Medic revived Unit " + (p.id + 1));
  if (type === "scan" && !p.team) toast("Recon drone  /  9s");
  if (type === "support")
    toast((p.team ? "Enemy" : "Allied") + " gunship inbound");

  let h = floor(p) + 22,
    v = p.id === match.player ? 1 : clamp(1 - dist(p, me()) / 570, 0.08, 0.6);
  if (type === "shot") {
    if (p === me()) {
      impulse(p);
      shake = shoulder ? 0.32 : 1.4;
    }
    if (!p.tank && (p === me() || (quality && dist(p, me()) < 280))) {
      const f = Math.sin(p.angle),
        g = Math.cos(p.angle),
        y = floor(p) + (p.kneel ? 28 : 37);
      if (p === me() && sun.intensity < 1800) {
        sun.position.set(p.x + f * 28 - g * 3, y, p.y + g * 28 + f * 3);
        sun.intensity = p.gun === 1 ? 3000 : 1750;
      }
      particle(
        pt(p.x + f * 27 - g * 3, p.y + g * 27 + f * 3),
        y,
        sphere,
        0xffcf67,
        0.073,
        p.gun === 1 ? 10 : 6,
        4,
        f * 44,
        2,
        g * 44,
      );
      if (p.gun !== 4 && (p === me() || !mob))
        particle(
          pt(p.x + f * 10 - g * 6, p.y + g * 10 + f * 6),
          y,
          cube,
          0xffc35b,
          0.55,
          1.15,
          0,
          -g * 52,
          38,
          f * 52,
          310,
        );
    }
    sound(p.tank ? 4 : p.gun, v, 0.965 + Math.random() * 0.07, p);
  }
  if (type === "throw") sound(7, v, 1, p);
  if (type === "reload") sound(8, v, 1, p);
  if (type === "line") {
    let start = new V(
        p.x + Math.sin(p.angle) * 17,
        h + (p.kneel ? 4 : 14),
        p.y + Math.cos(p.angle) * 17,
      ),
      end = new V(b.x, b.height ?? floor(b) + 23, b.y),
      o = particle(p, h, cube, p.team ? 0xff9872 : 0xffec97, 0.085, -1);
    if (!b.body)
      damage.shot(
        start,
        end,
        p === me() && shoulder && b.free,
        p === me(),
        quality,
      );
    if (o) {
      o.position.lerpVectors(start, end, 0.5);
      o.scale.set(
        p === me() ? 1.38 : 0.64,
        p === me() ? 1.38 : 0.64,
        start.distanceTo(end),
      );
      o.lookAt(end);
    }
  }
  if (type === "blast") {
    damage.blast(p, b, quality);
    sound(
      p.barrel || p.tank || b >= 116 ? 9 : 5,
      Math.max(0.34, v),
      0.91 + Math.random() * 0.16,
      p,
    );
    sun.position.set(p.x, h + 32, p.y);
    sun.intensity = 75000;
    shake = 4;
    particle(p, h, sphere, 0xffe098, 0.23, 12, 44, 0, 50, 0);
    particle(p, floor(p) + 2, ring, 0xffd591, 0.39, 4, b, 0, 0, 0, 0, true);

    for (let j = 0; j < (mob ? (quality ? 17 : 9) : quality ? 29 : 13); j++) {
      let u = Math.random() * 6.283,
        l = Math.random(),
        smoke = j < 6,
        fire = j >= 6 && j < 12;
      particle(
        p,
        h,
        smoke || fire ? sphere : cube,
        smoke ? 0x383335 : fire ? 0xff6516 : j % 3 ? 0xffba31 : 0x272321,
        smoke ? 1.65 : fire ? 0.4 : 0.65,
        smoke ? 9 : fire ? 11 : 2,
        smoke ? 30 : fire ? 25 : 0,
        Math.cos(u) * l * (j < 12 ? 105 : 260),
        j < 12 ? 45 + l * 32 : l * 275,
        Math.sin(u) * l * (j < 12 ? 105 : 260),
        j < 12 ? 0 : 525,
        false,
        smoke ? 0.55 : 1,
      );
    }
  }
  if (type === "kill" && b.id === match.player) {
    roundKills++;
    toast("Elimination  +1");
  }
  if (type === "hit" && b) toast("Headshot  ·  2×");
  if (type === "incoming") incoming(b);
  if (type === "wave") toast("Wave " + p + " incoming");
  if (type === "strike") toast("Airstrike inbound");
  if (type === "taken")
    toast(p.team ? "Enemy has your flag" : "Flag taken · Return to blue");
  if (type === "flag") toast(p.team ? "Enemy scored" : "Flag secured");
}
let newDisk = new T.CircleGeometry(1, 32);
function me() {
  return match.units[match.player];
}
function switchTo(i) {
  if (match?.units[i]?.hp > 0) {
    match.player = i;
    duck = ads = false;
    warningLife = 0;
    resetKick();
    orient();
    input.auto = mob;
    toast("Unit " + (i + 1) + " · " + guns[me().gun][0]);
    toastEnd = clock + 0.75;
  }
}
for (let i = 0; i < 6; i++) {
  let b = document.createElement("button");
  b.innerHTML = i + 1 + "<i></i>";
  b.onclick = () => switchTo(i);
  $("team").append(b);
}
function cycle() {
  match.equip(me(), (me().gun + 1) % 5);
}
$("kit").onclick = cycle;
function controlsOff() {
  clearTriggers();
  impact = null;
  feedbackUntil = 0;
  ads = duck = false;
  resetKick();
  warningLife = 0;
  arm = side;
  cameraReach = 1;
  freeMouse();
  stickX = stickY = 0;
  look = null;
  mark = null;
  focusAim = false;
  keys = {};
  input = { auto: mob };
  $("joy").firstElementChild.style.transform = "";
  stick = null;
}
function home() {
  if (mob) r.shadowMap.needsUpdate = true;
  c.fov = 39;
  c.near = 12;
  c.updateProjectionMatrix();
  state = "home";
  controlsOff();
  clearFX();
  battle.visible = false;
  for (let m of actors) m.visible = false;
  music.pause();
  $("home").hidden = false;
  $("play").hidden = $("hud").hidden = true;
  document.body.classList.remove("live");
  menu();
}
const drawShadows = soldierShadows(s, light);
const stats = frameStats();
const graphics = mobileScale();
graphics.report = () =>
  stats.report()
    ? "<p>" +
      stats.report() +
      "<br>" +
      r.domElement.width +
      " × " +
      r.domElement.height +
      " · " +
      graphics.profile +
      "</p>"
    : "";
try {
  if (mob) graphics.select(localStorage.atlasGraphics);
} catch {}
graphics.choose = (name) => {
  graphics.select(name);
  stats.clear();
  try {
    localStorage.atlasGraphics = graphics.profile;
  } catch {}
  size();
};
const displayMenu = displayControls(dialog, graphics);
let leavePauseMenu;
function pause() {
  if (replay) finishReplay();
  if (state !== "play" && state !== "intro") return;
  let prev = state;
  state = "paused";
  music.pause();
  controlsOff();
  function show() {
    dialog(
      "Paused",
      graphics.report() || "<p>" + brief[mode] + "</p>",
      [
        [
          "Resume",
          () => {
            state = prev;
            resetFPS();
            unlock();
          },
        ],
        ["Display", () => displayMenu(show)],
        ...(mob ? [["Customize", () => customize(show)]] : []),
        ["Controls", () => help(show)],
        ["Exit", home],
      ],
      modes[mode],
    );
    const resume = $("card").querySelector("button");
    leavePauseMenu = () => {
      if (resume.isConnected) resume.click();
      else show();
    };
  }
  show();
}
$("pause").onclick = pause;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function start() {
  stats.clear();
  tape.reset();
  recapUntil = 0;
  $("deathCard").hidden = true;
  resetFPS();
  $("home").hidden = true;
  $("play").hidden = $("hud").hidden = false;
  document.body.classList.add("live");
  battle.visible = true;
  controlsOff();
  clearFX();
  damage.reset();
  match = new Round(
    mode,
    level,
    Math.floor(Math.random() * 1e8),
    (startSide + number) % 2,
    event,
  );
  match.player = 0;
  orient();
  me().gun = weapon;
  me().ammo = guns[weapon][3];
  me().gren = 0;
  drums.forEach((o, i) => {
    let p = match.barrels[i];
    o.position.set(p.x, floor(p), p.y);
  });
  number++;
  roundKills = 0;
  acc = 0;
  state = "intro";
  phase = 0;
  toast("Round " + number + "  /  " + modes[mode]);
  music.playbackRate = 1;
  unlock();
}
let historyRounds = [];
function begin() {
  historyRounds = [];
  number = 0;
  wins = [0, 0];
  total = 0;
  startSide = Math.random() < 0.5 ? 0 : 1;
  start();
}
$("start").onclick = begin;
function result() {
  state = "result";
  music.pause();
  let w = match.winner;
  wins[w]++;
  total += roundKills;
  let done = wins[w] === 2,
    unlocked = "";
  if (done) {
    if (!w) {
      save.wins++;
      unlocked = { 1: "Jade", 3: "Violet", 5: "Frost" }[save.wins] || "";
    }
    save.best[mode] = Math.max(save.best[mode], total);
    try {
      localStorage.atlas3 = JSON.stringify(save);
    } catch {}
  }
  historyRounds.push(w);
  const objective = ["Kills", "Flags", "Waves cleared", "Tank damage"][mode];
  const value =
    mode < 2
      ? match.score.join(" – ")
      : mode === 2
        ? (w ? match.wave - 1 : 3) + "/3"
        : Math.round(100 * (1 - Math.max(0, match.tank.hp) / match.tank.max)) +
          "%";
  const ribbons = historyRounds
    .map(
      (side, i) =>
        '<span style="color:var(--' +
        (side ? "red" : "ice") +
        ')">R' +
        (i + 1) +
        " " +
        (side ? "RED" : "BLUE") +
        "</span>",
    )
    .join("");
  const stat = (label, val) =>
    "<div><small>" + label + "</small><b>" + val + "</b></div>";
  const summary =
    '<div class="rounds">' +
    ribbons +
    "<strong>Rounds &nbsp; " +
    wins.join(" – ") +
    '</strong></div><div class="recap">' +
    stat(objective, value) +
    stat("Your kills", roundKills) +
    stat("Time", Math.ceil(match.time) + "s") +
    "</div>";
  const line = unlocked
    ? "Uniform unlocked · " + unlocked
    : "Your match kills &nbsp; " +
      total +
      " &nbsp; · &nbsp; " +
      (done
        ? "Best &nbsp; " + save.best[mode]
        : "First squad to two rounds wins");
  dialog(
    done ? (w ? "Match lost" : "Victory") : w ? "Round lost" : "Round won",
    summary + "<p>" + line + "</p>",
    [
      [done ? "Rematch" : "Next round", done ? begin : start],
      ["Menu", home],
    ],
    modes[mode] + " / Round " + number,
  );
}
let stick = null;
onkeydown = (e) => {
  if (replay) {
    if (!e.repeat && ["Escape", "Space", "Enter"].includes(e.code)) {
      e.preventDefault();
      finishReplay();
    }
    return;
  }
  if (state === "orders") {
    if (e.repeat) return;
    if (e.key === "Escape" || e.code === "KeyT") $("cancelOrder").click();
    else if (e.key === "Enter") {
      $("confirmOrder").click();
      e.preventDefault();
    }
    return;
  }
  if (e.code === "KeyT" && !e.repeat) {
    plan();
    return;
  }
  if (e.key === "Escape") {
    if (e.repeat) return;
    if (state !== "paused") pause();
    else leavePauseMenu();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyV" && (state === "play" || state === "intro")) {
    changeView();
    return;
  }
  if (state !== "play") return;
  keys[e.code] = true;
  if (e.code === "KeyB") swapSide();
  if (e.code === "KeyC") lower();
  if (e.code === "KeyE") input.evade = "roll";
  if (e.code === "KeyZ") input.evade = "slide";
  if (+e.key >= 1 && +e.key <= 6) switchTo(+e.key - 1);
  if (e.code === "Space") input.fire = true;
  if (e.code === "KeyQ") cycle();
  if (e.code === "KeyG") input.grenade = true;
  if (e.code === "KeyF") input.strike = true;
  if (e.code === "KeyR") input.reload = true;
};
onkeyup = (e) => {
  keys[e.code] = false;
  if (e.code === "Space") input.fire = false;
};
let ray = new T.Raycaster(),
  plane = new T.Plane(new V(0, 1, 0), 0);
function project(x, y, h = 0) {
  let v = new V(x, h, y).project(c);
  if (v.z > 1 || v.z < -1) return pt(-10000, -10000);
  return pt(((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2);
}
function point(p, h = 0) {
  ray.setFromCamera(
    { x: (p.x / innerWidth) * 2 - 1, y: 1 - (p.y / innerHeight) * 2 },
    c,
  );
  plane.constant = -h;
  let q = ray.ray.intersectPlane(plane, new V());
  return q ? pt(q.x, q.z) : pt(560, 305);
}
function rally(p) {
  let q = point(p);
  match.command("Hold", q);
  toast("Squad moving to hold");
}
function plan() {
  if (state !== "play") return;
  state = "orders";
  controlsOff();
  music.pause();
  briefing(match, (name) => {
    $("planner").hidden = true;
    state = "play";
    resetFPS();
    unlock();
    if (name)
      toast(
        name === "Auto"
          ? "Squad acting independently"
          : name + "  /  " + ["Wedge", "Line", "Split"][match.formation],
      );
  });
}
$("squad").onclick = plan;
let lowerBy = 0,
  side = 1,
  arm = 1,
  ads = false,
  duck = false,
  recoil = 0,
  warningLife = 0,
  sourceAngle = 0,
  headId = -1,
  cameraReach = 1;
function swapSide() {
  if (!shoulder) return;
  side = -side;
  text("swap", side > 0 ? "Side R" : "Side L");
}
function lower() {
  if (me().sprint && me().evadeCD <= 0) {
    input.evade = "slide";
    duck = false;
  } else duck = !duck;
}
// Secondary fingers need pointerdown. Mobile browsers may suppress click during a drag.
function actionButton(id, run) {
  const el = $(id);
  el.onpointerdown = (e) => {
    if (e.pointerType === "touch") {
      e.preventDefault();
      if (state === "play") run();
    }
  };
  el.onclick = (e) => {
    if ((e.detail === 0 || e.pointerType === "mouse") && state === "play")
      run();
  };
}
actionButton("swap", swapSide);
actionButton("low", lower);
actionButton("roll", () => (input.evade = "roll"));
actionButton("ads", () => (ads = !ads));
let shoulder = true,
  yaw = 0,
  pitch = 0.115,
  look = null,
  stickX = 0,
  stickY = 0,
  focusAim = false,
  mark = null,
  cameraSnap = true,
  lookAtTime = 0;
try {
  shoulder = localStorage.atlasView !== "top";
} catch {}
const center = () => pt(innerWidth / 2, innerHeight / 2);
function freeMouse() {
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}
// A distant, defocused apartment skyline beyond the edge of the desk.
function evening(time) {
  const bg = document.createElement("canvas");
  bg.width = 4096;
  bg.height = 1024;
  const q = bg.getContext("2d"),
    sky = q.createLinearGradient(0, 0, 0, 810);
  for (let [y, color] of time === 0
    ? [
        [0, "#478bcb"],
        [0.48, "#a9ddfa"],
        [0.7, "#ffefd4"],
        [1, "#a5c5dc"],
      ]
    : time === 2
      ? [
          [0, "#040817"],
          [0.35, "#111e49"],
          [0.58, "#515888"],
          [0.71, "#b87783"],
          [1, "#080c23"],
        ]
      : [
          [0, "#1a253a"],
          [0.35, "#ab7f85"],
          [0.56, "#fdb887"],
          [0.67, "#ffcc80"],
          [1, "#20222c"],
        ])
    sky.addColorStop(y, color);
  q.fillStyle = sky;
  q.fillRect(0, 0, 4096, 1024);
  let seed = 16,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (time === 2)
    for (let i = 0; i < 480; i++) {
      q.fillStyle = "rgba(200,230,255," + rand() + ")";
      q.fillRect(rand() * 4096, rand() * 392, 2, 2);
    }
  for (let cx of [1210, 3290]) {
    if (time !== 1) {
      let sy = time === 0 ? 300 : 345;
      const halo = q.createRadialGradient(cx, sy, 12, cx, sy, 150);
      halo.addColorStop(0, time === 0 ? "#fffcd7" : "#a8ccff99");
      halo.addColorStop(1, "#ecfaff00");
      q.fillStyle = halo;
      q.fillRect(cx - 150, sy - 150, 300, 300);
      q.fillStyle = "#eff8ff";
      q.beginPath();
      q.arc(cx, sy, time === 0 ? 23 : 16, 0, Math.PI * 2);
      q.fill();
      continue;
    }
    let g = q.createRadialGradient(cx, 397, 0, cx, 397, 310);
    g.addColorStop(0, "#fff7bd");
    g.addColorStop(0.14, "#ffcf79c0");
    g.addColorStop(1, "#fa843300");
    q.fillStyle = g;
    q.fillRect(cx - 320, 100, 640, 650);
    q.fillStyle = "#fff4d9";
    q.beginPath();
    q.arc(cx, 397, 21, 0, 2 * Math.PI);
    q.fill();
  }
  for (let layer = 0; layer < 3; layer++)
    for (let x = -10; x < 4096;) {
      let w = 24 + rand() * 77,
        h =
          461 +
          layer * 46 -
          rand() * 105 +
          (Math.abs(x + w / 2 - 1210) < 90 || Math.abs(x + w / 2 - 3290) < 90
            ? 78
            : 0);
      q.fillStyle = (
        time === 0
          ? ["#92b2c1", "#7699ae", "#476881"]
          : time === 2
            ? ["#27345e", "#182545", "#0b1027"]
            : ["#895960a4", "#493946bc", "#352b42"]
      )[layer];
      q.fillRect(x, h, w, 1024 - h);
      for (let i = x + 8; i < x + w - 5; i += 11)
        for (let y = h + 13; y < 660; y += 16)
          if (rand() < (time === 2 ? 0.41 : 0.22)) {
            q.fillStyle =
              time === 0
                ? "#cee3f288"
                : rand() < 0.76
                  ? "#ffd99dc4"
                  : "#fff2cd";
            q.fillRect(i, y, 4 + rand() * 3, 5);
          }
      x += w + rand() * 6;
    }
  for (let x = 0; x < 4096; x += 1024) {
    q.fillStyle = "#1b1922";
    q.fillRect(x, 0, 41, 1024);
    q.fillRect(x + 535, 0, 16, 1024);
    q.fillRect(x, 585, 1024, 36);
    q.fillStyle = "#080e18c4";
    q.fillRect(x, 620, 1024, 404);
  }
  let blur = document.createElement("canvas");
  blur.width = mob ? 2048 : 4096;
  blur.height = mob ? 512 : 1024;
  let b = blur.getContext("2d");
  b.filter = mob ? "none" : "blur(1px)";
  b.drawImage(bg, 0, 0, blur.width, blur.height);
  let map = new T.CanvasTexture(blur);
  map.colorSpace = T.SRGBColorSpace;
  let mesh = new T.Mesh(
    new T.CylinderGeometry(2700, 2700, 4238, 96, 1, true),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false }),
  );
  mesh.position.set(560, 0, 305);
  s.add(mesh);
  return mesh;
}
let skyline,
  time = 1;
const skyMap = { value: null },
  hemi = s.children.find((o) => o.isHemisphereLight);
// Reuse the panorama for the specular image instead of rendering the scene twice.
if (glass)
  glass.material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasSky = skyMap;
    shader.vertexShader =
      "varying vec3 vLook;varying vec3 vGlass;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n vLook=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;vGlass=mat3(modelMatrix)*normal;",
      );
    shader.fragmentShader =
      "uniform sampler2D atlasSky;varying vec3 vLook;varying vec3 vGlass;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `vec3 d=reflect(normalize(vLook),normalize(vGlass));
 vec2 uvSky=vec2(fract(.5+atan(d.x,d.z)/6.28318),clamp(.45+.5*d.y,.05,.96));
 vec3 bounce=texture2D(atlasSky,uvSky).rgb;
 float edge=pow(1.-abs(dot(normalize(vGlass),normalize(vLook))),3.);
 outgoingLight=outgoingLight*.12+bounce*(.29+.35*edge)+vec3(.006,.009,.017);
 #include <opaque_fragment>`,
      );
  };
function lighting(i) {
  if (mob) r.shadowMap.needsUpdate = true;
  time = i;
  if (skyline) {
    s.remove(skyline);
    skyline.geometry.dispose();
    skyline.material.map.dispose();
    skyline.material.dispose();
  }
  skyline = evening(i);
  skyMap.value = skyline.material.map;
  light.color.setHex([0xfff5df, 0xffc080, 0x99baff][i]);
  light.intensity = [3.05, 2.9, 1.58][i];
  light.position.set(
    ...[
      [215, 1250, 100],
      [-240, 790, -480],
      [990, 790, -480],
    ][i],
  );
  hemi.color.setHex([0xe1f3ff, 0xc5daff, 0x91adff][i]);
  hemi.groundColor.setHex([0xbcb8b6, 0xb29ab0, 0x845e90][i]);
  hemi.intensity = [1.95, 1.78, 1.37][i];
  s.fog.color.setHex([0xbddaf0, 0xe9a67e, 0x465986][i]);
  alloy?.color.setHex([0xf1faff, 0xffebd2, 0xb6d6ff][i]);
  document.body.dataset.light = i;
  text("hour", "Map 01   /   " + ["11:15", "18:42", "22:30"][i]);
  Array.from($("lighting").children).forEach((el, k) => {
    el.setAttribute("aria-pressed", k === i);
    el.onclick = () => {
      if (k !== time) lighting(k);
    };
  });
  try {
    localStorage.atlasLight = i;
  } catch {}
}
try {
  time = [0, 1, 2].find((i) => String(i) === localStorage.atlasLight) ?? 1;
} catch {}
lighting(time);
const fly = aircraft(battle);
const damage = createDamage(battle, particle, cube, sphere);

function orient() {
  let a = me();
  yaw = Math.atan2(560 - a.x, 419 - a.y);
  pitch = 0.115;
  cameraSnap = true;
  mark = null;
}
function syncView() {
  text(
    "viewBtn",
    (mob ? "" : "V · ") + (shoulder ? "Overhead" : "Third person"),
  );
  text("pref", shoulder ? "Third person" : "Overhead");
  text(
    "tip",
    shoulder
      ? "T orders  ·  B shoulder  ·  X sprint  ·  C crouch  ·  E roll  ·  Z slide  ·  V view"
      : "Mouse aim  ·  Right click rally  ·  V third person",
  );
  document.body.classList.toggle("shoulder", shoulder);
}
function changeView() {
  clearTriggers();
  shoulder = !shoulder;
  ads = false;
  resetKick();
  input.ads = false;
  if (!shoulder) freeMouse();
  focusAim = false;
  input.fire = input.tapShot = false;
  input.auto = mob;
  look = null;
  mark = null;
  cameraSnap = true;
  if (state === "play" || state === "intro") {
    if (shoulder) {
      yaw = me().angle;
      pitch = 0.115;
    }
    pointer = undefined;
    toast(
      shoulder
        ? mob
          ? "Swipe to look · Hold Fire"
          : "Mouse look · Shift zoom"
        : "Overhead · Tactical view",
    );
  }
  try {
    localStorage.atlasView = shoulder ? "third" : "top";
  } catch {}
  syncView();
}
$("pref").onclick = $("viewBtn").onclick = changeView;
syncView();
function turnView(x, y, touch) {
  let q =
    (touch
      ? (3.45 * (touchPrefs.speed / 100)) / Math.max(450, innerWidth)
      : 0.0035) * (focusAim ? optics[me().gun][1] / 68 : 1);
  yaw -= x * q;
  pitch = clamp(pitch + y * q * 0.7, -0.65, 0.92);
  lookAtTime = clock;
}
function chestHeight(b) {
  return (
    floor(b) +
    (b.barrel ? 18 : b.tank ? 22 : b.dive > 0 ? 12 : b.kneel ? 21 : 28)
  );
}
function locked(b, head = false) {
  return {
    x: b.x,
    y: b.y,
    target: b,
    locked: true,
    headId: head ? b.id : -1,
    height: head ? floor(b) + (b.kneel ? 34 : b.run ? 42 : 46) : chestHeight(b),
  };
}
function overheadAim(p) {
  let best = Infinity,
    pick;
  for (const b of match.units.concat(match.barrels)) {
    if (b.team === 0 || b.hp <= 0 || !match.visible(me(), b)) continue;
    const q = project(b.x, b.y, chestHeight(b)),
      d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < best && d < ((b.tank ? 35 : 16) * innerHeight) / c.position.y + 4) {
      pick = b;
      best = d;
    }
  }
  return pick ? locked(pick) : point(p, 24 + floor(me()));
}
function screenAim() {
  let a = me(),
    best = Infinity,
    chosen = null,
    L = mob ? Math.min(innerWidth, innerHeight) * (focusAim ? 0.064 : 0.19) : 3;
  for (let b of match.units.concat(match.barrels)) {
    if (
      b.team === 0 ||
      b.hp <= 0 ||
      !match.visible(a, b) ||
      !inView(c.position, b)
    )
      continue;
    const shown = visual(b),
      p = new V(shown.x, chestHeight(b), shown.y).applyMatrix4(
        c.matrixWorldInverse,
      );
    if (p.z >= -3) continue;
    const size =
      innerHeight / (-2 * p.z * Math.tan(T.MathUtils.degToRad(c.fov / 2)));
    const dx = Math.max(0, Math.abs(p.x) - (b.tank ? 34 : b.barrel ? 14 : 10));
    const dy = Math.max(
      0,
      Math.abs(p.y) -
        (b.tank || b.barrel ? 17 : b.dive > 0 ? 10 : b.kneel ? 18 : 23),
    );
    const d = Math.hypot(dx, dy) * size;
    if (d > L) continue;
    // A target under the dot always outranks an assisted target nearby.
    let rank =
      (d > 0 ? 12 : 0) +
      d +
      (d > 0 && b.barrel ? L * 0.34 : 0) +
      dist(a, b) * 0.002;
    if (d > 0 && b === mark && input.fire) rank -= Math.min(8, L * 0.2);
    if (rank < best) {
      best = rank;
      chosen = b;
    }
  }
  mark = chosen;
  headId = -1;
  if (chosen) {
    if (!chosen.tank && !chosen.barrel && chosen.dive <= 0) {
      const v = visual(chosen),
        head = new V(v.x, locked(chosen, true).height, v.y).applyMatrix4(
          c.matrixWorldInverse,
        );
      if (head.z < 0 && Math.hypot(head.x, head.y) <= 5.6) headId = chosen.id;
    }
    return locked(chosen, headId >= 0);
  }
  const v = c.getWorldDirection(new V()),
    range = clamp(
      (c.position.y - 26 - floor(a)) / Math.max(0.01, -v.y),
      80,
      1400,
    );
  let point = c.position.clone().addScaledVector(v, range);
  if ((point.x - a.x) * v.x + (point.z - a.y) * v.z < 15)
    point = c.position.clone().addScaledVector(v, 165);
  return { ...pt(point.x, point.z), freeShot: true, height: point.y };
}
// Reproject the selected point from the new eye when moving into or out of a sight.
function alignSight(target, amount) {
  const x = target.x - c.position.x,
    z = target.y - c.position.z;
  const delta = Math.atan2(x, z) - yaw;
  yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * amount;
  pitch = clamp(
    pitch +
      (Math.atan2(c.position.y - target.height, Math.hypot(x, z)) - pitch) *
        amount,
    -0.65,
    0.92,
  );
}
function shoulderInput(dt, x, y) {
  if (keys.ArrowLeft || keys.ArrowRight)
    yaw += dt * 2.7 * (+!!keys.ArrowLeft - !!keys.ArrowRight);
  pitch = clamp(pitch + dt * (+!!keys.ArrowDown - !!keys.ArrowUp), -0.65, 0.92);

  let f = Math.sin(yaw),
    g = Math.cos(yaw);
  input.dx = -x * g - y * f;
  input.dy = x * f - y * g;
  input.auto = false;
  input.aim = screenAim();
  if (mob && mark && input.fire && clock - lookAtTime > 0.16 && headId < 0)
    alignSight(input.aim, 1 - Math.exp(-dt * (focusAim ? 9 : 6)));
}
function reticle() {
  let { x, y } = center(),
    on =
      mark &&
      mark.hp > 0 &&
      !(mark.inv > 0) &&
      dist(me(), mark) <= reach(me().gun);
  if (on && mob && !focusAim) {
    let q = project(mark.x, mark.y, locked(mark, headId >= 0).height);
    x = q.x;
    y = q.y;
  }
  if (focusAim) {
    sight(ctx, me().gun, innerWidth, innerHeight);
    if (on) dot(x, y, 10, "#ffae54", 1.6);
    return;
  }
  let space = 7 + recoil * 140;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = on ? "#ffae54" : "#fff";
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 3;
  ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(space, 0);
    ctx.lineTo(space + 7, 0);
    ctx.stroke();
  }
  dot(0, 0, 2, on ? "#ff833c" : white);
  ctx.restore();
}
function rig(a, eye, goal) {
  let f = Math.sin(yaw),
    g = Math.cos(yaw),
    small = c.aspect < 1;
  let back = focusAim ? 12 : small ? 125 : 104,
    offset = arm * (focusAim ? 3 : small ? 13 : mob ? 32 : 25);
  let base = floor(a) + 39 - lowerBy,
    up = base + (focusAim ? 2 : 23) + Math.sin(pitch - 0.115) * back;
  let dx = -f * back - g * offset,
    dz = -g * back + f * offset;
  let k = cameraRoom(a, pt(a.x + dx, a.y + dz), base, up);
  // Retract immediately when blocked, ease back out after clearing a corner.
  cameraReach = Math.min(cameraReach, k);
  k = cameraReach;
  eye.set(a.x + dx * k, base + (up - base) * k, a.y + dz * k);
  let tilt = pitch - recoil,
    heading = yaw + sideKick - sideReturn;
  f = Math.sin(heading);
  g = Math.cos(heading);
  goal
    .copy(eye)
    .add(
      new V(
        f * Math.cos(tilt),
        -Math.sin(tilt),
        g * Math.cos(tilt),
      ).multiplyScalar(330),
    );
  actors[a.id].visible = !focusAim && k > 0.46;
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerleave = (e) => {
  if (e.pointerType === "mouse" && shoulder) pointer = undefined;
};
function mouseFire() {
  input.fire = true;
  input.tapShot = true;
  input.auto = false;
}
canvas.onpointermove = (e) => {
  if (e.pointerType === "mouse") {
    const previous = pointer;
    pointer = pt(e.clientX, e.clientY);
    if (
      shoulder &&
      state === "play" &&
      document.pointerLockElement !== canvas
    ) {
      const dx = previous ? pointer.x - previous.x : 0;
      const dy = previous ? pointer.y - previous.y : 0;
      turnView(dx, dy, false);
    }
  } else if (look?.id === e.pointerId && shoulder) {
    let x = e.clientX,
      y = e.clientY;
    look.dragged ||= Math.hypot(x - look.start.x, y - look.start.y) > 6;
    if (look.dragged) turnView(x - look.x, y - look.y, true);
    look.x = x;
    look.y = y;
  }
};
document.addEventListener("mousemove", (e) => {
  if (shoulder && state === "play" && document.pointerLockElement === canvas)
    turnView(e.movementX, e.movementY, false);
});
document.addEventListener("pointerlockchange", () => {
  pointer = undefined;
  if (!document.pointerLockElement) input.fire = false;
});
window.addEventListener("blur", () => {
  releaseStick();
  clearTriggers();
  look = null;
  input.fire = input.tapShot = false;
  keys = {};
  pointer = undefined;
});
canvas.onpointerdown = (e) => {
  if (state !== "play") return;
  pointer = pt(e.clientX, e.clientY);
  if (e.pointerType !== "mouse") {
    if (shoulder) {
      if (look && !triggers.has(look.id)) return;
      look = { id: e.pointerId, ...pointer, start: pointer };
      canvas.setPointerCapture(e.pointerId);
    } else rally(pointer);
  } else if (e.button === 2) rally(shoulder ? center() : pointer);
  else if (e.button === 0) {
    mouseFire();
    if (shoulder && !document.pointerLockElement) {
      try {
        canvas.requestPointerLock?.()?.catch(() => {});
      } catch {}
    } else if (!document.pointerLockElement)
      canvas.setPointerCapture(e.pointerId);
  }
};
canvas.onpointerup = (e) => {
  if (e.pointerType === "mouse") input.fire = false;
  else if (look?.id === e.pointerId) {
    if (!look.dragged) rally(look.start);
    look = null;
  }
};
canvas.onpointercancel = (e) => {
  if (look?.id === e.pointerId) look = null;
  if (e.pointerType === "mouse") input.fire = false;
};
document.addEventListener("mousedown", (e) => {
  if (document.pointerLockElement === canvas && state === "play") {
    if (e.button === 0) mouseFire();
    if (e.button === 2) rally(center());
  }
});
document.addEventListener("mouseup", (e) => {
  if (!e.button && !triggers.size) input.fire = false;
});
$("joy").onpointerdown = (e) => {
  stick = e.pointerId;
  $("joy").setPointerCapture(stick);
  drag(e);
};
function drag(e) {
  if (stick !== e.pointerId) return;
  let b = $("joy").getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    y = e.clientY - b.y - b.height / 2,
    l = Math.max(30, Math.hypot(x, y));
  stickX = x / l;
  stickY = y / l;
  $("joy").firstElementChild.style.transform =
    "translate(" + (x * 30) / l + "px," + (y * 30) / l + "px)";
}
$("joy").onpointermove = drag;
$("joy").onpointerup =
  $("joy").onpointercancel =
  $("joy").onlostpointercapture =
    releaseStick;
function releaseStick(e) {
  if (e && e.pointerId !== stick) return;
  stick = null;
  input.dx = input.dy = stickX = stickY = 0;
  $("joy").firstElementChild.style.transform = "";
}
// A moving thumb, a looking thumb and a trigger finger have independent lifetimes.
const triggers = new Map();
function clearTriggers() {
  for (const button of triggers.values()) button.classList.remove("pressed");
  triggers.clear();
}
for (const button of [$("trigger"), $("fire")]) {
  button.onpointerdown = (e) => {
    if (state !== "play" || e.button !== 0) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    triggers.set(e.pointerId, button);
    button.classList.add("pressed");
    input.fire = input.tapShot = true;
    input.auto = !shoulder;
    if (button.id === "fire" && shoulder && !look)
      look = {
        id: e.pointerId,
        start: pt(e.clientX, e.clientY),
        x: e.clientX,
        y: e.clientY,
        dragged: false,
      };
  };
  if (button.id === "fire") button.onpointermove = canvas.onpointermove;
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      (e) => {
        if (!triggers.delete(e.pointerId)) return;
        if (look?.id === e.pointerId) look = null;
        if (![...triggers.values()].includes(button))
          button.classList.remove("pressed");
        input.fire = triggers.size > 0;
        if (e.type === "pointercancel" && !input.fire) input.tapShot = false;
      };
}

$("nade").onclick = () => (input.grenade = true);
$("air").onclick = () => (input.strike = true);
const blue = "#5ee0ff",
  red = "#ff7759",
  gold = "#ffcb60",
  white = "#fff";
function rect(x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}
function dot(x, y, r, col, stroke = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.284);
  if (stroke) {
    ctx.strokeStyle = col;
    ctx.lineWidth = stroke;
    ctx.stroke();
  } else {
    ctx.fillStyle = col;
    ctx.fill();
  }
}
function label(p, t, col, size = 11) {
  ctx.textAlign = "center";
  ctx.font = "bold " + size + "px Arial";
  ctx.fillStyle = "#04080b";
  ctx.fillText(t, p.x + 1, p.y + 1);
  ctx.fillStyle = col;
  ctx.fillText(t, p.x, p.y);
}
function marker(a, col, t) {
  let p = project(a.x, a.y, 45);
  if (p.x === -10000) {
    let v = new V(a.x, 45, a.y).applyMatrix4(c.matrixWorldInverse);
    p = pt(v.x > 0 ? innerWidth : 0, innerHeight * 0.57);
  }
  let q = pt(clamp(p.x, 24, innerWidth - 24), clamp(p.y, 95, innerHeight - 75));
  if (
    shoulder &&
    Math.abs(q.x - innerWidth / 2) < 45 &&
    Math.abs(q.y - innerHeight / 2) < 45
  )
    q.y = innerHeight / 2 - 52;
  dot(q.x, q.y, 12, "#081115db");
  dot(q.x, q.y, 12, col, 1.5);
  q.y += 4;
  label(q, t, col);
}
let insetLeft = 0;
window.addEventListener("atlaslayout", () => {
  insetLeft =
    parseFloat(
      getComputedStyle(document.body).getPropertyValue("--safe-left"),
    ) || 0;
});
function radar() {
  let w = innerWidth < 550 ? 69 : innerHeight < 520 ? 105 : 154,
    h = w * 0.63,
    x = Math.max(insetLeft, innerWidth < 550 ? 6 : 16),
    y = 14;
  rect(x, y, w, h, "#071018d9");
  let mini = (a) => pt(x + ((a.x + 20) * w) / 1160, y + ((a.y + 60) * h) / 730);
  if (shoulder) {
    const p = mini(me());
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    for (let d = -0.58; d <= 0.59; d += 0.08)
      ctx.lineTo(
        p.x + Math.sin(yaw + d) * w * 0.24,
        p.y + Math.cos(yaw + d) * w * 0.24,
      );
    ctx.closePath();
    ctx.fillStyle = "#ffcf6566";
    ctx.fill();
  }
  for (let [x, y, w, h] of [
    [540, 20, 195, 195],
    [570, 370, 83, 210],
    [830, 205, 105, 105],
    [795, 474, 90, 126],
    [15, 198, 345, 20],
  ]) {
    let p = mini(pt(x, y));
    rect(
      p.x,
      p.y,
      w * (innerWidth < 550 ? 0.06 : innerHeight < 520 ? 0.09 : 0.132),
      h * (innerWidth < 550 ? 0.06 : innerHeight < 520 ? 0.09 : 0.132),
      "#ced6dc36",
    );
  }
  for (let a of match.units)
    if (a.hp > 0) {
      let p = mini(a);
      dot(
        p.x,
        p.y,
        a === me() ? 4 : a.tank ? 5 : 2,
        a === me() ? gold : a.team ? red : blue,
      );
    }
  if (match.order) {
    let p = mini(
      match.order.target ||
        (match.order.kind === "Follow" ? me() : match.order),
    );
    dot(p.x, p.y, 7, gold, 1.5);
  }
  if (mode === 1)
    match.goals.forEach((a, i) => {
      let p = mini(a);
      dot(p.x, p.y, 5, i ? red : blue, 1.6);
    });
}
let scoreCache = "";
$("nade").firstChild.textContent = mob ? "Grenade" : "G · Grenade";
$("air").firstChild.textContent = mob ? "Strike" : "F · Airstrike";
function textChild(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function ui() {
  let m = match,
    a = me(),
    remaining = Math.ceil(75 - m.time),
    score =
      mode == 2
        ? [m.wave + "/3", Math.max(0, 16 - m.kills[1])]
        : mode == 3
          ? [
              m.kills[0],
              Math.max(0, Math.ceil((100 * m.tank.hp) / m.tank.max)) + "%",
            ]
          : m.score;
  let id = score + " " + remaining + " " + wins + mode;
  if (id !== scoreCache) {
    scoreCache = id;
    $("blue").innerHTML =
      "<strong>" +
      score[0] +
      "</strong><small>" +
      (mode == 2 ? "Wave" : "Blue · " + wins[0]) +
      "</small>";
    $("red").innerHTML =
      "<strong>" +
      score[1] +
      "</strong><small>" +
      (mode == 2 ? "Lives" : mode == 3 ? "Tank" : "Red · " + wins[1]) +
      "</small>";
    $("time").innerHTML =
      '<strong style="color:' +
      (remaining <= 15 ? red : white) +
      '">' +
      (remaining <= 0
        ? "OT"
        : Math.floor(remaining / 60) +
          ":" +
          String(remaining % 60).padStart(2, "0")) +
      "</strong><small>Round " +
      number +
      "</small>";
  }
  text(
    "notice",
    mode === 1
      ? m.flags[0]
        ? "Escort blue carrier"
        : "Steal red · Return to blue"
      : ["First to 15", "", "Clear all waves", "Destroy the tank"][mode],
  );
  if (clock >= toastEnd) text("toast", "");
  if (clock >= recapUntil) $("deathCard").hidden = true;
  text("gunname", guns[a.gun][0]);
  text(
    "ammo",
    a.reload > 0 ? a.reload.toFixed(1) + "s" : a.ammo + " / " + guns[a.gun][3],
  );
  text("unit", a.id + 1 + " " + a.role);
  text("hp", Math.max(0, Math.ceil(a.hp)) + " HP");
  $("life").firstChild.style.width = clamp(a.hp, 0, 100) + "%";

  textChild(
    $("nade").lastChild,
    a.gren > 0 ? Math.ceil(a.gren) + "s" : "Ready",
  );
  textChild(
    $("air").lastChild,
    m.charge[0] === 5 ? "Ready" : m.charge[0] + " / 5",
  );
  $("air").classList.toggle("active", m.charge[0] === 5);
  for (let u of m.units) {
    if (!u.team) {
      let btn = $("team").children[u.id];
      btn.classList.toggle("chosen", u === a);
      if (btn.disabled !== u.hp <= 0) btn.disabled = u.hp <= 0;
      btn.lastChild.style.width = clamp(u.hp, 0, 100) + "%";
    }
    if (u.hp <= 0) continue;
    if (shoulder && (u === a || !m.visible(a, u) || !inView(c.position, u))) {
      if (u.team && m.recon[0] > m.time) {
        const q = project(u.x, u.y, floor(u) + 42);
        dot(q.x, q.y, 6, red, 1.8);
      }
      continue;
    }
    let p = project(u.x, u.y, 63 + floor(u)),
      col = u.team ? red : blue;
    if (u === a) {
      let q = project(a.x, a.y, 1 + floor(a));
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, 19, 13, 0, 0, 6.284);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.stroke();
      label(pt(p.x, p.y - 7), "YOU", gold, 10);
    }
    if (!u.team && u !== a && u.care > m.time)
      label(pt(p.x, p.y - 9), "+", "#70ff9f", 17);
    else if (!u.team && u !== a)
      label(pt(p.x, p.y - 6), String(u.id + 1), blue, 10);
    if (m.flags[u.team] === u) label(pt(p.x, p.y - 19), "⚑", gold, 16);
    rect(p.x - 14, p.y - 2, 28, 5, "#04101b");
    rect(p.x - 13, p.y - 1, (26 * u.hp) / u.max, 3, u.inv > 0 ? white : col);
    if (u.flash > 0 && (!shoulder || u !== a)) {
      let q = project(
        u.x + Math.sin(u.angle) * 24,
        u.y + Math.cos(u.angle) * 24,
        30 + floor(u),
      );
      dot(q.x, q.y, 4, gold);
    }
  }
  const cmd = m.order;
  text(
    "orderLabel",
    cmd
      ? cmd.kind + " " + Math.ceil(cmd.until - m.time) + "s"
      : mob
        ? "Squad"
        : "T · Squad",
  );
  $("squad").classList.toggle("active", !!cmd);
  if (cmd && cmd.kind !== "Follow")
    marker(
      cmd.target || cmd,
      gold,
      cmd.kind === "Focus" ? "◎" : cmd.kind === "Flank" ? "↔" : "↓",
    );
  if (m.recon[0] > m.time || m.support[0] > m.time)
    label(
      pt(innerWidth / 2, innerHeight * 0.21 + 21),
      m.support[0] > m.time ? "GUNSHIP" : "RECON",
      blue,
      11,
    );
  if (mode === 1)
    m.goals.forEach((a, j) => marker(m.flags[1 - j] || a, j ? red : blue, "⚑"));
  if (mode === 3) marker(m.tank, red, "✛");
  for (let p of m.projectiles) {
    let k = 1 - p.life / p.total,
      b = p.end,
      air = p.type === "air",
      loc = project(b.x, b.y, floor(b) + 1);
    if (p.type !== "rocket") {
      dot(loc.x, loc.y, 35, air ? "#f88b3b55" : "#ed221944");
      dot(loc.x, loc.y, 35 * (1 - k), p.a.team ? red : gold, 2);
    }
    let u = air ? b.x : p.start.x * (1 - k) + b.x * k,
      v = air ? b.y : p.start.y * (1 - k) + b.y * k,
      q = project(
        u,
        v,
        air
          ? p.life * 250
          : 24 + (p.type === "rocket" ? 0 : 85 * Math.sin(k * Math.PI)),
      );
    dot(q.x, q.y, 5, "#211c16");
    dot(q.x, q.y, 3, gold);
  }
  if (warningLife > 0)
    warning(
      ctx,
      innerWidth,
      innerHeight,
      shoulder ? yaw - sourceAngle : Math.PI - sourceAngle,
      warningLife,
    );
  const status =
    a.evade > 0
      ? a.action.toUpperCase()
      : focusAim
        ? optics[a.gun][0]
        : a.sprint
          ? "SPRINT"
          : a.kneel
            ? "CROUCH"
            : "";
  text("stance", status);
  if (
    a.coverState &&
    clock >= feedbackUntil &&
    !a.evade &&
    state === "play" &&
    a.hp > 0 &&
    !focusAim
  ) {
    const t = a.coverState,
      x = innerWidth / 2,
      y = innerHeight / 2 + 40;
    rect(x - 54, y - 12, 108, 17, "#08111cda");
    label(pt(x, y), t, t === "MOVE TO EDGE" ? gold : "#8ce9ff", 10);
  }
  if (mob) {
    $("low").classList.toggle("on", duck);
    $("ads").classList.toggle("on", focusAim);
    text(
      "low",
      a.sprint && a.evadeCD <= 0 ? "Slide" : duck ? "Stand" : "Crouch",
    );
    if ($("roll").disabled !== a.evadeCD > 0)
      $("roll").disabled = a.evadeCD > 0;
    text(
      "roll",
      a.evadeCD > 0
        ? a.evadeCD.toFixed(1) + "s"
        : shoulder && stickX < -0.6 && Math.abs(stickY) < 0.6
          ? "Leap"
          : "Roll",
    );
  }
  radar();
  if (shoulder && state === "play" && a.hp > 0) reticle();
  if (state === "play") impactHUD();
  if (state === "play" && feedbackUntil > clock) {
    const x = innerWidth / 2,
      y = innerHeight / 2 + 44,
      w = feedback.length * 7.5 + 16;
    rect(x - w / 2, y - 14, w, 20, "#08111ce6");
    label(pt(x, y), feedback, feedbackColor, 12);
  }
  if (a.hp <= 0)
    label(
      pt(innerWidth / 2, innerHeight * 0.45),
      "Respawning in " + Math.ceil(a.dead),
      white,
      19,
    );
  if (a.hurt > 0) {
    ctx.strokeStyle = "#ff483484";
    ctx.lineWidth = 13;
    ctx.strokeRect(0, 0, innerWidth, innerHeight);
  }
}
let contact = group(s, 486, 412, 0);
shadow(contact, 29, 15, 7, 4, 0.76);
const baseShadows = actors;
let last = performance.now(),
  view = new V(),
  target = new V(),
  focus = new V();
function size() {
  insetLeft =
    parseFloat(
      getComputedStyle(document.body).getPropertyValue("--safe-left"),
    ) || 0;
  c.aspect = innerWidth / innerHeight;
  c.updateProjectionMatrix();
  if (mob) quality = graphics.reduced ? 0 : 1;
  const pixels = innerWidth * innerHeight;
  const dpr = mob
    ? Math.min(
        devicePixelRatio,
        graphics.ratio,
        Math.max(1, Math.sqrt(1450000 / pixels)),
      )
    : Math.min(devicePixelRatio, [0.8, 1.15, 1.65][quality]);
  text("scale", mob ? Number(dpr.toFixed(2)) + "×" : "");
  const change =
    r.domElement.width !== Math.floor(innerWidth * dpr) ||
    r.domElement.height !== Math.floor(innerHeight * dpr);
  if (change) {
    r.setDrawingBufferSize(innerWidth, innerHeight, dpr);
    r.domElement.style.width = "100%";
    r.domElement.style.height = "100%";
  }
  let ratio = Math.min(devicePixelRatio, 2);
  if (!change && mob && r.shadowMap.autoUpdate === false) return;
  $("hud").width = innerWidth * ratio;
  $("hud").height = innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (mob) {
    // Cache only the fixed desk geometry. Moving objects have separate contact shadows.
    r.shadowMap.autoUpdate = false;
    r.shadowMap.enabled = true;
    light.shadow.mapSize.setScalar(1024);
    return;
  }
  r.shadowMap.enabled = quality > 0;
  let sz = quality === 2 ? 2048 : 1024;
  if (sz !== light.shadow.mapSize.x) {
    light.shadow.map?.dispose();
    light.shadow.map = null;
    light.shadow.mapSize.setScalar(sz);
  }
}
onresize = () => {
  graphics.reset();
  size();
  if (state === "play") {
    clearTriggers();
    stick = null;
    look = null;
    stickX = stickY = 0;
    input.fire = input.tapShot = false;
    $("joy").firstElementChild.style.transform = "";
  }
};
size();
// Interpolate the last two simulation samples together for the camera and the formation.
const samples = new WeakMap();
function visual(u) {
  const old = samples.get(u);
  if (
    state !== "play" ||
    !old ||
    Math.abs(u.x - old.x) + Math.abs(u.y - old.y) > 16
  )
    return u;
  const k = Math.min(1, acc * 30);
  return { ...u, x: old.x + (u.x - old.x) * k, y: old.y + (u.y - old.y) * k };
}
function camera(dt) {
  let a = me(),
    p = state === "outro" ? match.last || a : visual(a);
  let narrow = c.aspect < 0.9,
    dist = narrow ? 735 : clamp(985 / c.aspect, 545, 820);
  let x = clamp(
      p.x,
      Math.min(280, c.aspect * 145),
      1120 - Math.min(280, c.aspect * 145),
    ),
    y = clamp(p.y, 96, 550);
  let wall = !custom && props.children[0]?.children.find((n) => n.isGroup);
  if (wall) {
    const show = shoulder || !(p.x < 415 && p.y < 308 - 0.34 * p.x);
    if (wall.visible !== show && mob) r.shadowMap.needsUpdate = true;
    wall.visible = show;
  }
  if (narrow) x = clamp(p.x, 65, 1055);
  let eye = new V(x, dist, y + dist * 0.47),
    goal = new V(x, 10, y);
  let close = shoulder && state !== "outro";
  if (close) rig(p, eye, goal);
  let fov = close ? (focusAim ? optics[p.gun][1] : c.aspect < 1 ? 66 : 55) : 39;
  if (close && focusAim && p.gun === 3)
    fov = T.MathUtils.radToDeg(
      2 *
        Math.atan(Math.tan(T.MathUtils.degToRad(c.aspect < 1 ? 33 : 27.5)) / 6),
    );
  c.near = close ? 2 : 12;
  c.fov = fov;
  c.updateProjectionMatrix();
  if (state === "intro") {
    let k = 1 - Math.min(1, phase / 2.15);
    k = k * k * (3 - 2 * k);
    eye.lerp(new V(910 - 750 * k, 860 + k * 130, 1110), k);
    goal.lerp(new V(560, 0, 310), k);
  } else if (state === "outro") {
    let angle = phase * 0.67;
    eye.set(p.x + Math.sin(angle) * 108, 109, p.y + Math.cos(angle) * 108);
    goal.set(p.x, 19, p.y);
  }
  let smooth =
    state === "intro" || cameraSnap || close
      ? 1
      : 1 - Math.exp(-dt * (state === "outro" ? 4 : 9));
  cameraSnap = false;
  view.lerp(eye, smooth);
  target.lerp(goal, smooth);
  c.position.copy(view);
  c.position.x += (Math.random() - 0.5) * shake;
  c.lookAt(target);
  c.updateMatrixWorld();
}
const frustum = new T.Frustum(),
  clipMatrix = new T.Matrix4(),
  bounds = new T.Sphere(new V(), 56);
function renderActors(dt, frame) {
  if (mob && state === "play")
    frustum.setFromProjectionMatrix(
      clipMatrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
    );
  let m = match,
    units = frame?.units || m.units,
    boss = units[12];
  tank.visible = !!boss && boss.hp > 0;
  if (tank.visible) {
    tank.position.set(boss.x, 0, boss.y);
    turret.rotation.y = boss.angle;
  }
  drums.forEach(
    (b, i) => (b.visible = frame ? !!frame.barrels[i] : m.barrels[i].hp > 0),
  );
  flags.forEach((o, i) => {
    o.visible = mode === 1;
    let p = m.flags[1 - i] || m.goals[i];
    o.position.set(p.x, floor(p), p.y);
  });
  for (let j = 0; j < 12; j++) {
    let u = units[j],
      o = actors[j];
    o.visible = u.hp > 0 || u.dead > 1;
    if (!o.visible) continue;
    if (mob && state === "play" && u !== me()) {
      bounds.center.set(u.x, floor(u) + 22, u.y);
      if (!frustum.intersectsSphere(bounds)) {
        o.visible = false;
        continue;
      }
    }
    let point = visual(u);
    o.scale.setScalar(28);
    o.position.set(point.x, floor(point) + 0.3, point.y);
    o.rotation.set(0, u.angle, 0, "YXZ");
    o.children[0].visible = true;
    let pose =
      u.hp <= 0
        ? 7
        : u.dive > 0
          ? 5
          : u.throw > 0
            ? 4
            : u.hurt > 0.07
              ? 6
              : u.reload > 0
                ? 3
                : u.kneel
                  ? 2
                  : u.run
                    ? 1
                    : 0;
    if (!frame) u.step = (u.step || u.id) + dt * (u.sprint ? 1.54 : 1);
    o.animate(
      pose,
      u.step || 0,
      dt,
      u.team ? 1 : skin ? skin + 1 : 0,
      (replay && u.id === replay.hit.killer) ||
        (u === me() && shoulder) ||
        (quality > 0 &&
          shoulder &&
          c.position.distanceToSquared(o.position) < (mob ? 115 : 190) ** 2),
      u.run && u.kneel && !u.action,
      u,
    );
    if (u.evade > 0 && u.hp > 0 && u.action !== "leap") {
      let k = 1 - u.evade / u.duration,
        theta =
          u.action === "roll" ? k * Math.PI * 2 : -0.66 * Math.sin(Math.PI * k);
      o.rotation.x = theta;
      const mid = 16;
      o.position.y =
        floor(u) + mid * (1 - Math.cos(theta)) + Math.sin(k * Math.PI) * 3;
      o.position.x -= Math.sin(u.angle) * mid * Math.sin(theta);
      o.position.z -= Math.cos(u.angle) * mid * Math.sin(theta);
      o.children[0].visible = false;
    }
  }
}
// Count rendered frames using wall time, independent of the simulation and slow motion.
let sampleStart = null,
  sampleFrames = 0;
function resetFPS() {
  graphics.reset();
  sampleStart = null;
  sampleFrames = 0;
  text("fpsValue", "–");
  $("fps").removeAttribute("data-rate");
}
function recordFrame(now) {
  if (sampleStart === null) {
    sampleStart = now;
    return;
  }
  sampleFrames++;
  const ms = now - sampleStart;
  if (ms < 1000) return;
  const fps = Math.round((sampleFrames * 1000) / ms);
  text("fpsValue", String(fps));
  $("fps").dataset.rate = fps < 30 ? "low" : fps < 50 ? "mid" : "high";
  sampleStart = now;
  sampleFrames = 0;
}
const tape = recorder();
let replay = null;
function startReplay(victim) {
  const hit = victim.lastHit;
  if (!hit || hit.killer == null || tape.count < 2) return false;
  const duration = (tape.count - 1) / 30;
  replay = {
    hit,
    victim: victim.id,
    elapsed: 0,
    impact: duration / 0.77,
    played: false,
  };
  state = "replay";
  controlsOff();
  clearFX();
  $("play").hidden = true;
  $("replay").hidden = false;
  $("sound").hidden = true;
  text(
    "cause",
    hit.cause +
      "  ·  " +
      (hit.killer === 12 ? "Tank" : "Red " + (hit.killer - 5)) +
      "  →  Unit " +
      (victim.id + 1),
  );
  text(
    "loss",
    "Final hit −" +
      hit.loss +
      " HP  ·  " +
      victim.recent.length +
      (victim.recent.length === 1 ? " hit" : " hits") +
      " in 5s",
  );
  $("replay").querySelector("i").style.transform = "scaleX(0)";
  return true;
}
function finishReplay() {
  if (!replay) return;
  clearFX();
  replay = null;
  tape.reset();
  state = "play";
  acc = 0;
  cameraSnap = true;
  lowerBy = 0;
  $("replay").hidden = true;
  $("play").hidden = false;
  $("sound").hidden = false;
  const next = match.units.slice(0, 6).find((u) => u.hp > 0);
  if (next) switchTo(next.id);
  recapUntil = 0;
  $("deathCard").hidden = true;
  resetFPS();
  if (match.winner >= 0) {
    state = "outro";
    phase = 0;
    toast(match.winner ? "Round lost" : "Round won");
  }
}
$("skipReplay").onclick = finishReplay;
function drawReplay(dt) {
  const clip = replay;
  clip.elapsed += dt;
  const pct = Math.min(1, clip.elapsed / clip.impact);
  const frame = tape.at(Math.floor((tape.count - 1) * pct));
  const killer = frame.units[clip.hit.killer],
    victim = frame.units[clip.victim];
  const blast = clip.hit.blast;
  const from = blast ? clip.hit.source : killer;
  const dx = victim.x - from.x,
    dz = victim.y - from.y,
    d = Math.max(1, Math.hypot(dx, dz));
  const f = dx / d,
    g = dz / d;
  const y = floor(from) + (killer.tank ? 49 : killer.kneel ? 29 : 39);
  const wall = !custom && props.children[0]?.children.find((n) => n.isGroup);
  if (wall) wall.visible = true;
  c.near = 2;
  c.fov = blast ? 49 : clamp(60 - d * 0.039, 29, 59);
  c.updateProjectionMatrix();
  if (blast) {
    c.position.set(from.x + 35, 213, from.y + 178);
    c.lookAt(from.x + dx * 0.45, 12, from.y + dz * 0.45);
  } else {
    const back = 90 - 22 * pct,
      x = from.x - f * back - g * 22,
      z = from.y - g * back + f * 22;
    const reach = cameraRoom(from, pt(x, z), y, y + 23);
    c.position.set(
      from.x + (x - from.x) * reach,
      y + 23 * reach,
      from.y + (z - from.y) * reach,
    );
    c.lookAt(victim.x, floor(victim) + (victim.kneel ? 21 : 28), victim.y);
  }
  c.updateMatrixWorld();
  renderActors(dt * 0.77, frame);
  const to = project(
    victim.x,
    victim.y,
    floor(victim) + (victim.kneel ? 21 : 28),
  );
  const start = project(from.x, from.y, blast ? 5 : y);
  const flight = clip.hit.flight;
  if (blast && flight && pct < 1) {
    const remaining = ((1 - pct) * (tape.count - 1)) / 30;
    if (remaining < flight.total) {
      const t = 1 - remaining / flight.total,
        air = flight.type === "air";
      const x = air ? from.x : flight.start.x * (1 - t) + from.x * t;
      const z = air ? from.y : flight.start.y * (1 - t) + from.y * t;
      const p = project(
        x,
        z,
        air
          ? remaining * 250
          : 24 + (flight.type === "rocket" ? 0 : 85 * Math.sin(Math.PI * t)),
      );
      dot(p.x, p.y, 8, "#ff7022a0");
      dot(p.x, p.y, 4, "#ffe181");
      dot(start.x, start.y, 30, "#ff846f", 2);
    }
  }
  if (to.x !== -10000) {
    ctx.save();
    if (pct >= 0.97 && start.x !== -10000) {
      ctx.strokeStyle = "#ffd16e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (blast)
        ctx.arc(
          start.x,
          start.y,
          12 + Math.min(1, (clip.elapsed - clip.impact + 0.05) * 4) * 65,
          0,
          Math.PI * 2,
        );
      else {
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(to.x, to.y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = pct >= 1 ? "#ff714d" : "#68deff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(to.x, to.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    label(pt(to.x, to.y - 26), "YOU", white, 12);
    ctx.restore();
  }
  if (!clip.played && pct >= 1) {
    clip.played = true;
    sound(blast ? 5 : killer.gun, 0.58, 0.86);
    if (blast) {
      particle(from, floor(from) + 15, sphere, 0xffae45, 0.5, 18, 48, 0, 46, 0);
      particle(
        from,
        floor(from) + 2,
        ring,
        0xffc559,
        0.54,
        6,
        100,
        0,
        0,
        0,
        0,
        true,
      );
      sun.position.set(from.x, 48, from.y);
      sun.intensity = 55000;
    } else particle(from, y, sphere, 0xffaf44, 0.14, 8, 1, 0, 0, 0);
  }
  $("replay").querySelector("i").style.transform =
    "scaleX(" + Math.min(1, clip.elapsed / (clip.impact + 0.68)) + ")";
  effects(dt);
  drawShadows(actors);
  r.render(s, c);
  if (clip.elapsed >= clip.impact + 0.68) finishReplay();
}

function footsteps() {
  if (!ac || muted) return;
  for (const u of match.units) {
    if (
      u === me() ||
      u.tank ||
      u.hp <= 0 ||
      !u.run ||
      u.kneel ||
      u.evade > 0 ||
      u.dive > 0 ||
      u.nextStep > match.time
    )
      continue;
    u.nextStep = match.time + (u.sprint ? 0.21 : 0.32);
    const d = dist(me(), u);
    if (d < 230)
      sound(
        12,
        (u.team ? 0.75 : 0.22) * (1 - d / 240),
        0.9 + Math.random() * 0.2,
        u,
      );
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  let real = (now - last) / 1000,
    dt = Math.min(0.12, real);
  last = now;
  clock += dt;
  if (!model || state === "orders" || state === "paused" || state === "result")
    return;
  phase += dt;
  warningLife -= dt;
  kick *= Math.exp(-dt * settle);
  quick *= Math.exp(-dt * 93);
  sideKick *= Math.exp(-dt * settle * 0.85);
  sideReturn *= Math.exp(-dt * 76);
  recoil = Math.max(0, kick - quick);
  const cameraSide =
    state === "play" && me().peeking
      ? me().peek.kind === "LEFT"
        ? -1
        : me().peek.kind === "RIGHT"
          ? 1
          : side
      : side;
  arm += (cameraSide - arm) * (1 - Math.exp(-dt * 15));
  cameraReach += (1 - cameraReach) * (1 - Math.exp(-dt * 9));
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (replay) {
    drawReplay(dt);
    return;
  }
  skyline.visible = shoulder && state !== "home";
  if (state === "home") {
    if (now - (loop.prev || 0) < 40) return;
    loop.prev = now;
    contact.visible = rim.visible = true;
    rim.color.setHex([0xfdfaff, 0xffdaa2, 0x7fe4ff][time]);
    rim.intensity = [1.7, 2.2, 2.12][time];
    rim.position.set(1, 1, 1);
    props.children[0]?.children.forEach((o) => (o.visible = true));
    let hero = actors[0];
    hero.visible = true;
    hero.rotation.set(0, 0, 0);
    hero.children[0].visible = true;
    hero.position.set(486, 0, 412);
    hero.scale.setScalar(24);
    hero.rotation.y = -1.0 + 0.12 * Math.sin(clock * 0.4);
    hero.animate(0, clock, 0.1, skin ? skin + 1 : 0);
    let narrow = c.aspect < 0.9;
    c.position.set(480, 36 + Math.sin(clock * 0.6), narrow ? 562 : 510);
    c.lookAt(
      narrow ? new V(470, -2, 412) : new V(486 - 13 * c.aspect, 21, 412),
    );
  } else {
    contact.visible = false;
    rim.visible = true;
    rim.color.setHex([0xc1dcff, 0x9dcaff, 0xffb473][time]);
    rim.intensity = [0.9, 1.15, 1.36][time];
    rim.position.set(1, 0.42, 1);
    if (state === "intro" && phase >= 2.15) {
      state = "play";
      phase = 0;
      acc = 0;
    }
    if (state === "play") {
      lowerBy += ((me().kneel ? 10 : 0) - lowerBy) * (1 - Math.exp(-dt * 15));
      if (mob) {
        if (sampleStart !== null) {
          stats.record(real);
          if (graphics.tick(real)) size();
        }
      } else {
        frames++;
        elapsed += real;
        if (elapsed > 3) {
          if (frames / elapsed < 32 && quality > 0) {
            quality--;
            size();
          }
          frames = elapsed = 0;
        }
      }
      let moveX = stick == null ? +!!keys.KeyD - !!keys.KeyA : stickX,
        moveY = stick == null ? +!!keys.KeyS - !!keys.KeyW : stickY;
      const wasFocused = focusAim;
      focusAim =
        shoulder &&
        !!(ads || keys.ShiftLeft || keys.ShiftRight) &&
        me().evade <= 0;
      input.ads = focusAim;
      input.crouch = duck;
      input.sprint =
        !!keys.KeyX || (stick != null && Math.hypot(stickX, stickY) > 0.96);
      if (shoulder) {
        if (wasFocused !== focusAim) {
          const aim = screenAim();
          resetKick();
          for (let i = 0; i < 3; i++) {
            camera(0);
            alignSight(aim, 1);
          }
        }
        camera(0);
        shoulderInput(dt, moveX, moveY);
      } else {
        input.dx = moveX;
        input.dy = moveY;
        input.aim = pointer
          ? overheadAim(pointer)
          : pt(
              me().x + Math.sin(me().angle) * 275,
              me().y + Math.cos(me().angle) * 275,
            );
      }
      acc += dt;
      while (acc >= 1 / 30 && match.winner < 0) {
        for (let u of match.units) samples.set(u, { x: u.x, y: u.y });
        if (
          shoulder &&
          input.evade === "roll" &&
          moveX < -0.6 &&
          Math.abs(moveY) < 0.6
        ) {
          input.evade = "leap";
          input.leapYaw = yaw;
        }
        const wasAlive = me().hp > 0;
        match.tick(1 / 30, input);
        input.evade = null;
        input.tapShot = false;
        acc -= 1 / 30;
        input.grenade = input.strike = input.reload = false;
        tape.capture(match);
        if (wasAlive && me().hp <= 0 && startReplay(me())) {
          drawReplay(0);
          return;
        }
        footsteps();
        if (me().hp <= 0) {
          let next = match.units.slice(0, 6).find((u) => u.hp > 0);
          if (next) {
            switchTo(next.id);
            if (clock < recapUntil)
              $("deathCard").firstElementChild.textContent +=
                " · Now unit " + (next.id + 1);
          }
        }
      }
      music.playbackRate =
        1 +
        0.26 *
          clamp(
            Math.max(
              (match.time - 56) / 19,
              mode === 0 ? (Math.max(...match.score) - 11) / 4 : 0,
            ),
            0,
            1,
          );
      if (match.winner >= 0) {
        state = "outro";
        phase = 0;
        controlsOff();
        toast(match.winner ? "Round lost" : "Round won");
      }
    }
    if (state === "outro" && phase > 2.25) {
      result();
      return;
    }
    fly(match);
    damage.update(dt, match.projectiles, quality);
    effects(state === "outro" ? dt * 0.19 : dt);
    renderActors(state === "outro" ? dt * 0.24 : dt);
    camera(dt);
    ui();
  }
  if (mob && r.shadowMap.needsUpdate)
    battle.traverse((o) => {
      o.castShadow = false;
    });
  drawShadows(actors);
  r.render(s, c);
  if (state !== "home") recordFrame(now);
}
soldiers()
  .then((make) => {
    model = make;
    for (let i = 0; i < 12; i++) {
      let a = make(+(i >= 6));
      a.add(new T.Group());
      a.children.unshift(a.children.pop());
      a.children[0].scale.setScalar(1 / 34);
      a.children[0].position.set(0, 0.04, 0);
      a.visible = false;
      s.add(a);
      actors.push(a);
    }
    text("launch", "Deploy");
    $("start").disabled = false;
    requestAnimationFrame(loop);
  })
  .catch((e) => {
    console.error(e);
    text("launch", "Load failed");
  });
if (custom?.colors) {
  document.querySelector("#location h3").textContent =
    "My desk · " + custom.objects.length + " props";
  const scan = document.createElement("button");
  scan.textContent = "New scan";
  scan.onclick = () => window.parent.location.assign("./scan.html");
  document.getElementById("screenTools").append(scan);
}
