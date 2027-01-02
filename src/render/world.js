import { projected } from "./project.js";
import D, { custom } from "../game/layout.mjs";
export let glass, ground, alloy;
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// A generated keyboard for the toy map. No photographed key data.
const caps = Array.from({ length: 6 }, (_, row) => {
  const keys = [];
  for (let column = 0; column < 15; column++) {
    if (row === 5 && column >= 5 && column <= 9) continue;
    keys.push([(column - 7) * 23, -108 + row * 24, 21]);
  }
  if (row === 5) keys.push([0, 12, 113]);
  return keys;
}).flat();

const mob = navigator.maxTouchPoints > 0;
let r = new T.WebGLRenderer({ antialias: !mob, alpha: true }),
  s = new T.Scene(),
  c = new T.PerspectiveCamera(39, 1, 15, 8000),
  ctrl = new OrbitControls(c, r.domElement),
  props = new T.Group(),
  lines = new T.Group(),
  path = new T.Group();
document.querySelector("main").append(r.domElement);
s.add(props, lines, path);
lines.visible = path.visible = false;
r.shadowMap.enabled = true;
r.shadowMap.type = mob ? T.BasicShadowMap : T.PCFShadowMap;
ctrl.maxPolarAngle = 1.48;
ctrl.enablePan = false;
ctrl.minDistance = 320;
ctrl.maxDistance = 12000;
let light = new T.DirectionalLight(0xffcc91, 2.75);
light.position.set(-240, 790, -480);
light.target.position.set(560, 0, 300);
light.castShadow = true;
light.shadow.mapSize.set(2048, 2048);
Object.assign(light.shadow.camera, {
  left: -850,
  right: 850,
  top: 850,
  bottom: -850,
  far: 2500,
});
light.shadow.normalBias = mob ? 1.05 : 0.45;
light.shadow.bias = mob ? -0.00027 : 0;
light.shadow.radius = 8;
s.add(light, light.target, new T.HemisphereLight(0xc5daff, 0xb29ab0, 1.78));
ctrl.dispose();
const V = T.Vector3,
  v = ([x, y, z]) => new V(x, z, y),
  draw = () => {};
function mat(k) {
  const colors = {
    ground: 0x77543e,
    grain: 0x493425,
    journal: 0xbb2444,
    screen: 0x142839,
    deck: 0xa7adb1,
    cup: 0x644635,
    mouse: 0x647186,
  };
  return new T.MeshStandardMaterial({
    color: typeof k === "number" ? k : (colors[k] ?? 0x485767),
    side: T.DoubleSide,
    roughness: 0.7,
  });
}
function add(g, m, p, parent = props) {
  let a = new T.Mesh(g, typeof m == "object" ? m : mat(m));
  a.position.copy(v(p));
  a.castShadow = a.receiveShadow = true;
  parent.add(a);
  return a;
}
function panel(points, key, parent = props) {
  let g = new T.BufferGeometry().setFromPoints(points.map(v));
  g.setIndex([0, 3, 2, 2, 1, 0]);
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2),
  );
  g.computeVertexNormals();
  let a = add(g, key, [0, 0, 0], parent);
  a.castShadow = false;
  return a;
}
function outline(g, a) {
  let e = new T.LineSegments(
    new T.EdgesGeometry(g, 27),
    new T.LineBasicMaterial({
      color: 0xc3ff92,
      depthTest: false,
      transparent: true,
      opacity: 0.83,
    }),
  );
  e.position.copy(a.position);
  e.quaternion.copy(a.quaternion);
  lines.add(e);
}
const round = (a, w, h, d, r, m, x, y, z) =>
  add(
    mob && (r < 1 || Math.min(w, h, d) < 1.6)
      ? new T.BoxGeometry(w, h, d)
      : new RoundedBoxGeometry(w, h, d, r < 3 ? 1 : 2, r),
    m,
    [x, y, z],
    a,
  );
