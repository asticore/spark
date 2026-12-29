/* Docs data for bgshift (not bundled). */
module.exports = {
  title: "Background shift",
  group: "Scroll",
  summary: "The background color changes as each section scrolls into view.",
  classes: [
    ["spark-bgshift", "Container of the sections."],
    ["is-active", "The section setting the color."],
  ],
  options: [
    ["data-spark-bg", "", "On a section: its background color."],
    ["data-spark-color", "", "On a section: its text color."],
    ["data-spark-at", "0.5", "Where on the screen a section takes over."],
    ["data-spark-duration", "600", "Fade time in ms."],
  ],
  vars: [],
  events: [],
  examples: [
    { html: `<div class="spark-bgshift"><section class="p-6" style="min-height:240px" data-spark-bg="#fef3c7" data-spark-color="#451a03"><h3>Morning</h3></section><section class="p-6" style="min-height:240px" data-spark-bg="#bae6fd" data-spark-color="#082f49"><h3>Noon</h3></section><section class="p-6" style="min-height:240px" data-spark-bg="#1e1b4b" data-spark-color="#e0e7ff"><h3>Night</h3></section></div>` },
  ],
};
