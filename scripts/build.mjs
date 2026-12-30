import { build } from "esbuild";
import {
  readFileSync as read,
  existsSync,
  cpSync,
  writeFileSync,
} from "node:fs";
const file = (p) => read(p, "utf8");
const local = (p) => existsSync("local/" + p);
const desk = local("desk.jpg");
if (desk !== local("layout.json"))
  throw Error("Provide both local/desk.jpg and local/layout.json");
const layout = desk ? JSON.parse(file("local/layout.json")) : null;
if (
  desk &&
  (!Array.isArray(layout.objects) ||
    layout.objects.some(
      (row) =>
        !Array.isArray(row) ||
        row.length !== 7 ||
        typeof row[0] !== "string" ||
        !row.slice(1).every(Number.isFinite) ||
        Math.min(...row.slice(3, 6)) <= 0,
    ))
)
  throw Error("Invalid layout. See docs/DESK.md");
const data = (p, type) =>
  local(p)
    ? "data:" + type + ";base64," + read("local/" + p).toString("base64")
    : "";
const result = await build({
  entryPoints: ["src/game/game.js"],
  bundle: true,
  minify: true,
  write: false,
  define: {
    CUSTOM_LAYOUT: JSON.stringify(layout),
    DESK_IMAGE: JSON.stringify(data("desk.jpg", "image/jpeg")),
    SOLDIER_FILE: JSON.stringify(data("soldier.glb", "model/gltf-binary")),
  },
});
const doc =
  file("src/ui/game.page") +
  result.outputFiles[0].text +
  "</script></body></html>";
cpSync("public", "dist", { recursive: true });
writeFileSync(
  "dist/index.html",
  file("src/ui/shell.html").replace("GAME_DOCUMENT", () =>
    JSON.stringify(doc).replaceAll("<", "\\u003c"),
  ),
);
console.log(
  "Built dist/index.html",
  desk ? "custom desk" : "demo desk",
  local("soldier.glb") ? "custom soldier" : "toy soldier",
);
const scanner = await build({
  entryPoints: ["src/ui/scanner.js"],
  bundle: true,
  minify: true,
  write: false,
});
writeFileSync(
  "dist/scan.html",
  file("dist/index.html").replace(
    "<body>",
    () =>
      "<body>" +
      file("src/ui/scanner.html") +
      "<script>" +
      scanner.outputFiles[0].text +
      "</script>",
  ),
);
await build({
  entryPoints: ["src/ui/inference.js"],
  outfile: "dist/inference.js",
  bundle: true,
  format: "esm",
  minify: true,
});
for (const ext of ["wasm", "mjs"]) {
  const f = "ort-wasm-simd-threaded.jsep." + ext;
  cpSync("node_modules/onnxruntime-web/dist/" + f, "dist/" + f);
}
