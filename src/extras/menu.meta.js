/* Docs data for menu (not bundled). */
module.exports = {
  title: "Full-screen menu",
  group: "Page",
  summary: "A menu that covers the screen, opening in a circle from its button (or sliding down), with items arriving one by one. A native modal dialog, so focus and Escape work.",
  classes: [
    ["spark-menu", "A <dialog>. Open it with a button that has data-spark-open=\"its id\"."],
  ],
  options: [
    ["data-spark-type", "circle", "circle or slide."],
    ["data-spark-duration", "500", "Opening time in ms."],
  ],
  vars: [
    ["--spark-menu-bg", "--sh-bg", "Background."],
    ["--spark-menu-color", "--sh-text", "Text color."],
    ["--spark-menu-size", "1.75rem", "Size of the items."],
  ],
  events: [],
  examples: [
    { html: `<button class="btn btn-outline" data-spark-open="demo-menu">Menu</button><dialog class="spark-menu" id="demo-menu"><a href="#menu">Home</a><a href="#menu">Work</a><a href="#menu">About</a><a href="#menu">Contact</a></dialog>` },
  ],
};
