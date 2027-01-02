// Preserve detail first. Wait longer to increase load than to shed it.
export function mobileScale(profile = "Auto") {
  let step, seconds, count, fast, slow, limited, regular;
  const api = {
    get ratio() {
      return [1.5, 1.75, 2][step];
    },
    get profile() {
      return profile;
    },
    get reduced() {
      return limited || profile === "Smooth";
    },
    select(name) {
      profile = ["Smooth", "Sharp"].includes(name) ? name : "Auto";
      step = profile === "Sharp" ? 2 : profile === "Smooth" ? 0 : 1;
      limited = false;
      api.reset();
    },
    reset() {
      seconds = count = fast = slow = regular = 0;
    },
    tick(dt) {
      if (dt <= 0 || dt > 0.4) return false;
      seconds += dt;
      count++;
      if (Math.abs(dt - 1 / 30) < 0.004) regular++;
      if (seconds < 1.5) return false;
      const fps = count / seconds,
        paced = fps > 28.5 && fps < 31.5 && regular / count > 0.84;
      seconds = count = regular = 0;
      const before = api.reduced,
        was = step;
      fast = fps >= 58 ? fast + 1 : 0;
      slow = fps < 55 && !paced ? slow + 1 : 0;
      if (fps < 55) limited = true;
      if (fast >= 4) {
        if (limited) limited = false;
        else if (profile === "Auto") step = Math.min(2, step + 1);
        api.reset();
      } else if (slow >= 2 && profile === "Auto" && step > 0) {
        step--;
        api.reset();
      }
      return before !== api.reduced || was !== step;
    },
  };
  api.select(profile);
  return api;
}

export function frameStats() {
  const samples = new Float32Array(600);
  let n = 0;
  return {
    clear() {
      n = 0;
    },
    record(dt) {
      if (dt > 0 && Number.isFinite(dt))
        samples[n++ % samples.length] = dt * 1000;
    },
    report() {
      const a = samples.slice(0, n).sort();
      if (!a.length) return "";
      const total = a.reduce((v, x) => v + x, 0);
      return (
        ((1000 * a.length) / total).toFixed(1) +
        " FPS · " +
        a[Math.ceil(0.95 * a.length) - 1].toFixed(1) +
        " ms p95 · " +
        a.filter((t) => t > 20).length +
        "/" +
        a.length +
        " frames over 20 ms"
      );
    },
  };
}
