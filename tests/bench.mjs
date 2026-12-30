import { Round, modes } from "../src/game/sim.mjs";
let count = +process.argv[2] || 10;
for (let m = 0; m < 4; m++) {
  let win = 0,
    time = 0,
    rounds = 0,
    k = [0, 0],
    score = [0, 0],
    sides = [0, 0],
    n = [0, 0];
  for (let i = 0; i < count; i++) {
    let wins = [0, 0];
    for (let j = 0; j < 3; j++) {
      let r = new Round(m, 1, 501 + i * 317 + j * 17, (j + i) % 2);
      while (r.winner < 0) r.tick(1 / 30);
      time += r.time;
      rounds++;
      wins[r.winner]++;
      sides[r.flip] += 1 - r.winner;
      n[r.flip]++;
      for (let t = 0; t < 2; t++) {
        k[t] += r.kills[t];
        score[t] += r.score[t];
      }
      if (wins[r.winner] === 2) {
        win += 1 - r.winner;
        break;
      }
    }
  }
  console.log(modes[m], {
    win,
    count,
    seconds: time / count,
    rounds,
    k,
    score,
    sides,
    n,
  });
}