function group(parent, x, y, z) {
  let o = new T.Group();
  parent.add(o);
  o.position.set(x, z, y);
  return o;
}
function top(a, w, d, h, k, r = 5) {
  let sh = new T.Shape();
  sh.moveTo(-w / 2 + r, -d / 2);
  for (let i = 0; i < 4; i++) {
    let x = (i == 0 || i == 3 ? -1 : 1) * (w / 2 - r),
      y = (i < 2 ? -1 : 1) * (d / 2 - r);
    sh.absarc(
      x,
      y,
      r,
      Math.PI * (1 + i * 0.5),
      Math.PI * (1.5 + i * 0.5),
      false,
    );
  }
  sh.closePath();
  let g = new T.ShapeGeometry(sh, 10),
    p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    u.setXY(i, 0.5 + p.getX(i) / w, 0.5 + p.getY(i) / d);
  let f = add(g, k, [0, 0, h], a);
  f.rotation.x = -Math.PI / 2;
  f.castShadow = false;
  return f;
}
function shadow(a, w, d, rad, blur, opacity) {
  let canvas = document.createElement("canvas");
  canvas.width = w + blur * 6;
  canvas.height = d + blur * 6;
  let ctx = canvas.getContext("2d");
  ctx.filter = "blur(" + blur + "px)";
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.roundRect(blur * 3, blur * 3, w, d, rad);
  ctx.fill();
  let f = add(
    new T.PlaneGeometry(canvas.width, canvas.height),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: new T.CanvasTexture(canvas),
      opacity,
    }),
    [1, 1, 0.35],
    a,
  );
  f.rotation.x = -Math.PI / 2;
  f.castShadow = f.receiveShadow = false;
}
let table = round(s, 1160, 32, 730, 5, "grain", 560, 305, -16.2);
table.material.color.setScalar(0.57);
ground = panel(
  [
    [-20, -60, 0],
    [1140, -60, 0],
    [1140, 670, 0],
    [-20, 670, 0],
  ],
  "ground",
  s,
);
if (custom) {
  if (D.colors && !D.table) {
    ground.material.color.setHex(D.base);
  } else {
    const texture = new T.TextureLoader().load(D.table || DESK_IMAGE);
    texture.colorSpace = T.SRGBColorSpace;
    ground.material.map = texture;
    // Mip-filtered weave keeps the original desk photograph visible at every distance.
    const grain = new Uint8Array(128 * 128);
    let seed = 213;
    for (let i = 0; i < grain.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      grain[i] = 64 + (seed >>> 25) + ((i ^ (i >> 7)) & 1 ? 46 : -46);
    }
    const weave = new T.DataTexture(grain, 128, 128, T.RedFormat);
    weave.wrapS = weave.wrapT = T.RepeatWrapping;
    weave.generateMipmaps = true;
    weave.minFilter = T.LinearMipMapLinearFilter;
    weave.magFilter = T.LinearFilter;
    weave.needsUpdate = true;
    ground.material.onBeforeCompile = (shader) => {
      shader.uniforms.weave = { value: weave };
      shader.fragmentShader =
        "uniform sampler2D weave;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
 diffuseColor.rgb*=0.83+0.34*texture2D(weave,vMapUv*vec2(30.,19.)).r;`,
        );
    };

    ground.material.color.setHex(0xffffff);
  }
  for (const [index, [name, x, y, w, d, h, t]] of D.objects.entries()) {
    const prop = group(props, x, y, 0);
    prop.rotation.y = (-t * Math.PI) / 180;
    if (D.surfaces) projected(prop, D.surfaces[index], w, d, h, name);
    else
      round(
        prop,
        w,
        h,
        d,
        Math.min(5, w / 4, h / 4, d / 4),
        D.colors?.[index] ?? name,
        0,
        0,
        h / 2,
      );
    shadow(prop, w, d, 4, 5, 0.5);
  }
} else {
  ground.material.roughness = 0.86;
  for (let [k, x, y, w, d, h, t] of D.objects) {
    let a = group(props, x, y, 0);
    a.rotation.y = (-t * Math.PI) / 180;
    let ref = new T.Object3D();
    ref.position.set(x, h / 2, y);
    ref.rotation.y = a.rotation.y;
    outline(new T.BoxGeometry(w, h, d), ref);
    shadow(a, w, d, k == "mouse" || k == "speaker" ? 40 : 9, 7, 0.34);
    shadow(a, w - 4, d - 4, k == "mouse" || k == "speaker" ? 39 : 6, 3, 0.69);
    if (k == "deck") {
      round(a, w, 15, d, 7, 0x363638, 0, 0, 8);
      round(a, w - 1, 3, d - 1, 1.5, 0x525253, 0, 0, 14.5);
      let metal = (alloy = mat(k));
      metal.roughness = 0.39;
      metal.metalness = 0.21;
      top(a, w, d, 16.1, metal, 8);
      // Project the orthographic Cycles bake onto one mesh of rounded keycaps.
      let keys = mergeGeometries(
        caps.map(([x, z, width]) => {
          let g = new RoundedBoxGeometry(width, 2.44, 21.85, 1, 1.04).translate(
            x,
            17.38,
            z,
          );
          let { position: p, uv } = g.attributes;
          const shades = new Float32Array(p.count * 3);
          for (let i = 0; i < p.count; i++) {
            uv.setXY(i, 0.5 + p.getX(i) / w, 0.5 - p.getZ(i) / d);
            const value =
              0.47 + 0.59 * Math.max(0, g.attributes.normal.getY(i));
            shades.fill(value, i * 3, i * 3 + 3);
          }
          g.setAttribute("color", new T.BufferAttribute(shades, 3));

          return g;
        }),
      );
      let capMat = metal.clone();
      capMat.color.setHex(0x1c2632);
      capMat.vertexColors = true;
      capMat.roughness = 0.48;
      capMat.metalness = 0.04;
      capMat.side = T.FrontSide;
      add(keys, capMat, [0, 0, 0], a).castShadow = false;
      round(a, 80, 3, 3, 1, 0x9196a0, 0, d / 2, 12);
      let lid = group(a, 0, -d / 2, 17);
      lid.rotation.x = -0.316;
      round(lid, w, 247, 6, 3, 0x26262a, 0, 0, 123);
      round(lid, w - 2, 244, 2, 1, 0x101014, 0, 3, 123);
      let screen = panel(
        [
          [-182, 4.3, 241],
          [182, 4.3, 241],
          [182, 4.3, 10],
          [-182, 4.3, 10],
        ],
        "screen",
        lid,
      );
      glass = screen;
      screen.material = new T.MeshBasicMaterial({
        map: screen.material.map,
        side: T.DoubleSide,
      });
      round(lid, 47, 9, 1, 0.5, 0x101014, 0, 5, 238);
      let dot = add(
        new T.SphereGeometry(1.6, 12, 8),
        0x303444,
        [0, 5.3, 238],
        lid,
      );
    } else if (k == "journal") {
      a.scale.y = h / 32.2;
      round(a, w - 7, 24, d - 8, 3, 0xede0bf, 0, 0, 16);
      for (let j of [2.5, 29.5]) round(a, w, 5, d, 2.5, 0x9a1e2f, 0, 0, j);
      top(a, w - 2, d - 2, 32.2, k, 6);
      for (let z of [-119, 119])
        for (let j = -73; j < 76; j += 5)
          round(a, 3, 0.65, 0.68, 0.2, 0xe0a479, j, z, 32.61);
      for (let t of [-1, 1])
        round(a, 1.2, 1.1, 216, 0.44, 0x781b31, t * 78, 0, 32.6);
      round(a, 9, 30, d - 4, 4, 0x951329, -84, 0, 16);
      for (let z = 6; z < 28; z += 2.15)
        round(a, w - 8, 0.4, d - 7, 0.15, 0xc4a888, 1, 0, z);
      round(a, 70, 4, 31, 2, 0xe1d4bd, 56, -7, 34);
      round(a, 5, 33, 30, 2, 0xdcc9ae, 89, -7, 18);
      for (let j = -80; j < 81; j += 4)
        round(a, 2, 0.35, 0.45, 0.1, 0xd7776d, j, 127, 32.6);
      round(a, 4, 2, 32, 0.5, 0x88142a, -69, 143, 2.5);
    } else if (k == "cup") {
      round(a, 104, 7, 104, 3, 0x120e0e, 0, 0, 43);
      for (let f of [-1, 1]) {
        for (let t of [-1, 1])
          round(a, 2, 106, 2, 0.7, 0xc49764, t * 51, f * 53, 55);
        let wall = round(a, 106, 110, 5, 1, 0x483828, 0, 50 * f, 55);
        panel(
          [
            [-52, 53 * f, 110],
            [52, 53 * f, 110],
            [52, 53 * f, 1],
            [-52, 53 * f, 1],
          ],
          "cup",
          a,
        );
        round(a, 5, 110, 98, 1, 0x483828, 50 * f, 0, 55);
        panel(
          [
            [53 * f, 51, 110],
            [53 * f, -51, 110],
            [53 * f, -51, 1],
            [53 * f, 51, 1],
          ],
          "cup",
          a,
        );
        for (let side of [0, 1])
          round(
            a,
            side ? 106 : 5,
            2,
            side ? 5 : 106,
            0.8,
            0x977859,
            side ? 0 : 50 * f,
            side ? 50 * f : 0,
            110,
          );
      }
    } else if (k == "speaker") {
      // Speaker grille rings and recessed vents from the look-development scene.
      for (let i of [-1, 1]) {
        let z = i * 56;
        round(a, 78, 92, 109, 24, 0x434653, 0, z, 46);
        for (let [rad, x, tint] of [
          [41, 39, 0x94959d],
          [39, 40, 0x14141d],
          [36, 41, 0x474955],
          [31, 42, 0x12141b],
          [28, 43, 0x333846],
        ]) {
          let disk = add(
            new T.CylinderGeometry(rad - 1, rad, 3, mob ? 32 : 48),
            tint,
            [-x, z, 46],
            a,
          );
          disk.rotation.z = Math.PI / 2;
        }
        for (let j = 0; j < 24; j++) {
          let phi = (j * Math.PI) / 12;
          let tooth = round(
            a,
            1.2,
            1.4,
            3.1,
            0.4,
            0x878896,
            -42,
            z + 33 * Math.cos(phi),
            46 + 33 * Math.sin(phi),
          );
          tooth.rotation.x = -phi;
        }
        for (let j of [-7, 0, 7])
          round(a, 3, 22, 3, 1.4, 0x0c0d14, -45, z + j, 46);
        round(a, 81, 93, 2, 0.9, 0x98989e, 0, i * 5, 46);
      }
      round(a, 82, 93, 8, 3, 0x15161c, 0, 0, 46);
    } else {
      let mesh = new T.SphereGeometry(1, mob ? 40 : 64, mob ? 28 : 48),
        p = mesh.attributes.position,
        u = mesh.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        p.setXYZ(
          i,
          x * 43 * (1 - 0.11 * z - 0.12 * z * z),
          y > 0 ? 46 * Math.pow(y, 0.73) * (1 + 0.14 * z) : y * 12,
          z * 74,
        );
        u.setXY(i, 0.48 + x * 0.26 + 0.12 * z, 0.47 - z * 0.36);
      }
      mesh.computeVertexNormals();
      let m = add(mesh, "mouse", [0, 0, 2], a);
      m.material.roughness = 0.63;
      m.material.color.setScalar(0.8);
      round(a, 10, 5, 39, 2, 0x111013, 0, -25, 43).rotation.x = -0.27;
      let wheel = add(
        new T.CylinderGeometry(8, 8, 6, 22),
        0x26272b,
        [0, -30, 44],
        a,
      );
      wheel.rotation.z = Math.PI / 2;
      for (let j = 0; j < 9; j++)
        round(
          a,
          6,
          0.6,
          0.65,
          0.28,
          0x555559,
          0,
          -36 + j * 1.45,
          44 + Math.sqrt(64 - (j * 1.45 - 6) ** 2),
        );
      round(a, 6, 2, 9, 1, 0x252529, 0, -9, 47);
      round(
        a,
        3.8,
        1.2,
        1.5,
        0.5,
        new T.MeshBasicMaterial({ color: 0x6de9ff }),
        0,
        -7,
        48,
      );
      for (let i = 0; i < 12; i++) {
        let z = -12 - i * 4.4;
        round(
          a,
          0.95,
          1,
          5,
          0.3,
          0x161721,
          0,
          z,
          2 +
            46 *
              Math.pow(Math.sqrt(1 - (z * z) / 5476), 0.73) *
              (1 + (0.14 * z) / 74),
        );
      }
    }
  }
  D.pens.forEach(([x, y, u, w, h], i) => {
    let p = v([842 + i * 13, 279 + i * 4, 9]),
      q = v([u - i * 4, w + 13, h]),
      dir = q.clone().sub(p),
      pen = group(props, p.x, p.z, p.y),
      len = dir.length(),
      color = [0x37383c, 0x8763cd, 0x8acee0, 0xffc995][i];
    pen.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize());
    function tube(r1, r2, lo, hi, k) {
      let m = mat(k);
      m.roughness = 0.32;
      return add(
        new T.CylinderGeometry(r1, r2, hi - lo, 18),
        m,
        [0, 0, (hi + lo) / 2],
        pen,
      );
    }
    tube(5.8, 5, 0, len - 22, color);
    tube(6, 6, len - 24, len - 19, 0x222028);
    tube(6, 6, len - 19, len - 2, i == 0 ? "barrel" : color);
    tube(5.7, 5.8, len - 3, len, i === 3 ? 0xdf323a : color);
    if (i == 3) tube(4.5, 5, len, len + 6, 0xd92731);
    if (i == 0) {
      tube(4, 5.8, len, len + 5, 0xcccccc);
      tube(3, 4, len + 5, len + 7, 0x494950);
    }
    round(pen, 3, 30, 2, 1, i == 0 ? 0xc1c3c8 : 0x372e38, 0, 6, len - 18);
    let e = new T.BufferGeometry().setFromPoints([p, q]);
    lines.add(new T.Line(e, new T.LineBasicMaterial({ color: 0xc3ff92 })));
  });
}
s.fog = new T.FogExp2(0xe9a67e, 0.00033);
export { r, c, s, light, props, mob, V, round, group, add, shadow, mat };
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function batch(root) {
  let list = root.children.filter(
    (o) =>
      o.isMesh &&
      o.material.isMeshStandardMaterial &&
      !o.material.map &&
      !o.material.transparent,
  );
  if (list.length < 2) return;
  let parts = list.map((o) => {
    o.updateMatrix();
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrix);
    g.deleteAttribute("uv");
    let color = o.material.color,
      values = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) color.toArray(values, i);
    g.setAttribute("color", new T.BufferAttribute(values, 3));
    return g;
  });
  let geo = mergeGeometries(parts);
  if (!geo) return;
  for (let o of list) {
    root.remove(o);
    o.geometry.dispose();
    o.material.dispose();
  }
  add(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }),
    [0, 0, 0],
    root,
  );
}
for (let o of props.children.filter((o) => o.isGroup)) {
  for (let j of o.children.filter((j) => j.isGroup)) batch(j);
  batch(o);
}
