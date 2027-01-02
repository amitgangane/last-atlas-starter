export function displayControls(dialog, graphics) {
  const get = (id) => document.getElementById(id);
  let manual = false,
    turned = false,
    full = false;
  window.displayState = (m, t, f) => {
    manual = m;
    turned = t;
    full = f;
    window.dispatchEvent(new Event("atlaslayout"));
    get("rotate").textContent = manual ? "Auto rotate" : "Landscape";
    get("fill").textContent =
      document.fullscreenElement || parent.document.fullscreenElement
        ? "Exit full screen"
        : full
          ? "App mode"
          : "Full screen";
    get("fill").hidden = !!full && !parent.document.fullscreenElement;
  };
  function help(back) {
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const how = ios
      ? "In Safari, tap Share → Add to Home Screen. Turn on Open as Web App if shown, tap Add, then launch Last Atlas from its icon."
      : "Open this link in your browser and use its Install app or Add to Home Screen option if available.";
    dialog(
      "Play full screen",
      "<p>" +
        how +
        "</p><p>Turn your phone sideways. If rotation is locked, select Landscape and hold the top of your phone to the left.</p>",
      [["Got it", back]],
      "Display",
    );
  }
  const flip = () => parent.flipAtlas?.();
  async function fill(back) {
    if (await parent.fillAtlas?.()) back();
    else help(back);
  }
  get("rotate").onclick = flip;
  get("fill").onclick = () => fill(() => {});
  function settings(back) {
    dialog(
      "Graphics",
      "<p>Auto targets 60 FPS and trims effects first. Smooth uses 1.5× with fewer effects. Sharp targets 2×. Screen size limits apply.</p>",
      ["Auto", "Smooth", "Sharp"]
        .map((name) => [
          (graphics.profile === name ? "✓ " : "") + name,
          () => {
            graphics.choose(name);
            back();
          },
        ])
        .concat([["Back", back]]),
      "Resolution",
    );
  }
  return (back) =>
    dialog(
      "Display",
      "<p>" +
        (turned
          ? "Landscape is on. Hold the top of your phone to the left."
          : "Turn your phone sideways or select Landscape to rotate a locked portrait screen.") +
        "</p>",
      [
        [
          manual ? "Auto rotate" : "Landscape",
          () => {
            flip();
            back();
          },
        ],
        ...(!full || parent.document.fullscreenElement
          ? [[full ? "Exit full screen" : "Full screen", () => fill(back)]]
          : []),
        ...(navigator.maxTouchPoints
          ? [[graphics.profile + " · Graphics", () => settings(back)]]
          : []),
        ["Back", back],
      ],
      "Last Atlas",
    );
}
