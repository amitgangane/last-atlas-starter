import { group, round, batch, add } from "./world.js";
import * as T from "three";
export function aircraft(root) {
  let chopper = group(root, 0, 0, 0),
    rotor = group(chopper, 0, 0, 19);
  round(chopper, 32, 26, 56, 11, 0x4f5b48, 0, 0, 0);
  round(chopper, 28, 15, 22, 6, 0x182c3c, 0, 19, 4);
  round(chopper, 9, 9, 48, 4, 0x454c3d, 0, -44, 3);
  round(chopper, 4, 18, 10, 1, 0x536344, 0, -67, 9);
  for (let i of [-1, 1]) {
    round(chopper, 3, 4, 51, 1, 0x293035, i * 15, 0, -17);
    round(chopper, 6, 8, 26, 3, 0x363938, i * 18, -3, -3);
    round(chopper, 3, 11, 4, 1, 0x212930, i * 13, 0, -13);
  }
  round(chopper, 4, 9, 4, 1, 0x151e27, 0, 0, 15);
  for (let i = 0; i < 2; i++)
    round(rotor, 108, 1.2, 4, 0.5, 0x1c2329, 0, 0, 0).rotation.y =
      (i * Math.PI) / 2;
  const drone = group(root, 0, 0, 0);
  round(drone, 12, 7, 18, 3, 0x738596, 0, 0, 0);
  for (let i of [-1, 1]) {
    round(drone, 39, 2, 3, 1, 0x2b3c4f, 0, 0, 0).rotation.y = i * 0.72;
    for (let j of [-1, 1])
      add(
        new T.CylinderGeometry(6, 6, 2, 12),
        0x182128,
        [i * 14, j * 12, 1],
        drone,
      );
  }
  for (let a of [chopper, rotor, drone]) {
    batch(a);
    a.visible = false;
  }
  rotor.visible = true;
  return (m) => {
    const h = m.support[0] > m.time ? 0 : 1;
    chopper.visible = m.support[h] > m.time;
    if (chopper.visible) {
      const u = (m.support[h] - m.time) / 6;
      chopper.position.set(560 + Math.sin(u * 6) * 160, 156, 790 - 990 * u);
      chopper.rotation.y = -0.55 * Math.cos(6 * u);
      rotor.rotation.y = m.time * 32;
    }
    drone.visible = m.recon[0] > m.time;
    if (drone.visible) {
      const p = m.units[m.player];
      drone.position.set(
        p.x + 130 * Math.cos(m.time * 1.8),
        105,
        p.y + 130 * Math.sin(m.time * 1.8),
      );
      drone.rotation.y = -m.time * 1.8;
    }
  };
}
