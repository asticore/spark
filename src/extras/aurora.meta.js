/* Docs data for aurora (not bundled). */
module.exports = {
  title: "Aurora background",
  group: "Background",
  summary: "Soft bands of color drifting behind a section, in CSS only.",
  classes: [
    ["spark-aurora", "The section."],
  ],
  options: [
    ["data-spark-colors", "#22d3ee|#818cf8|#34d399", "Colors."],
    ["data-spark-opacity", "0.45", "Strength."],
    ["data-spark-speed", "1", "Speed."],
  ],
  vars: [],
  events: [],
  examples: [
    { html: `<div class="spark-aurora card p-6" style="min-height:220px"><h3>Aurora</h3><p>Color drifts behind the text.</p></div>` },
  ],
};
