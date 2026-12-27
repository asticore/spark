/* Docs data for pause (not bundled). */
module.exports = {
  title: 'Pause button',
  group: 'Page',
  summary: 'One button that stops and restarts all repeating movement on the page: marquees, typed text, feeds, carousels, backgrounds, videos that play by themselves. Accessibility rules (WCAG 2.2.2) ask for this when something moves for more than 5 seconds. Entrances, counters and hover effects still work.',
  classes: [
    ['spark-pause', 'The button. Left empty, Spark adds an icon and the label "Pause animations" / "Play animations". With your own text, it carries aria-pressed. Hidden for visitors who already asked for reduced motion.'],
    ['is-paused', 'On the button while the page is paused. <html> then has data-spark-paused, for your own CSS.'],
  ],
  options: [
    ['data-spark-remember', 'true', 'Keep the choice on other pages while the browser tab is open.'],
  ],
  vars: [],
  events: [
    ['spark:pause', 'On document, when the page is paused or resumed. detail = { paused }.'],
    ['Spark.pause()', 'The same from JS. Spark.pause(false) resumes.'],
  ],
  examples: [
    { html: `<div class="stack">
  <button class="btn btn-outline spark-pause"></button>
  <div class="spark-marquee"><span>Design</span><span>Build</span><span>Launch</span><span>Repeat</span></div>
  <p class="m-0">We make <span class="spark-typed" data-spark-words="websites|apps|brands">websites</span></p>
</div>` },
  ],
};
