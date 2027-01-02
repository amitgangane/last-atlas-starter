// Fixed storage, sampled at the simulation rate. Never record camera pixels.
export function recorder() {
  const frames = Array.from({ length: 40 }, () => ({
    units: Array.from({ length: 13 }, () => ({})),
    barrels: new Uint8Array(6),
  }));
  let head = 0,
    count = 0;
  function capture(m) {
    const frame = frames[head];
    head = (head + 1) % frames.length;
    count = Math.min(count + 1, frames.length);
    for (let i = 0; i < m.units.length; i++) {
      const u = m.units[i],
        s = frame.units[i];
      s.id = i;
      s.x = u.x;
      s.y = u.y;
      s.hp = u.hp;
      s.team = u.team;
      s.angle = u.angle;
      s.kneel = u.kneel;
      s.run = u.run;
      s.sprint = u.sprint;
      s.dive = u.dive;
      s.dead = u.dead;
      s.action = u.action;
      s.duration = u.duration;
      s.evade = u.evade;
      s.gun = u.gun;
      s.reload = u.reload;
      s.throw = u.throw;
      s.flash = u.flash;
      s.hurt = u.hurt;
      s.ads = u.ads;
      s.step = u.step;
      s.tank = u.tank;
    }
    for (let i = 0; i < m.barrels.length; i++)
      frame.barrels[i] = +(m.barrels[i].hp > 0);
  }
  function at(index) {
    return frames[
      (head - count + Math.min(count - 1, Math.max(0, index)) + frames.length) %
        frames.length
    ];
  }
  return {
    capture,
    at,
    get count() {
      return count;
    },
    reset() {
      head = count = 0;
    },
  };
}
