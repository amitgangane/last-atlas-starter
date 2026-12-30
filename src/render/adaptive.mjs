// Steady 30 Hz display pacing on an iPhone need not mean GPU overload.
export function mobileScale(profile = "Auto") {
  const levels = [1.1, 1.25, 1.5, 1.75, 2];
  let step, seconds, count, fast, slow, steady, limited, regular;
  const api = {
    get ratio() {
      return levels[step];
    },
    get profile() {
      return profile;
    },
    get reduced() {
      return limited || step <= 1 || profile === "Smooth";
    },
    select(name) {
      profile = ["Smooth", "Sharp"].includes(name) ? name : "Auto";
      step = profile === "Sharp" ? 4 : profile === "Smooth" ? 1 : 2;
      limited = false;
      api.reset();
    },
    reset() {
      seconds = count = fast = slow = steady = regular = 0;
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
      const max = profile === "Smooth" ? 1 : 4,
        min = profile === "Sharp" ? 2 : 0;
      fast = fps >= 56 ? fast + 1 : 0;
      steady = paced ? steady + 1 : 0;
      slow = fps < 47 && !paced ? slow + 1 : 0;
      if (fps < 47) limited = true;
      if (fast >= 3) {
        limited = false;
        step = Math.min(max, step + 1);
        api.reset();
      } else if (steady >= 2 && step < Math.min(max, 2)) {
        step++;
        api.reset();
      } else if ((slow >= 2 || fps < 27) && step > min) {
        step--;
        api.reset();
      }
      return before !== api.reduced || was !== step;
    },
  };
  api.select(profile);
  return api;
}
