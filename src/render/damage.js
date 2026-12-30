import * as T from "three";
import {
  props,
  ground,
  c,
  group,
  round,
  add,
  shadow,
  batch,
  V,
  mob,
} from "./world.js";
import { floor, dist } from "../game/sim.mjs";

// An instanced pool keeps all bullet marks in one draw, even after sustained fire.
function marks(root, limit, burn) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d"),
    shade = g.createRadialGradient(64, 64, 0, 64, 64, 63);
  for (const [stop, color] of burn
    ? [
        [0, "#100d0be6"],
        [0.38, "#261408d9"],
        [0.72, "#301c0a88"],
        [1, "#30170000"],
      ]
    : [
        [0, "#060505"],
        [0.28, "#120b08"],
        [0.34, "#e4bc8d"],
        [0.47, "#382923d0"],
        [0.9, "#321c0b00"],
      ])
    shade.addColorStop(stop, color);
  g.fillStyle = shade;
  g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  for (let j = 0; j < 68; j++) {
    g.rotate(2.4);
    g.fillStyle = burn ? "#281a1166" : "#271f19b0";
    g.fillRect(
      17 + Math.random() * 18,
      0,
      Math.random() * 26,
      Math.random() * 3,
    );
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      depthWrite: false,
    }),
    limit,
  );
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.renderOrder = burn ? 1 : 2;
  root.add(mesh);
  let cursor = 0;
  const m = new T.Object3D(),
    front = new V(0, 0, 1);
  return {
    reset() {
      mesh.count = cursor = 0;
    },
    stamp(at, n, size) {
      m.position.copy(at).addScaledVector(n, 0.15);
      m.quaternion.setFromUnitVectors(front, n);
      m.rotateZ(Math.random() * 6.28);
      m.scale.setScalar(size);
      m.updateMatrix();
      mesh.setMatrixAt(cursor++ % limit, m.matrix);
      mesh.count = Math.min(limit, cursor);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
export function createDamage(root, particle, cube, sphere) {
  const holes = marks(root, mob ? 72 : 144, false),
    soot = marks(root, 32, true),
    pieces = [];
  const up = new V(0, 1, 0),
    ray = new T.Raycaster(),
    solids = [ground];
  props.traverse((o) => {
    if (o.isMesh && !o.material.transparent) solids.push(o);
  });
  function item(kind, x, y, angle) {
    const height = floor({ x, y }),
      a = group(root, x, y, height + 0.3);
    a.rotation.y = angle;
    if (kind === "pencil") {
      // Hexagonal lacquer, ferrule, eraser, sharpened wood and graphite.
      const shaft = (r, t, len, z, color) => {
        const o = add(
          new T.CylinderGeometry(r, t, len, 6),
          color,
          [0, z, 5.2],
          a,
        );
        o.rotation.x = Math.PI / 2;
      };
      shaft(5.2, 5.2, 91, 0, 0xf1a01e);
      shaft(5.5, 5.5, 10, -50, 0xbbbec2);
      shaft(5.35, 5.35, 8, -59, 0xdc6151);
      shaft(1, 5.2, 14, 52, 0xe9c58b);
      shaft(0.15, 1.3, 4, 61, 0x17151d);
      for (let z of [-53, -50, -47]) shaft(5.7, 5.7, 0.7, z, 0x545454);
      shadow(a, 10, 121, 4, 3, 0.78);
    } else if (kind === "paper") {
      for (let i = 0; i < 4; i++)
        round(
          a,
          52,
          0.85,
          43,
          0.35,
          i % 2 ? 0xdaa846 : 0xffdf72,
          0,
          i * 0.3,
          i + 0.6,
        ).rotation.y = i * 0.026;
      const leaf = round(a, 52, 0.8, 41, 0.3, 0xffdf75, 0, 2, 10);
      leaf.rotation.x = -0.31;
      for (let j = 0; j < 3; j++)
        round(
          a,
          30 - 4 * j,
          0.24,
          0.72,
          0.1,
          0x935e33,
          -4,
          j * 5,
          10.6 + j * 1.6,
        ).rotation.x = -0.31;
      shadow(a, 52, 42, 3, 4, 0.74);
    } else {
      // Porcelain eraser with a striped sleeve.
      round(a, 30, 20, 44, 2, 0xe5d7c8, 0, 0, 10);
      round(a, 31, 21, 27, 1.6, 0x1b6994, 0, -3, 10.5);
      for (let j of [-12, -9, 7])
        round(a, 31.4, 21.4, 1, 0.45, 0xf2d697, 0, j, 10.5);
      shadow(a, 32, 42, 3, 3, 0.72);
    }
    batch(a);
    const solid = a.children.find((o) => o.material?.isMeshStandardMaterial);
    pieces.push({ kind, x, y, height, a, solid });
  }
  item("pencil", 438, 325, 0.31);
  item("paper", 353, 245, -0.27);
  item("eraser", 486, 456, -0.22);
  item("pencil", 753, 368, -0.63);
  item("paper", 953, 442, 0.21);
  item("eraser", 793, 191, 0.36);
  item("paper", 507, 114, 0.57);
  item("pencil", 352, 555, 1.33);
  // One shared buffer for settled fragments, with a fixed maximum for each round.
  const scraps = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ roughness: 0.85 }),
    pieces.length * 4,
  );
  scraps.count = 0;
  scraps.frustumCulled = false;
  scraps.receiveShadow = true;
  root.add(scraps);
  const shard = new T.Object3D();
  function shatter(piece, quality) {
    if (!piece.a.visible) return;
    piece.a.visible = false;
    const paper = piece.kind === "paper",
      pencil = piece.kind === "pencil";
    for (let j = 0; j < (quality ? 8 : 4); j++) {
      const angle = j * 2.4,
        speed = 35 + Math.random() * 92;
      const obj = particle(
        piece,
        piece.height + 9,
        cube,
        paper ? 0xffdf71 : pencil ? (j % 2 ? 0xe7b465 : 0x974920) : 0x4c9bca,
        1.1,
        2.2,
        0,
        Math.cos(angle) * speed,
        55 + Math.random() * 89,
        Math.sin(angle) * speed,
        320,
      );
      if (obj) obj.userData.flake = paper;
    }
    for (let j = 0; j < 4; j++) {
      let x = piece.x + Math.sin(2.3 * j) * 24,
        y = piece.y + Math.cos(2.3 * j) * 27;
      shard.position.set(x, floor({ x, y }) + 1, y);
      shard.rotation.y = j * 1.7;
      shard.scale.set(paper ? 11 : 4, 1.7, paper ? 13 : 9);
      shard.updateMatrix();
      scraps.setMatrixAt(scraps.count, shard.matrix);
      scraps.setColorAt(
        scraps.count++,
        new T.Color(paper ? 0xffde77 : pencil ? 0xd88c2a : 0x3781a8),
      );
      scraps.instanceMatrix.needsUpdate =
        scraps.instanceColor.needsUpdate = true;
    }
  }
  function reset() {
    for (let p of pieces) p.a.visible = true;
    scraps.count = 0;
    holes.reset();
    soot.reset();
    root.updateMatrixWorld(true);
  }
  function blast(p, r, q) {
    soot.stamp(new V(p.x, floor(p) + 0.4, p.y), up, Math.min(113, r * 0.92));
    for (let o of pieces) if (dist(o, p) < r * 0.86) shatter(o, q);
  }
  const hits = [];
  function shot(start, end, free, local, q) {
    if (!local && (!q || Math.random() > 0.22)) return;
    const direction = end.clone().sub(start);
    ray.far = direction.length() + 5;
    if (free) {
      ray.set(c.position, c.getWorldDirection(new V()));
      ray.far += c.position.distanceTo(start);
    } else ray.set(start, direction.normalize());
    hits.length = 0;
    ray.intersectObjects(solids, false, hits);
    for (let p of pieces)
      if (p.a.visible) ray.intersectObject(p.solid, false, hits);
    let hit = hits[0];
    if (!hit) return;
    const piece = pieces.find((p) => p.solid === hit.object);
    if (piece) shatter(piece, q);
    else {
      let n = hit.face.normal
        .clone()
        .transformDirection(hit.object.matrixWorld);
      if (n.dot(ray.ray.direction) > 0) n.negate();
      holes.stamp(hit.point, n, local ? 10 : 7);
    }
    if (free) end.copy(hit.point);
    if (local && q)
      particle(
        { x: hit.point.x, y: hit.point.z },
        hit.point.y,
        cube,
        0xffb461,
        0.16,
        1,
        0,
        10,
        38,
        15,
        140,
      );
  }
  function update(dt, projectiles, q) {
    for (let p of projectiles) {
      if (p.type === "grenade") continue;
      p.smoke = (p.smoke || 0) - dt;
      if (p.smoke > 0) continue;
      p.smoke = q ? 0.047 : 0.105;
      const u = p.life / p.total,
        air = p.type === "air",
        x = p.end.x + (air ? 0 : (p.start.x - p.end.x) * u),
        y = p.end.y + (air ? 0 : (p.start.y - p.end.y) * u);
      particle(
        { x, y },
        air ? p.life * 250 : 24,
        sphere,
        0x383335,
        0.58,
        2,
        5,
        3,
        12,
        0,
        0,
        false,
        0.35,
      );
    }
  }
  return { shot, blast, reset, update };
}
