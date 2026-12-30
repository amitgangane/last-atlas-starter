import demo from "../../assets/layout.mjs";
export const custom =
  (typeof window !== "undefined" &&
    window.frameElement?.id === "field" &&
    window.parent.atlasScan) ||
  (typeof CUSTOM_LAYOUT !== "undefined" && CUSTOM_LAYOUT);
export default custom || demo;
