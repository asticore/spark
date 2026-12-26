module.exports = {
  title: 'Download as image',
  group: 'Charts',
  summary: 'Add data-spark-download to any chart, diagram or visualisation for a button that saves it as a PNG (twice the size on screen, so it stays sharp) or an SVG. The picture has the colors, legend and background you see, in light or dark.',
  classes: [['spark-chart-download__btn', 'Injected button, placed under the chart.']],
  options: [
    ['data-spark-download', '', 'Adds the button. Give it a CSS selector ("#save") to use a button of your own instead.'],
    ['data-spark-download-type', 'png', 'png or svg.'],
    ['data-spark-download-name', '(title)', 'File name without the extension. Otherwise the title, aria-label or heading of the chart, or "chart".'],
  ],
  events: [['spark:download', 'The image is ready (bubbles). detail = { blob, name }. Call preventDefault() to do something else with it, such as uploading it.']],
  examples: [
    { html: `<div class="card p-6">
  <h3 class="m-0 mb-3">Visitors</h3>
  <div class="spark-chart-line" data-spark-download data-spark-title="Visitors per day" data-spark-area data-spark-data="120,180,150,240,210,320,290|80,110,140,130,190,200,260" data-spark-names="Web|Mobile" data-spark-labels="Mon|Tue|Wed|Thu|Fri|Sat|Sun"></div>
</div>` },
    { html: `<div class="card p-6">
  <div class="flex items-center justify-between mb-3"><h3 class="m-0">Signup flow</h3><button type="button" class="btn btn-sm btn-outline" id="save-flow">Save as SVG</button></div>
  <ul class="spark-diagram-tree" data-spark-download="#save-flow" data-spark-download-type="svg" data-spark-download-name="signup-flow"><li>Home<ul><li>Plans<ul><li>Pay</li></ul></li><li>Docs</li><li>Blog</li></ul></li></ul>
</div>`, label: 'Your own button, saving a diagram as SVG' },
  ],
};
