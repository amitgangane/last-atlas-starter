# Last Atlas · Desk Division · V5.9

**[Play the finished game](https://last-atlas-v52-desk.vercel.app/v59/)** · [Open the prompt guide](docs/PROMPT.md) · [Release v5.9.0](https://github.com/amitgangane/last-atlas-starter/releases/tag/v5.9.0)

Build a 6v6 browser shooter around your desk. The public starter runs with a procedural demo desk and toy soldiers. The playable link shows the creator’s separate build with a photographed desk and animated characters. Those textures, character files and animation tracks are excluded here.

## Start with your own video

1. Record a slow sweep from above and both sides. Hide documents, screens and faces.
2. Attach your clip to a coding agent with video and local build support. Copy **section 1** of the [creator guide](docs/PROMPT.md). Review the map fit before gameplay.
3. For the ready-made starter, follow the local setup below. Try [your own desk](docs/DESK.md) or [bring a GLB soldier](docs/SOLDIER.md). Both are optional.

[Download the text guide](https://github.com/amitgangane/last-atlas-starter/releases/download/v5.9.0/Last-Atlas-Prompts.txt) · [Download the offline guide with copy buttons](https://github.com/amitgangane/last-atlas-starter/releases/download/v5.9.0/Last-Atlas-Prompts.html)

The guide includes a combined prompt, six original steps, 51 follow-ups and a trailer prompt. The archive includes experiments that were dropped. Historical requests to publish apply only to the original project.

## What changed in V5.9

- **See what hit you.** The skippable kill cam shows the attacker, weapon and damage. Stereo effects follow the camera.
- **Use cover.** Face an opponent near cover and stop moving. Aim or fire to peek when there is room. The simulation checks the path from the muzzle.
- **Tune performance.** On touch devices, Pause → Display → Graphics offers Auto, Smooth and Sharp. Pause during play for frame timing and render resolution. Auto aims for 60 FPS. Results depend on the device.
- **Reduce rendering work.** The renderer batches soldier shadows, reuses particles and simplifies small details on touch devices.

## [Try the automatic map maker](https://last-atlas-v52-desk.vercel.app/ai/scan.html)

Choose a short overhead video, check the cover preview and tap **Play my map**. No corner selection or code required. Local builds include [scan.html](http://localhost:8080/scan.html). The default index opens the demo.

The hosted scanner is a separate prototype. The beta runs object detection and relative depth estimation in your browser, projects photo textures onto surfaces and falls back to simple color regions when needed. It works best with distinct objects on a plain desk. [Filming tips and limitations](docs/DESK.md).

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
