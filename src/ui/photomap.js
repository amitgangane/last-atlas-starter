// The network produces relative inverse depth. Compare each region with
// the surface beside it at the same row to compensate for camera tilt.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const supported = new Set(
  "book,laptop,keyboard,mouse,cell phone,remote,bottle,cup,vase,scissors,bowl,clock,tv,banana,apple,sports ball".split(
    ",",
  ),
);
export function regions(boxes) {
  const out = [];
  for (const { label, score, box } of boxes
    .slice()
    .sort((a, b) => b.score - a.score)) {
    if (!supported.has(label) || score < 0.32) continue;
    const x = clamp(box.xmin),
      y = clamp(box.ymin),
      w = clamp(box.xmax) - x,
      d = clamp(box.ymax) - y;
    if (w < 0.028 || d < 0.04 || w * d > 0.48) continue;
    if (
      out.some(
        (p) =>
          x < p.x + p.w + 0.035 &&
          x + w + 0.035 > p.x &&
          y < p.y + p.d + 0.05 &&
          y + d + 0.05 > p.y,
      )
    )
      continue;
    out.push({ x, y, w, d, label });
    if (out.length === 9) break;
  }
  return out;
}
export function relief(depth, region) {
  const { x, y, w, d, label } = region;
  const at = (u, v) =>
    depth?.[Math.round(clamp(v) * 351) * 608 + Math.round(clamp(u) * 607)] ?? 0;
  const grid = [];
  for (let j = 0; j <= 16; j++) {
    const v = y + (d * j) / 16;
    const left = x > 0.03 ? at(x - 0.025, v) : at(x + w + 0.025, v);
    const right = x + w < 0.97 ? at(x + w + 0.025, v) : left;
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      grid.push(Math.max(0, at(x + w * u, v) - left * (1 - u) - right * u));
    }
  }
  const rise = grid.slice().sort((a, b) => a - b)[252];
  const prior =
    {
      book: 20,
      mouse: 30,
      keyboard: 14,
      laptop: 100,
      bottle: 105,
      cup: 78,
      vase: 90,
      "cell phone": 10,
    }[label] ?? 45;
  const height = Math.round(clamp(prior * 0.8 + rise * 0.62, 12, 150));
  return { height, grid: grid.map((v) => clamp(v / Math.max(18, rise))) };
}
function infer(frames, status) {
  return new Promise((resolve) => {
    const worker = new Worker("./inference.js", { type: "module" });
    const timer = setTimeout(() => finish(null), 150000);
    function finish(data) {
      clearTimeout(timer);
      worker.terminate();
      resolve(data);
    }
    worker.onerror = () => finish(null);
    worker.onmessage = ({ data }) => {
      if (data.message) status(data.message);
      else if (data.warning) console.warn(data.warning);
      else finish(data);
    };
    const inputs = frames.map((frame) => {
      const canvas = document.createElement("canvas");
      canvas.width = 608;
      canvas.height = 352;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(frame, 0, 0, 608, 352);
      return ctx.getImageData(0, 0, 608, 352);
    });
    worker.postMessage(
      inputs,
      inputs.map((img) => img.data.buffer),
    );
  });
}
// Find the main colored book cover inside its axis-aligned detection.
function fitBook(patch) {
  const { width: w, height: h } = patch,
    ctx = patch.getContext("2d");
  const { data } = ctx.getImageData(0, 0, w, h);
  const points = [];
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const k = 4 * (y * w + x),
        r = data[k],
        g = data[k + 1],
        b = data[k + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 68) points.push([x, y]);
    }
  if (points.length < w * h * 0.055) return;
  let fit;
  for (let deg = -45; deg <= 45; deg += 2) {
    const t = (deg * Math.PI) / 180,
      c = Math.cos(t),
      s = Math.sin(t);
    const us = points.map(([x, y]) => x * c + y * s).sort((a, b) => a - b);
    const vs = points.map(([x, y]) => y * c - x * s).sort((a, b) => a - b);
    const k = Math.floor(us.length * 0.025),
      l = us.length - 1 - k;
    const width = us[l] - us[k] + 10,
      height = vs[l] - vs[k] + 10;
    const u = (us[l] + us[k]) / 2,
      v = (vs[l] + vs[k]) / 2;
    if (!fit || width * height < fit.width * fit.height)
      fit = { width, height, t, deg, x: u * c - v * s, y: u * s + v * c };
  }
  if (fit.width * fit.height > w * h * 0.94) return;
  const canvas = document.createElement("canvas");
  canvas.width = fit.width;
  canvas.height = fit.height;
  const target = canvas.getContext("2d");
  target.translate(fit.width / 2, fit.height / 2);
  target.rotate(-fit.t);
  target.drawImage(patch, -fit.x, -fit.y);
  return { ...fit, canvas };
}
export async function photoMap(frames, status, base) {
  const result = await infer(frames, status);
  if (!result) return null;
  const { selected, boxes, depth } = result;
  const frame = frames[selected],
    ctx = frame.getContext("2d");
  const areas = regions(boxes);
  if (!areas.length) return null;
  // Obscure potential people and display content before creating textures.
  for (const { label, box: b } of boxes) {
    if (!["person", "tv", "cell phone", "laptop"].includes(label)) continue;
    ctx.fillStyle = "#24303e";
    ctx.fillRect(
      b.xmin * frame.width,
      b.ymin * frame.height,
      (b.xmax - b.xmin) * frame.width,
      (b.ymax - b.ymin) * frame.height * (label === "laptop" ? 0.47 : 1),
    );
  }
  const map = {
    base,
    objects: [],
    colors: [],
    surfaces: [],
    hasDepth: !!depth,
  };
  const table = document.createElement("canvas");
  table.width = 1160;
  table.height = 730;
  const ground = table.getContext("2d");
  ground.fillStyle = "#684c36";
  ground.fillRect(0, 0, 1160, 730);
  ground.drawImage(frame, 180, 65, 800, 600);
  for (const a of areas) {
    const { x, y, w, d, label } = a;
    const { height, grid } = relief(depth, a);
    const sx = Math.round(180 + x * 800),
      sy = Math.round(65 + y * 600),
      width = Math.round(w * 800),
      size = Math.round(d * 600);
    const [r, g, b] = ground.getImageData(
      sx + (width >> 1),
      sy + (size >> 1),
      1,
      1,
    ).data;
    map.objects.push([
      label === "clock" ? "device" : label,
      sx + width / 2 - 20,
      sy + size / 2 - 60,
      width,
      size,
      height,
      0,
    ]);
    map.colors.push((r << 16) | (g << 8) | b);
    const patch = document.createElement("canvas");
    patch.width = width;
    patch.height = size;
    patch
      .getContext("2d")
      .drawImage(table, sx, sy, width, size, 0, 0, width, size);
    const fit = label === "book" && fitBook(patch);
    if (fit)
      map.objects[map.objects.length - 1] = [
        label,
        sx + fit.x - 20,
        sy + fit.y - 60,
        fit.width,
        fit.height,
        height,
        fit.deg,
      ];
    map.surfaces.push({
      grid,
      photo: (fit?.canvas || patch).toDataURL("image/jpeg", 0.92),
    });
    // Fill the footprint with nearby material, avoiding a second printed object.
    ground.drawImage(
      table,
      sx > 205 ? sx - 12 : sx + width + 2,
      sy,
      10,
      size,
      sx,
      sy,
      width,
      size,
    );
  }
  map.table = table.toDataURL("image/jpeg", 0.92);
  map.preview = frame;
  return map;
}
