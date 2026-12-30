// All sight marks share the gameplay HUD. No extra WebGL pass.
export const optics = [
  ["REFLEX", 36],
  ["RING", 44],
  ["HOLO", 39],
  ["6×", 13],
  ["RANGE", 32],
];
export function sight(ctx, gun, w, h) {
  const radius = Math.min(w, h) * 0.412;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  function line(x, y, X, Y, col = "#121922", width = 1.6) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
  }
  function ring(r, col, width = 2) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  let amber = "#ffcb60",
    dark = "#101923",
    pale = "#fff5d8";
  if (gun === 3) {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.fillStyle = "#05090dee";
    ctx.fill("evenodd");
    ring(radius, dark, 9);
    ring(radius - 5, "#c0d5df88", 1);
    for (let j = 0; j < 4; j++) {
      ctx.rotate(Math.PI / 2);
      line(6, 0, radius - 5, 0, dark, 1.4);
      line(radius * 0.59, 0, radius - 4, 0, dark, 4);
      for (let i = 1; i <= 5; i++) {
        let x = (radius * i) / 10;
        line(x, -3, x, 3, dark, 1.5);
      }
    }
  } else if (gun === 4) {
    for (let i = -3; i <= 3; i++) if (i) line(i * 12, -4, i * 12, 4, pale);
    for (let i = 1; i < 5; i++)
      line(-5 - i * 3, i * 11, 5 + i * 3, i * 11, amber);
    line(-10, 9, 0, 0, amber, 2);
    line(0, 0, 10, 9, amber, 2);
  } else {
    let r = [37, 49, 31][gun];
    ring(r, "#10161fcc", gun === 1 ? 3 : 6);
    ring(r - 2, "#becbd788", 1);
    if (gun === 1) ring(23, amber, 1.5);
    if (gun === 2) ring(13, "#ff8948", 2);
    for (let j = 0; j < 4; j++) {
      ctx.rotate(Math.PI / 2);
      line(r - 8, 0, r + 3, 0, pale, 2);
    }
  }
  ctx.fillStyle = "#ff6039";
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ring(3.1, "#fff4cd", 1);
  ctx.restore();
}
export function warning(ctx, w, h, angle, life) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  let r = Math.min(w, h) * 0.24;
  ctx.globalAlpha = Math.min(1, life * 3);
  ctx.strokeStyle = "#ff553c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, -1.93, -1.21);
  ctx.stroke();
  ctx.fillStyle = "#ff8564";
  ctx.beginPath();
  ctx.moveTo(-7, -r - 5);
  ctx.lineTo(0, -r - 14);
  ctx.lineTo(7, -r - 5);
  ctx.fill();
  ctx.restore();
}
