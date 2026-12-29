/* Docs data for fireworks (not bundled). */
module.exports = {
  title: "Fireworks",
  group: "Buttons & borders",
  summary: "Rockets that burst into sparks, on click, when scrolled to, or after an action finishes.",
  classes: [
    ["spark-fireworks", "The button or section."],
  ],
  options: [
    ["data-spark-trigger", "click", "click, view or done (after spark:done, e.g. from spark-hold)."],
    ["data-spark-shots", "5", "Number of rockets."],
    ["data-spark-colors", "", "Colors separated by |."],
  ],
  vars: [],
  events: [],
  examples: [
    { html: `<button class="btn tone-primary spark-fireworks">Celebrate</button>` },
  ],
};
