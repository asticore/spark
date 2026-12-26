module.exports = {
  title: 'Target lines and notes',
  group: 'Charts',
  summary: 'Mark a goal on a chart ("goal: 500") and pin short notes to the points they explain. Works on bar, line, combo, scatter, candlestick, box, waterfall and histogram charts. The axis always includes the goals, labels move out of each other\'s way, and both are read out to screen readers.',
  classes: [
    ['spark-chart__goal', 'Injected target line.'],
    ['spark-chart__over', 'Injected layer that holds the lines, labels and notes.'],
  ],
  options: [
    ['data-spark-goals', '', 'Target lines: "500:Goal|300:Last year", or only numbers: "500|300". They use the value axis: the left one on a combo chart, the horizontal one on sideways bars and histograms, and percent on a chart with data-spark-normalize.'],
    ['data-spark-notes', '', 'Notes: "Wed:New advert|Sun:Sale". The part before the colon is a label of the chart (on a scatter plot, the label of a point). The note is also in the tooltip.'],
  ],
  vars: [['--spark-chart-goal', 'text color', 'Color of the target lines.']],
  examples: [
    { html: `<div class="card p-6">
  <h3 class="m-0 mb-3">Signups this week</h3>
  <div class="spark-chart-line" data-spark-area data-spark-data="120,180,150,240,410,320,290" data-spark-labels="Mon|Tue|Wed|Thu|Fri|Sat|Sun" data-spark-names="Signups" data-spark-goals="350:Goal" data-spark-notes="Thu:New advert|Fri:Featured in the press"></div>
</div>` },
    { html: `<div class="grid md:grid-cols-2 gap-4">
  <div class="card p-6"><div class="spark-chart-bar" data-spark-data="42,55,61,48" data-spark-labels="Q1|Q2|Q3|Q4" data-spark-prefix="$" data-spark-suffix="k" data-spark-values data-spark-goals="70:Goal|50:Last year" data-spark-notes="Q3:Best quarter so far" data-spark-title="Sales per quarter"></div></div>
  <div class="card p-6"><div class="spark-chart-bar" data-spark-horizontal data-spark-data="42,55,30,18" data-spark-labels="North|South|East|West" data-spark-goals="40:Target" data-spark-notes="West:Opened in May" data-spark-title="Sales per region"></div></div>
</div>`, label: 'Two targets with notes, and a target on sideways bars' },
  ],
};
