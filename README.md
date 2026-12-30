# Last Atlas · Desk Division

**[Play Last Atlas in your browser](https://last-atlas-v52-desk.vercel.app/multiview/)**

The live game features the reconstructed desk and animated soldiers. This starter includes toy soldiers so you can build your own version without the original assets.

Turn a desk into a miniature 6v6 browser shooter. Switch between third person and overhead, or build a version with your own desk footage and character.

## [Try the automatic map maker](https://last-atlas-v52-desk.vercel.app/ai/scan.html)

Choose a short overhead video, check the cover preview and tap **Play my map**. No corner selection or code required. Local builds include [scan.html](http://localhost:8080/scan.html). The default index opens the demo.

The beta runs object detection and relative depth estimation in your browser, projects photo textures onto surfaces and falls back to simple color regions when needed. It works best with distinct objects on a plain desk. [Filming tips and limitations](docs/DESK.md).

## Play locally

Install Node.js 22+, npm and Python 3. In a terminal run

```sh
git clone https://github.com/amitgangane/last-atlas-starter.git
cd last-atlas-starter
npm ci
npm start
```

Open [localhost:8080](http://localhost:8080). Press Deploy. Move with WASD, aim with the mouse and click to fire. Use V to switch views. On Windows use Python 3 with the python3 command available, or run `npm run build` and `py -m http.server 8080 --bind 127.0.0.1 --directory dist`.

## Make it yours

1. [Film your desk and place cover](docs/DESK.md). Use one video frame and four corners to create a top-down texture. Mark objects manually.
2. [Bring your own GLB soldier](docs/SOLDIER.md). A procedural toy soldier works by default.
3. Run `npm start` again after changes. See the [player guide](docs/GUIDE.md) for controls and modes.

Prefer to build from a video with a coding agent? Use the [full creator prompt](docs/PROMPT.md). It describes a more ambitious reconstruction process than the local frame tool.

## Project map

| Directory | Purpose |
|---|---|
| src/game | Game loop, input, AI, rules, layout selection |
| src/render | Scene, characters, damage effects, adaptive graphics |
| src/ui | Page, mobile shell, squad orders and display settings |
| assets | Demo geometry data and game audio |
| public | App icon, manifest and credits |
| scripts | Build and local video processing |
| tests | Simulation, rendering scale, benchmarks and touch checks |
| docs | Player guide, creator prompt and customization instructions |
| local | Your optional inputs, ignored by Git |
| dist | Generated static site, ignored by Git |

## Test and share

Run `npm test` for the default simulation and graphics checks and `npm run benchmark` for demo bot matches. These Node tests use the demo layout. To test your actual build, run `npm run build`, install Chrome and Python Playwright, then run `python3 tests/verify.py`. It exercises touch controls in Chrome emulation. Check performance on your own device too.

For phone play, deploy only the contents of dist to an HTTPS static host. The build embeds your chosen model and desk image. Review both before sharing. Keep source videos private. See [credits](public/Credits.txt). The private soldier, motion tracks and original desk imagery are excluded.
