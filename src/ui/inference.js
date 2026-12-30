import { pipeline, env, RawImage } from "@huggingface/transformers";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = new URL("./", self.location.href).href;
const status = (message) => self.postMessage({ message });
async function load(task, name, revision) {
  const phase = task === "object-detection" ? "object detector" : "depth model";
  status("Loading " + phase + "…");
  return pipeline(task, name, {
    device: "wasm",
    dtype: "q8",
    revision,
    progress_callback: (p) => {
      if (
        p.status === "progress" &&
        p.file.endsWith(".onnx") &&
        Number.isFinite(p.progress)
      )
        status("Loading " + phase + " · " + Math.round(p.progress) + "%");
    },
  });
}
self.onmessage = async ({ data }) => {
  const images = data.map(({ data, width, height }) =>
    new RawImage(data, width, height, 4).rgb(),
  );
  let selected = 0,
    boxes = [],
    depth = null;
  try {
    const detector = await load(
      "object-detection",
      "Xenova/yolos-tiny",
      "4c9a10a995f309a4183e74e0f5e9963418e7462d",
    );
    detector.processor.image_processor.size = {
      shortest_edge: 352,
      longest_edge: 608,
    };
    let best = -1;
    for (const [i, img] of images.entries()) {
      status("Recognizing objects · " + (i + 1) + " / " + images.length);
      const found = await detector(img, { threshold: 0.25, percentage: true });
      const score = found.reduce(
        (s, { label, score }) =>
          s +
          (/laptop|mouse|keyboard|book|cup|bottle|cell phone|remote|vase|clock|scissors|bowl/.test(
            label,
          )
            ? score
            : 0),
        0,
      );
      if (score > best) {
        selected = i;
        boxes = found;
        best = score;
      }
    }
    await detector.dispose();
  } catch (e) {
    self.postMessage({ warning: String(e) });
  }
  try {
    const model = await load(
      "depth-estimation",
      "onnx-community/depth-anything-v2-small",
      "4472b7362082ad9968fee890ca0f1e5aca36b93d",
    );
    model.processor.image_processor.size = { height: 252, width: 420 };
    status("Estimating surface depth…");
    depth = (await model(images[selected])).depth.data;
    await model.dispose();
  } catch (e) {
    self.postMessage({ warning: String(e) });
  }
  self.postMessage({ selected, boxes, depth });
};
