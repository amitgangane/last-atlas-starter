import { photoMap } from "./photomap.js";
import { analyze, W, H } from "../game/reconstruct.mjs";
const el = (id) => document.getElementById(id);
const status = (msg) => (el("status").textContent = msg);
function wait(video, event) {
  return new Promise((resolve, reject) => {
    const clean = () => {
      clearTimeout(timer);
      video["on" + event] = video.onerror = null;
    };
    const fail = () => {
      clean();
      reject(Error("Cannot read this video. Try an H.264 MP4."));
    };
    const timer = setTimeout(fail, 12000);
    video.onerror = fail;
    video["on" + event] = () => {
      clean();
      resolve();
    };
  });
}
function preview(map) {
  const canvas = el("preview"),
    ctx = canvas.getContext("2d");
  canvas.hidden = false;
  ctx.setTransform(0.5, 0, 0, 0.5, 10, 30);
  const hex = (v) => "#" + v.toString(16).padStart(6, "0");
  ctx.fillStyle = hex(map.base);
  ctx.fillRect(-20, -60, 1160, 730);
  if (map.preview) ctx.drawImage(map.preview, 160, 5, 800, 600);
  for (const x of [66, 1055]) {
    ctx.fillStyle = x === 66 ? "#58cfff" : "#ff7558";
    ctx.beginPath();
    ctx.arc(x, 390, 25, 0, Math.PI * 2);
    ctx.fill();
  }
  map.objects.forEach(([, x, y, w, d, h, t], i) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((t * Math.PI) / 180);
    ctx.fillStyle = hex(map.colors[i]);
    ctx.strokeStyle = h > 40 ? "#ffc253" : "white";
    ctx.lineWidth = 4;
    if (!map.preview) ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.strokeRect(-w / 2, -d / 2, w, d);
    ctx.restore();
  });
}
el("clip").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const video = document.createElement("video"),
    canvas = document.createElement("canvas");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const url = URL.createObjectURL(file);
  el("playMap").hidden = el("preview").hidden = true;
  e.target.disabled = true;
  el("demo").disabled = true;
  try {
    status("Reading video…");
    const ready = wait(video, "loadedmetadata");
    video.src = url;
    await ready;
    if (!Number.isFinite(video.duration) || video.duration < 0.1)
      throw Error("Choose a longer clip.");
    let best;
    const frames = [];
    for (let i = 0; i < 10; i++) {
      status("Checking frame " + (i + 1) + " of 10…");
      const done = wait(video, "seeked");
      video.currentTime = ((i + 0.5) * video.duration) / 10;
      await done;
      ctx.resetTransform();
      if (video.videoHeight > video.videoWidth) {
        ctx.translate(W, 0);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(video, 0, 0, H, W);
      } else ctx.drawImage(video, 0, 0, W, H);
      if ([0, 3, 9].includes(i)) {
        const f = document.createElement("canvas");
        f.width = 1216;
        f.height = 704;
        const c = f.getContext("2d");
        if (video.videoHeight > video.videoWidth) {
          c.translate(f.width, 0);
          c.rotate(Math.PI / 2);
          c.drawImage(video, 0, 0, f.height, f.width);
        } else c.drawImage(video, 0, 0, f.width, f.height);
        frames.push(f);
      }
      const map = analyze(ctx.getImageData(0, 0, W, H).data);
      if (!best || map.score > best.score) best = map;
    }
    video.removeAttribute("src");
    video.load();
    if (typeof Worker !== "undefined")
      try {
        best = (await photoMap(frames, status, best.base)) || best;
      } catch (err) {
        console.warn(err);
      }
    if (!best.objects.length)
      throw Error(
        "No clear cover found. Film straight down with separate objects on a plain surface.",
      );
    preview(best);
    status(
      best.surfaces
        ? (best.hasDepth ? "AI depth · " : "Estimated heights · ") +
            best.objects.map((a) => a[0]).join(", ")
        : "Basic scan (AI unavailable or no matches) · " +
            best.objects.length +
            " cover pieces · Gold outlines mark tall cover. White marks low cover.",
    );
    el("playMap").hidden = false;
    el("playMap").onclick = () => {
      delete best.preview;
      window.atlasScan = best;
      el("maker").remove();
      window.startAtlas();
    };
  } catch (err) {
    status(err.message);
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
    e.target.disabled = false;
    el("demo").disabled = false;
    e.target.value = "";
  }
};
el("demo").onclick = () => {
  el("maker").remove();
  window.startAtlas();
};
