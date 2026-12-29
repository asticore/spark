/* Docs data for linked (not bundled). */
module.exports = {
  title: 'Linked words',
  group: 'Sections',
  summary: 'Point at a phrase and the matching part of the chart lights up, and the other way round. Works by mouse, touch and keyboard: a click or Enter keeps it lit, Escape clears it.',
  classes: [
    ['spark-linked', 'Container around the text and the chart.'],
    ['is-linked', 'On the words and keyed elements that are lit.'],
  ],
  options: [
    ['data-spark-link', '', 'On a word or phrase: the chart label or series it belongs to, or a data-spark-key.'],
    ['data-spark-key', '', 'On any element (a table row, a list item, a picture): the name it answers to.'],
    ['data-spark-target', '', 'Selector of a chart or block outside the container that should join in.'],
  ],
  vars: [],
  events: [
    ['spark:highlight', 'Send this to any chart to light up a label or series yourself: detail = "Email", or null to stop.'],
    ['spark:hover', 'Fired by charts (bubbles) when a value is pointed at. detail = { label, series, value }, or null.'],
  ],
  smokeRefresh: false, // the chart inside starts later than the feature
  examples: [
    { html: `<div class="spark-linked grid md:grid-cols-2 gap-6">
  <p class="text-lg">Most visits come from <span data-spark-link="Search">search</span>, but <span data-spark-link="Email">email</span> is close behind. <span data-spark-link="Ads">Ads</span> bring the fewest.</p>
  <div class="spark-chart-bar" data-spark-height="220" data-spark-labels="Search|Email|Social|Ads" data-spark-data="92,74,41,28" data-spark-title="Visits by source"></div>
</div>` },
    { html: `<div class="spark-linked stack gap-3">
  <p>Bring a <span data-spark-link="tent">tent</span> and a <span data-spark-link="stove">stove</span>. We have the rest.</p>
  <div class="cluster gap-2"><span class="badge" data-spark-key="tent">Tent, 2 people</span><span class="badge" data-spark-key="stove">Gas stove</span><span class="badge" data-spark-key="water">Water</span></div>
</div>` },
  ],
};
