import { commands, formations, roles, pt, dist } from "../game/sim.mjs";
import desk from "../game/layout.mjs";
const $ = (id) => document.getElementById(id);
const hints = [
  "Each soldier chooses their own route and target.",
  "Stay in formation around the soldier you control.",
  "Tap a position to defend it for 18 seconds.",
  "Tap a point to attack from both sides for 12 seconds.",
  "Tap a red unit to concentrate fire for up to 10 seconds.",
];
export function briefing(m, done) {
  const leader = m.units[m.player],
    map = $("tactics"),
    ctx = map.getContext("2d");
  let action = m.order?.kind || "Hold",
    shape = m.formation,
    spot = m.order?.target || m.order || leader;
  $("planner").hidden = false;
  function group(id, labels, choose) {
    const host = $(id);
    host.replaceChildren();
    labels.forEach((name, i) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        choose(name, i);
        draw();
      };
      host.appendChild(b);
    });
  }
  group("directives", commands, (name) => (action = name));
  group("patterns", formations, (name, i) => {
    shape = i;
    if (action === "Auto") action = "Follow";
  });
  $("roster").replaceChildren(
    ...m.units.slice(0, 6).map((u, i) => {
      const row = document.createElement("span");
      row.className = u.hp <= 0 ? "out" : leader === u ? "mine" : "";
      row.textContent = i + 1 + " " + roles[i];
      row.title = Math.max(0, Math.ceil(u.hp)) + " HP";
      return row;
    }),
  );
  function focus() {
    return m.units
      .filter((b) => b.team && b.hp > 0)
      .sort((a, b) => dist(a, spot) - dist(b, spot))[0];
  }
  function draw() {
    for (let b of $("directives").children)
      b.setAttribute("aria-pressed", b.textContent === action);
    for (let b of $("patterns").children)
      b.setAttribute(
        "aria-pressed",
        b.textContent === formations[shape] && action !== "Auto",
      );
    $("guidance").textContent = hints[commands.indexOf(action)];
    $("confirmOrder").textContent =
      action === "Auto" ? "Return to auto" : "Send order";
    ctx.setTransform(1, 0, 0, 1, 20, 60);
    ctx.fillStyle = "#102531";
    ctx.fillRect(-20, -60, 1160, 730);
    ctx.fillStyle = "#1b3745";
    for (let i = 0; i < 1130; i += 60)
      for (let j = -40; j < 670; j += 60) ctx.fillRect(i, j, 4, 4);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 27px Arial";
    for (let [k, x, y, w, d, h, t] of desk.objects) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((t * Math.PI) / 180);
      ctx.fillStyle = k === "deck" ? "#1c3749" : "#324655";
      ctx.strokeStyle = "#577181";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -d / 2, w, d, 14);
      ctx.fill();
      ctx.stroke();
      if (k === "deck") {
        ctx.fillStyle = "#688393";
        ctx.fillRect(-w / 2, -d / 2, w, 18);
      }
      if (d > w) ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#a6bcc7";
      ctx.fillText(
        {
          deck: "KEYBOARD",
          journal: "BOOK",
          cup: "PENS",
          speaker: "SPEAKER",
          mouse: "MOUSE",
        }[k] ?? k,
        0,
        0,
      );
      ctx.restore();
    }
    function disk(p, r, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let b of m.barrels)
      if (b.hp > 0) {
        ctx.fillStyle = "#ed772e";
        ctx.fillRect(b.x - 9, b.y - 9, 18, 18);
      }
    const dest =
      action === "Focus" ? focus() : action === "Follow" ? leader : spot;
    if (action !== "Auto" && dest) {
      const preview = {
        kind: action,
        x: spot.x,
        y: spot.y,
        target: action === "Focus" ? dest : null,
      };
      for (let u of m.units.slice(0, 6))
        if (u !== leader && u.hp > 0) {
          const p = m.slot(u, preview, shape);
          ctx.strokeStyle = "#90edff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
          ctx.stroke();
        }
      ctx.strokeStyle = "#ffcb60";
      ctx.lineWidth = 5;
      ctx.setLineDash([11, 10]);
      ctx.beginPath();
      ctx.moveTo(leader.x, leader.y);
      ctx.lineTo(dest.x, dest.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(dest.x, dest.y, 41, 0, Math.PI * 2);
      ctx.stroke();
      for (let j = 0; j < 4; j++) {
        ctx.save();
        ctx.translate(dest.x, dest.y);
        ctx.rotate((j * Math.PI) / 2);
        ctx.fillStyle = "#ffcb60";
        ctx.fillRect(-3, 32, 6, 26);
        ctx.restore();
      }
    }
    for (let u of m.units)
      if (u.hp > 0) {
        disk(u, u.tank ? 40 : 22, "#07131b");
        disk(
          u,
          u.tank ? 36 : 19,
          u === leader ? "#ffca5f" : u.team ? "#ff7859" : "#6ce0ff",
        );
        if (!u.team || u.tank) {
          ctx.fillStyle = "#091319";
          ctx.fillText(u.tank ? "T" : u.id + 1, u.x, u.y + 1);
        }
      }
    $("confirmOrder").disabled = action === "Focus" && !dest;
  }
  map.onpointerdown = (e) => {
    const b = map.getBoundingClientRect();
    spot = pt(
      ((e.clientX - b.left) * 1160) / b.width - 20,
      ((e.clientY - b.top) * 730) / b.height - 60,
    );
    if (action === "Auto" || action === "Follow") action = "Hold";
    draw();
  };
  $("cancelOrder").onclick = () => done();
  $("confirmOrder").onclick = () => {
    m.command(action, spot, shape);
    done(action);
  };
  draw();
}
