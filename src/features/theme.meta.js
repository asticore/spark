/* Docs data for theme (not bundled). */
module.exports = {
  title: 'Theme switch',
  group: 'Page',
  summary: 'A light and dark switch where the new theme spreads out from the button. Sets data-theme on the page, as Shine expects, and remembers the choice. Browsers without View Transitions, and visitors with reduced motion, get a plain switch.',
  classes: [
    ['spark-theme', 'The button. Left empty, Spark adds a sun or moon and the label "Dark theme". aria-pressed is true while the page is dark.'],
    ['is-dark', 'On the button while the page is dark.'],
  ],
  options: [
    ['data-spark-remember', 'true', 'Keep the choice for the next visit (localStorage key spark-theme).'],
    ['data-spark-attr', 'data-theme', 'Attribute on <html> to set, for example data-bs-theme for Bootstrap.'],
    ['data-spark-duration', '600', 'Length of the spread, in ms.'],
  ],
  vars: [],
  events: [
    ['spark:theme', 'On document, after a switch. detail = { theme }, "light" or "dark".'],
  ],
  examples: [
    { html: `<div class="cluster gap-3"><button class="btn btn-outline spark-theme"></button><button class="btn spark-theme">Dark theme</button></div>` },
  ],
};
