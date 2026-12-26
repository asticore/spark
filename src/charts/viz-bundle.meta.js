module.exports = {
  title: "Edge bundling",
  group: 'Visualisations',
  dataFormat: "Graph JSON: <code>{\"nodes\":[\"a.b.c\",…],\"links\":[{\"source\",\"target\"}]}</code>. Node ids are dot paths; parents are implied.\nNodes may be objects <code>{\"id\",\"label?\"}</code>. Leaves sit on a circle; links bend through their common ancestors.\nColour = first path segment. Links may only join existing ids. Up to 1 500 nodes and 4 000 links.\nPass it via <code>data-spark-data</code> or an inline <code>&lt;script type=\"application/json\"&gt;</code>.\nExample: <code>{\"nodes\":[\"a.x\",\"a.y\",\"b.z\"],\"links\":[{\"source\":\"a.x\",\"target\":\"b.z\"}]}</code>",
  summary: "Hierarchical edge bundling: a radial layout with links drawn as B-splines through shared ancestors. Hover or arrow to a node: outgoing links one color, incoming another.",
  classes: [["spark-viz-bundle", "Renders the edge bundling from your data."]],
  options: [
  ['data-spark-data', '', 'JSON (see data format).'],
  [
    'data-spark-beta',
    '0.85',
    'Bundling tension 0 (straight) – 1 (tight).'
  ],
  [
    'data-spark-label',
    'true',
    'Print leaf labels.'
  ],
  [
    'data-spark-height',
    '520',
    'Chart height in px.'
  ],
  [
    'data-spark-colors',
    'Shine tones',
    'Colors \'#f43f5e|#8b5cf6\'.'
  ],
  [
    'data-spark-tooltip / animate',
    'true',
    'Turn parts off.'
  ],
  [
    'data-spark-background',
    'false',
    'Decorative: fills the element behind its content.'
  ],
  [
    'data-spark-title',
    '',
    'Accessible name.'
  ]
],
  vars: [['--spark-chart-1 … 7', 'Shine tones', 'Palette (first color drives ramps).'], ['--sh-surface', '#fff', 'Ramp end color and outlines.']],
  events: [
    ['spark:select', 'Item clicked / Enter pressed. detail = { index, label, value, series }.'],
    ['spark:data (listen)', "Dispatch with new graph { nodes, links } as detail."],
  ],
  examples: [
    { html: "<div class=\"card p-6\">\n  <h3 class=\"m-0 mb-3\">Module dependencies</h3>\n  <div class=\"spark-viz-bundle\" data-spark-height=\"480\" data-spark-data='{\"nodes\":[\"app.ui.Button\",\"app.ui.Modal\",\"app.ui.Form\",\"app.ui.Table\",\"app.core.Store\",\"app.core.Router\",\"app.core.Http\",\"app.core.Cache\",\"lib.dom.Query\",\"lib.dom.Events\",\"lib.util.Dates\",\"lib.util.Strings\",\"lib.util.Math\",\"test.unit.Runner\",\"test.unit.Mock\",\"test.e2e.Browser\"],\"links\":[{\"source\":\"app.ui.Button\",\"target\":\"lib.dom.Query\"},{\"source\":\"app.ui.Modal\",\"target\":\"lib.dom.Events\"},{\"source\":\"app.ui.Form\",\"target\":\"app.core.Store\"},{\"source\":\"app.ui.Table\",\"target\":\"app.core.Store\"},{\"source\":\"app.core.Store\",\"target\":\"app.core.Cache\"},{\"source\":\"app.core.Router\",\"target\":\"app.ui.Form\"},{\"source\":\"app.core.Http\",\"target\":\"app.core.Cache\"},{\"source\":\"test.unit.Runner\",\"target\":\"app.core.Store\"},{\"source\":\"test.unit.Mock\",\"target\":\"app.core.Http\"},{\"source\":\"test.e2e.Browser\",\"target\":\"app.ui.Button\"},{\"source\":\"lib.util.Dates\",\"target\":\"lib.util.Math\"},{\"source\":\"lib.util.Strings\",\"target\":\"app.ui.Form\"},{\"source\":\"test.unit.Runner\",\"target\":\"lib.util.Dates\"},{\"source\":\"test.e2e.Browser\",\"target\":\"app.core.Router\"},{\"source\":\"lib.dom.Query\",\"target\":\"lib.dom.Events\"}]}'></div>\n</div>" },
    { html: "<div class=\"card p-8 spark-viz-bundle\" data-spark-background data-spark-height=\"0\" style=\"min-height:220px\" data-spark-data='{\"nodes\":[\"a.1\",\"a.2\",\"a.3\",\"b.1\",\"b.2\",\"b.3\",\"c.1\",\"c.2\"],\"links\":[{\"source\":\"a.1\",\"target\":\"b.2\"},{\"source\":\"a.3\",\"target\":\"c.1\"},{\"source\":\"b.1\",\"target\":\"c.2\"},{\"source\":\"b.3\",\"target\":\"a.2\"},{\"source\":\"c.1\",\"target\":\"a.1\"},{\"source\":\"a.2\",\"target\":\"c.2\"}]}'>\n  <h3 class=\"m-0\">Linked together</h3><p class=\"m-0\">Bundled links circling behind this card.</p>\n</div>", label: 'As a card background' },
  ],
};
