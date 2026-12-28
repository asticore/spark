/* Docs data for story (not bundled). */
module.exports = {
  title: 'Scroll story',
  group: 'Scroll',
  summary: 'A chart or picture stays in place while text steps scroll past, and changes with every step. Drives any Spark chart, or swaps between several pictures. On phones the chart stays at the top. Without JavaScript it is a chart followed by plain text.',
  classes: [
    ['spark-story', 'Container.'],
    ['spark-story__stage', 'The part that stays in place: one chart, or several children that are shown one per step.'],
    ['spark-story__steps', 'Holds the steps. Each child is one step.'],
    ['is-active', 'On the current step (and the current child of the stage).'],
  ],
  options: [
    ['data-spark-at', '0.6', 'Where on the screen a step becomes current: 0 = top, 1 = bottom.'],
    ['data-spark-data', '', 'On a step: the chart data for this step, in the same format as on the chart.'],
    ['data-spark-labels', '', 'On a step: new labels, if they change.'],
    ['data-spark-focus', '', 'On a step: the chart label or series to light up.'],
  ],
  vars: [
    ['--spark-story-top', '0px', 'Space above the stage, for a sticky header.'],
    ['--spark-story-step', '55vh', 'Smallest height of a step.'],
    ['--spark-story-bg', '--sh-bg', 'Background behind the stage.'],
  ],
  events: [
    ['spark:step', 'A step became current (bubbles). detail = { index }. The container also has data-spark-step (from 1), for your own CSS.'],
  ],
  smokeRefresh: false, // the chart inside starts later than the feature
  examples: [
    { html: `<div class="spark-story">
  <div class="spark-story__stage"><div class="spark-chart-bar" data-spark-labels="Jan|Feb|Mar|Apr|May" data-spark-data="30,32,31,35,34" data-spark-max="80" data-spark-title="Orders per month"></div></div>
  <div class="spark-story__steps">
    <div data-spark-data="30,32,31,35,34"><h3>A flat year</h3><p>Orders hardly moved from month to month.</p></div>
    <div data-spark-data="30,32,62,35,34" data-spark-focus="Mar"><h3>The March sale</h3><p>It doubled orders, but only for a month.</p></div>
    <div data-spark-data="30,32,62,71,80" data-spark-focus="May"><h3>People stayed</h3><p>With free returns, May became the best month yet.</p></div>
  </div>
</div>` },
  ],
};
