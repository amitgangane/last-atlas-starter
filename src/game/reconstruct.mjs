// Segment compact regions against the most frequent surface tone.
// Input is a small RGB raster. Only color summaries survive the scan.
export const W = 232,
  H = 146;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rgb = (pixels, i) => [
  pixels[4 * i],
  pixels[4 * i + 1],
  pixels[4 * i + 2],
];
const color = ([r, g, b]) => (r << 16) | (g << 8) | b;
export function analyze(pixels) {
  const n = W * H,
    counts = new Map();
  for (let i = 0; i < n; i++) {
    const [r, g, b] = rgb(pixels, i),
      k = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = counts.get(k) || [0, 0, 0, 0];
    bin[0] += r;
    bin[1] += g;
    bin[2] += b;
    bin[3]++;
    counts.set(k, bin);
  }
  const dominant = [...counts.values()].sort((a, b) => b[3] - a[3])[0];
  const base = dominant.slice(0, 3).map((v) => Math.round(v / dominant[3]));
  let sharp = 0;
  const candidates = [];
  for (const pass of [0, 1, 2]) {
    const mask = new Uint8Array(n),
      smooth = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let delta = 0;
      for (let j = 0; j < 3; j++) {
        const a = pixels[i * 4 + j];
        delta += (a - base[j]) ** 2;
        if (!pass && i % W) sharp += Math.abs(a - pixels[i * 4 + j - 4]);
      }
      const [r, g, b] = rgb(pixels, i);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      mask[i] =
        pass === 0
          ? delta > 64 ** 2
          : pass === 1
            ? chroma > 55 && delta > 54 ** 2
            : r + g + b < (base[0] + base[1] + base[2]) * 0.63;
    }
    // Reject isolated texture noise before finding connected footprints.
    for (let y = 2; y < H - 2; y++)
      for (let x = 2; x < W - 2; x++) {
        let sum = 0;
        for (let j = -2; j <= 2; j++)
          for (let k = -2; k <= 2; k++) sum += mask[(y + j) * W + x + k];
        smooth[y * W + x] = sum >= 15;
      }
    for (let i = 0; i < n; i++)
      if (smooth[i]) {
        const q = [i];
        smooth[i] = 0;
        let sx = 0,
          sy = 0,
          xx = 0,
          yy = 0,
          xy = 0;
        const total = [0, 0, 0];
        for (const p of q) {
          const x = p % W,
            y = Math.floor(p / W);
          sx += x;
          sy += y;
          xx += x * x;
          yy += y * y;
          xy += x * y;
          for (let j = 0; j < 3; j++) total[j] += pixels[4 * p + j];
          for (const next of [p - 1, p + 1, p - W, p + W])
            if (smooth[next]) {
              smooth[next] = 0;
              q.push(next);
            }
        }
        const size = q.length;
        if (size < 85 || size > n * 0.28) continue;
        if (
          q.some(
            (p) =>
              p % W <= 2 || p % W >= W - 3 || p < 3 * W || p >= (H - 3) * W,
          )
        )
          continue;
        let x = sx / size,
          y = sy / size;
        const angle =
          0.5 *
          Math.atan2(
            2 * (xy / size - x * y),
            xx / size - x * x - yy / size + y * y,
          );
        const c = Math.cos(angle),
          s = Math.sin(angle);
        let a = Infinity,
          b = -Infinity,
          l = Infinity,
          r = -Infinity;
        for (const p of q) {
          const dx = (p % W) - x,
            dy = Math.floor(p / W) - y,
            u = c * dx + s * dy,
            v = -s * dx + c * dy;
          a = Math.min(a, u);
          b = Math.max(b, u);
          l = Math.min(l, v);
          r = Math.max(r, v);
        }
        const w = b - a + 1,
          d = r - l + 1,
          fill = size / (w * d);
        if (fill < 0.4 || w / d > 6 || Math.min(w, d) < 6) continue;
        candidates.push({
          x: x + (c * (a + b)) / 2 - (s * (l + r)) / 2,
          y: y + (s * (a + b)) / 2 + (c * (l + r)) / 2,
          w,
          d,
          angle,
          size,
          tint: color(total.map((v) => Math.round(v / size))),
        });
      }
  }
  // Fit the overhead shot into the arena, leaving both deployment zones clear.
  const objects = [],
    colors = [],
    bounds = [];
  for (const item of candidates.sort((a, b) => b.size - a.size)) {
    const { angle, w, d, tint } = item,
      c = Math.abs(Math.cos(angle)),
      s = Math.abs(Math.sin(angle));
    const scale = Math.min(3.6, 365 / w, 298 / d);
    const width = Math.round(w * scale),
      depth = Math.round(d * scale);
    const dx = (width * c + depth * s) / 2,
      dy = (width * s + depth * c) / 2;
    const x = Math.round(
      clamp(560 + (item.x - W / 2) * 3.6, 155 + dx, 965 - dx),
    );
    const y = Math.round(clamp(305 + (item.y - H / 2) * 4, -5 + dy, 615 - dy));
    if (
      bounds.some(
        (p) =>
          Math.abs(x - p.x) < dx + p.dx + 34 &&
          Math.abs(y - p.y) < dy + p.dy + 34,
      )
    )
      continue;
    const height =
      w / d > 1.8 || width > 230
        ? 26
        : clamp(Math.round(depth * 0.85), 55, 118);
    objects.push([
      "Prop " + (objects.length + 1),
      x,
      y,
      width,
      depth,
      height,
      Math.round((angle * 180) / Math.PI),
    ]);
    bounds.push({ x, y, dx, dy });
    colors.push(tint);
    if (objects.length === 10) break;
  }
  return {
    objects,
    colors,
    base: color(base),
    score:
      Math.min(6, objects.length) * 10 +
      Math.min(10, sharp / n / 3) +
      (dominant[3] / n) * 10 +
      bounds.reduce((sum, b) => sum + b.dx * b.dy, 0) / 5000,
  };
}
