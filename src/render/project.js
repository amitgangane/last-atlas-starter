import * as T from "three";
export function projected(parent, surface, w, d, h, name) {
  if (name === "laptop") {
    // Separate hinge and keyboard. Keep the display blank.
    const deck = new T.Mesh(
      new T.BoxGeometry(w, 12, d),
      new T.MeshStandardMaterial({ color: 0x252831 }),
    );
    deck.position.y = 6;
    parent.add(deck);
    const keyboard = new T.TextureLoader().load(surface.photo);
    keyboard.colorSpace = T.SRGBColorSpace;
    keyboard.repeat.y = 0.53;
    const keys = new T.Mesh(
      new T.PlaneGeometry(w - 4, d - 4),
      new T.MeshStandardMaterial({ map: keyboard }),
    );
    keys.rotation.x = -Math.PI / 2;
    keys.position.y = 12.2;
    parent.add(keys);
    const lid = new T.Mesh(
      new T.BoxGeometry(w, h - 12, 6),
      new T.MeshStandardMaterial({ color: 0x282f3a, metalness: 0.4 }),
    );
    lid.position.set(0, (h + 12) / 2, -d / 2);
    lid.rotation.x = -0.14;
    lid.castShadow = true;
    parent.add(lid);
    const glass = new T.Mesh(
      new T.PlaneGeometry(w - 10, h - 23),
      new T.MeshStandardMaterial({ color: 0x152232, roughness: 0.2 }),
    );
    glass.position.z = 3.1;
    lid.add(glass);
    return;
  }
  const texture = new T.TextureLoader().load(surface.photo);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.73,
    side: T.DoubleSide,
  });
  const body = new T.BufferGeometry();
  const positions = [],
    uv = [],
    index = [];
  // An extra perimeter ring closes the sides down to the desktop.
  const curved = [
    "mouse",
    "cup",
    "bottle",
    "bowl",
    "vase",
    "device",
    "apple",
    "sports ball",
  ].includes(name);
  for (let j = -1; j <= 17; j++)
    for (let i = -1; i <= 17; i++) {
      const a = Math.max(0, Math.min(16, i)),
        b = Math.max(0, Math.min(16, j));
      const u = a / 8 - 1,
        v = b / 8 - 1,
        depth = surface.grid[b * 17 + a];
      const x = u * (curved ? Math.sqrt(1 - (v * v) / 2) : 1),
        z = v * (curved ? Math.sqrt(1 - (u * u) / 2) : 1);
      let y = h * (0.8 + 0.2 * depth);
      if (curved)
        y =
          h *
          (0.25 +
            0.45 * Math.sqrt(Math.max(0, 1 - x * x - z * z)) +
            0.3 * depth);

      positions.push((x * w) / 2, a !== i || b !== j ? 0 : y, (z * d) / 2);
      uv.push(0.5 + 0.5 * x, 0.5 - 0.5 * z);
      if (i < 17 && j < 17) {
        const k = (j + 1) * 19 + i + 1;
        index.push(k, k + 19, k + 1, k + 1, k + 19, k + 20);
      }
    }
  body.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  body.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  body.setIndex(index);
  body.computeVertexNormals();
  const mesh = new T.Mesh(body, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
