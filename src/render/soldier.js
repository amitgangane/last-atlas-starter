import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

const palette = [0x2999ed, 0xf34c2c, 0x36bc83, 0xa377ea, 0xeeeeff];
const cube = new T.BoxGeometry();
const dark = new T.MeshLambertMaterial({ color: 0x202732 });
function box(parent, material, x, y, z, w, h, d) {
  const part = new T.Mesh(cube, material);
  part.position.set(x, y, z);
  part.scale.set(w, h, d);
  parent.add(part);
  return part;
}
function toy(body, color) {
  box(body, color, 0, 1, 0, 0.57, 0.68, 0.36);
  box(body, dark, 0, 1.49, 0, 0.39, 0.34, 0.39);
  box(body, color, 0, 1.69, 0, 0.5, 0.19, 0.54);
  const legs = [-1, 1].map((sign) => {
    const leg = new T.Group();
    body.add(leg);
    leg.position.set(sign * 0.16, 0.72, 0);
    box(leg, color, 0, -0.33, 0, 0.24, 0.64, 0.27);
    box(leg, dark, 0, -0.64, 0.06, 0.25, 0.16, 0.4);
    box(body, color, sign * 0.29, 1.15, 0.24, 0.18, 0.23, 0.63);
    return leg;
  });
  const gun = box(body, dark, 0, 1.23, 0.52, 0.16, 0.18, 1.05);
  return (pose, t, dt, u) => {
    legs.forEach(
      (leg, i) =>
        (leg.rotation.x =
          pose === 1 ? Math.sin(t * 14 + i * Math.PI) * 0.78 : 0),
    );
    gun.position.z = u.flash > 0 ? 0.4 : 0.52;
    gun.rotation.x = pose === 3 ? 0.65 : pose === 4 ? -0.6 : 0;
  };
}
const names = [
  "idle",
  "run",
  "crouch",
  "reload",
  "throw",
  "dive",
  "hit",
  "death",
];
function imported(body, asset) {
  const model = clone(asset.scene);
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(new T.Vector3());
  const factor = 1.79 / (bounds.max.y - bounds.min.y);
  const pivot = new T.Group();
  pivot.scale.setScalar(factor);
  model.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
  pivot.add(model);
  body.add(pivot);
  const mixer = new T.AnimationMixer(model);
  const actions = new Map(
    asset.animations.map((clip) => [
      clip.name.toLowerCase(),
      mixer.clipAction(clip),
    ]),
  );
  let active;
  return (pose, t, dt, u) => {
    const name = u.flash > 0 && pose < 3 ? "fire" : names[pose];
    const next =
      actions.get(name) ?? actions.get(names[pose]) ?? actions.get("idle");
    if (next !== active) {
      active?.fadeOut(0.1);
      next?.reset().fadeIn(0.1).play();
      active = next;
    }
    mixer.update(dt);
  };
}
export async function soldiers() {
  const asset = SOLDIER_FILE
    ? await new GLTFLoader().loadAsync(SOLDIER_FILE)
    : null;
  return () => {
    const root = new T.Group(),
      body = new T.Group();
    root.add(body);
    const color = new T.MeshLambertMaterial();
    const update = asset ? imported(body, asset) : toy(body, color);
    if (asset) box(body, color, 0, 1.95, 0, 0.48, 0.09, 0.48);
    root.animate = (pose, t, dt, skin, near, crawl, u = {}) => {
      color.color.setHex(palette[skin]);
      const fallback =
        !asset ||
        !asset.animations.some((a) => a.name.toLowerCase() === names[pose]);
      body.scale.y = fallback && pose === 2 ? 0.65 : 1;
      body.rotation.x = !fallback
        ? 0
        : pose === 7
          ? -1.5
          : pose === 5
            ? 1.15
            : pose === 6
              ? -0.24
              : 0;
      body.position.y = Math.abs(body.rotation.x) > 0.8 ? 0.28 : 0;
      update(pose, t, dt, u);
    };
    return root;
  };
}
