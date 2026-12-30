import demo from "../../assets/layout.mjs";
export const custom = typeof CUSTOM_LAYOUT !== "undefined" && CUSTOM_LAYOUT;
export default custom || demo;
