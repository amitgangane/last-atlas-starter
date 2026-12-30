# From a phone video to a desk map

Record a slow sweep in even light. Include a steady overhead view showing all four corners. For best results start with an empty surface, then record your objects in place for reference. Hide documents, screens, faces and reflections. Keep the video outside the repository.

## Classic scanner

Visit [Map Maker](https://last-atlas-v52-desk.vercel.app/maker/scan.html) or open /scan.html on your development server. Record 5–10 seconds straight down with the desk surface filling the frame. Leave gaps around objects and between them. Tap Choose video and pick a clip your browser can decode. Try H.264 MP4 if decoding fails.

The scanner checks ten small frames. It estimates the most common surface color, groups connected regions by contrast and saturation, and fits rotated boxes to them. It chooses a frame and reserves clear zones for players. Gold outlines indicate taller cover and white outlines indicate lower obstacles. Tap Play my map, choose a mode and tap Deploy. Reload to start over.

All scanning runs in your browser. The map uses estimated colors and dimensions. The scanner sends no footage to a server and saves no map after reload. It does not classify object names or measure depth. Busy patterns, shadows, off-angle shots and touching objects can cause extra or missing boxes. For more precise placement and an actual photo texture, use the manual workflow below.

## Manual workflow · Get a frame

From the project root install Python 3, NumPy and OpenCV in a virtual environment. For example on macOS or Linux run

```sh
python3 -m venv local/venv
source local/venv/bin/activate
python -m pip install numpy opencv-python
python scripts/desk.py "/path/to/desk.mp4" --seconds 2
```

On Windows use `py -m venv local/venv` and activate with `local/venv/Scripts/Activate.ps1` in PowerShell. The preview is local/preview.jpg. If your clip cannot decode, try an H.264 MP4 export.

## Flatten the desk

Read pixel coordinates in an image editor. Use top left, top right, bottom right and bottom left in order. Replace these example numbers with your own.

```sh
python scripts/desk.py "/path/to/desk.mp4" --seconds 2 --corners 110 75 1780 95 1860 990 50 980
```

Inspect local/desk.jpg. It covers 1160 × 730 pixels. Edit out any private information and object silhouettes before building. This step warps one plane. It cannot recover hidden surfaces or remove objects automatically. Repeat with a different timestamp if blurry. Running the tool again replaces the JPG but preserves the layout.

## Add solid cover

Edit local/layout.json. Each row holds a label, center X, center Y, width, depth, height and clockwise rotation in degrees. Measure the footprint on the flattened image. Subtract 20 from the center pixel X and 60 from Y to get game coordinates. Use the same scale for height. A standing soldier is about 50 units tall.

```json
{
  "objects": [
    ["book", 560, 240, 150, 98, 20, 15],
    ["cup", 810, 390, 85, 85, 105, 0]
  ]
}
```

These props render as rounded boxes and supply collision and cover. A book centered at pixel (580, 300) appears at (560, 240). Keep paths open around both bases near (66, 390) and (1055, 390). Check the existing barrel, flag and tank positions in play. Those gameplay locations stay fixed.

Run `npm start`. Inspect Squad and the overhead view, walk each route and shoot across cover. Stop the server, adjust sizes, rebuild and reload as needed. Move both desk.jpg and layout.json outside local and rebuild to restore the demo. Never commit private inputs or publish an unreviewed build.

## AI scan

Open [AI scan](https://last-atlas-v52-desk.vercel.app/ai/scan.html) over HTTPS or run scan.html on localhost. Use Wi-Fi for the first scan. The browser downloads a WebAssembly runtime and two quantized models from pinned Hugging Face revisions. Video frames stay in memory on your device. The worker processes three samples with YOLOS Tiny, estimates relative depth on one frame with Depth Anything V2 Small and closes before gameplay. The scanner rejects overlapping detections, estimates elevation against neighboring pixels and projects image patches onto meshes. The corners of collision volumes remain approximate.

The scan uses a single view for geometry. Hidden areas, scale and object heights are estimates. Unrecognized objects may remain flat in the texture. Cover sensitive information before recording. The automatic mask can miss screens, faces and text. Scans are temporary. If AI loading or recognition fails, the simpler color scanner runs instead.

- [YOLOS Tiny browser weights](https://huggingface.co/Xenova/yolos-tiny)
- [Depth Anything V2 Small browser weights](https://huggingface.co/onnx-community/depth-anything-v2-small)

When deploying, serve the entire dist folder, including inference.js and the ONNX Runtime .mjs and .wasm files. Keep the worker and runtime on the same origin. The ready-to-play personal scan is separate from the repository.
