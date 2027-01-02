// Transform map coordinates into listener space. Web Audio faces negative Z.
export function relative(p, ear, heading) {
  const x = p.x - ear.x,
    y = p.y - ear.y,
    c = Math.cos(heading),
    s = Math.sin(heading);
  const length = Math.max(1, Math.hypot(x, y));
  return {
    right: (-x * c + y * s) / length,
    forward: (x * s + y * c) / length,
  };
}
export function spatial(ac, source, where, occluded, k, detail) {
  let tail = source;
  const { right, forward } = where;
  const behind = Math.max(0, -forward);
  if (k > 0.18 || occluded || behind > 0.05) {
    const tone = ac.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value =
      (occluded ? 1380 : Math.max(2100, 14800 - 12200 * k)) *
      (1 - 0.48 * behind);
    tone.Q.value = 0.52;
    tail.connect(tone);
    tail = tone;
  }
  if (detail && ac.createPanner) {
    const pan = ac.createPanner();
    pan.panningModel = "HRTF";
    pan.rolloffFactor = 0;
    if (pan.positionX) {
      pan.positionX.value = right;
      pan.positionY.value = 0;
      pan.positionZ.value = -forward;
    } else pan.setPosition(right, 0, -forward);
    tail.connect(pan);
    tail = pan;
  } else if (ac.createStereoPanner) {
    const pan = ac.createStereoPanner();
    pan.pan.value = 0.92 * right;
    tail.connect(pan);
    tail = pan;
  }
  return tail;
}
export function makeStep(ac) {
  const rate = ac.sampleRate,
    b = ac.createBuffer(1, Math.ceil(rate * 0.14), rate),
    data = b.getChannelData(0);
  let thump = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      n = Math.random() * 2 - 1;
    thump = 0.84 * thump + 0.16 * n;
    data[i] =
      Math.min(1, t * 900) *
      (0.37 * Math.sin(2 * Math.PI * (146 - 270 * t) * t) * Math.exp(-32 * t) +
        thump * 0.94 * Math.exp(-27 * t) +
        n * 0.18 * Math.exp(-140 * Math.abs(t - 0.032)));
  }
  return b;
}
