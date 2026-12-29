/* Docs data for beams (not bundled). */
module.exports = {
  title: "Light beams",
  group: "Background",
  summary: "Thin beams of light falling behind a section, in CSS only.",
  classes: [
    ["spark-beams", "The section."],
  ],
  options: [
    ["data-spark-count", "7", "Number of beams."],
    ["data-spark-color", "", "Color; the theme color if empty."],
    ["data-spark-speed", "1", "Speed."],
  ],
  vars: [
    ["--spark-beams", "--sh-primary", "Color."],
  ],
  events: [],
  examples: [
    { html: `<div class="spark-beams card p-6" style="min-height:220px" data-spark-count="12"><h3>Beams</h3><p>Light falls behind the text.</p></div>` },
  ],
};
