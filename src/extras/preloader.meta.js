/* Docs data for preloader (not bundled). */
module.exports = {
  title: "Intro loading screen",
  group: "Page",
  summary: "A loading screen with your logo that lifts away once the page has loaded, with an optional percentage. Stays hidden without JavaScript and is skipped with reduced motion.",
  classes: [
    ["spark-preloader", "The loading screen: first thing in <body>."],
  ],
  options: [
    ["data-spark-type", "curtain", "curtain or fade."],
    ["data-spark-min", "600", "Shortest time on screen, in ms."],
    ["data-spark-max", "8000", "Longest wait, even if the page has not finished loading."],
    ["data-spark-count", "false", "Show a percentage."],
    ["data-spark-once", "false", "Only the first visit in a browser tab."],
  ],
  vars: [
    ["--spark-preloader-bg", "--sh-bg", "Background."],
  ],
  events: [
    ["spark:done", "The page is uncovered."],
  ],
  smoke: false, // covers the whole page
  examples: [
    { html: `<div class="spark-preloader" data-spark-count="true" data-spark-once="true"><strong>Acme</strong></div>` },
  ],
};
