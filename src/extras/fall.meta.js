/* Docs data for fall (not bundled). */
module.exports = {
  title: "Falling tags",
  group: "Animations",
  summary: "Tags drop into a box and pile up when it scrolls into view.",
  classes: [
    ["spark-fall", "Container; each child is a tag."],
  ],
  options: [
    ["data-spark-height", "220", "Smallest height of the box."],
    ["data-spark-gap", "4", "Space between stacked tags."],
    ["data-spark-tilt", "6", "Largest random tilt in degrees."],
  ],
  vars: [],
  events: [],
  smokeRefresh: false, // the tags are placed when the box has a width
  examples: [
    { html: `<div class="spark-fall card"><span class="badge">Design</span><span class="badge">Code</span><span class="badge">Writing</span><span class="badge">Photography</span><span class="badge">Research</span><span class="badge">Strategy</span><span class="badge">Motion</span><span class="badge">Sound</span><span class="badge">Testing</span><span class="badge">Support</span><span class="badge">Branding</span><span class="badge">Data</span></div>` },
  ],
};
