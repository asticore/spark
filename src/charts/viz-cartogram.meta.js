module.exports = {
  title: "Dorling cartogram",
  group: 'Visualisations',
  dataFormat: "Regions: <code>[{\"id\",\"label\",\"value\",\"x\",\"y\",\"group?\"}]</code> or <code>{\"regions\":[…]}</code> (up to 400).\n<code>x</code>/<code>y</code> = approximate centroid on any scale (y grows downward: use −latitude). Circle area = <code>value</code>.\nCircles are pushed apart until none overlap. Colour = <code>group</code>, else shade by value.\nExample: <code>[{\"id\":\"fr\",\"label\":\"France\",\"value\":68,\"x\":2,\"y\":-46},{\"id\":\"de\",\"label\":\"Germany\",\"value\":83,\"x\":10,\"y\":-51}]</code>",
  summary: "Dorling cartogram: one circle per region sized by value, placed near its centroid and relaxed so nothing overlaps. Labels appear where they fit.",
  classes: [["spark-viz-cartogram", "Renders the dorling cartogram from your data."]],
  options: [
  ['data-spark-data', '', 'JSON (see data format).'],
  [
    'data-spark-label',
    'true',
    'Print labels inside circles that fit them.'
  ],
  [
    'data-spark-padding',
    '1.5',
    'Gap between circles in px.'
  ],
  [
    'data-spark-height',
    '380',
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
    ['spark:data (listen)', "Dispatch with a new regions array (or {regions}) as detail."],
  ],
  examples: [
    { html: "<div class=\"card p-6\">\n  <h3 class=\"m-0 mb-3\">Population of Europe</h3>\n  <div class=\"spark-viz-cartogram\" data-spark-height=\"420\" data-spark-suffix=\" m\" data-spark-data='[{\"id\":\"de\",\"label\":\"Germany\",\"value\":83,\"x\":10,\"y\":-51,\"group\":\"W\"},{\"id\":\"fr\",\"label\":\"France\",\"value\":68,\"x\":2,\"y\":-46,\"group\":\"W\"},{\"id\":\"gb\",\"label\":\"UK\",\"value\":67,\"x\":-2,\"y\":-54,\"group\":\"W\"},{\"id\":\"it\",\"label\":\"Italy\",\"value\":59,\"x\":12,\"y\":-42,\"group\":\"S\"},{\"id\":\"es\",\"label\":\"Spain\",\"value\":47,\"x\":-4,\"y\":-40,\"group\":\"S\"},{\"id\":\"pl\",\"label\":\"Poland\",\"value\":38,\"x\":19,\"y\":-52,\"group\":\"E\"},{\"id\":\"ro\",\"label\":\"Romania\",\"value\":19,\"x\":25,\"y\":-46,\"group\":\"E\"},{\"id\":\"nl\",\"label\":\"Netherlands\",\"value\":17,\"x\":5,\"y\":-52,\"group\":\"W\"},{\"id\":\"gr\",\"label\":\"Greece\",\"value\":10,\"x\":22,\"y\":-39,\"group\":\"S\"},{\"id\":\"pt\",\"label\":\"Portugal\",\"value\":10,\"x\":-8,\"y\":-39,\"group\":\"S\"},{\"id\":\"se\",\"label\":\"Sweden\",\"value\":10,\"x\":15,\"y\":-62,\"group\":\"N\"},{\"id\":\"at\",\"label\":\"Austria\",\"value\":9,\"x\":14,\"y\":-47,\"group\":\"W\"},{\"id\":\"cz\",\"label\":\"Czechia\",\"value\":10,\"x\":15,\"y\":-50,\"group\":\"E\"},{\"id\":\"hu\",\"label\":\"Hungary\",\"value\":10,\"x\":19,\"y\":-47,\"group\":\"E\"},{\"id\":\"no\",\"label\":\"Norway\",\"value\":5,\"x\":9,\"y\":-61,\"group\":\"N\"},{\"id\":\"dk\",\"label\":\"Denmark\",\"value\":6,\"x\":10,\"y\":-56,\"group\":\"N\"},{\"id\":\"fi\",\"label\":\"Finland\",\"value\":5.5,\"x\":26,\"y\":-64,\"group\":\"N\"},{\"id\":\"ie\",\"label\":\"Ireland\",\"value\":5,\"x\":-8,\"y\":-53,\"group\":\"W\"}]'></div>\n</div>" },
    { html: "<div class=\"card p-8 spark-viz-cartogram\" data-spark-background data-spark-height=\"0\" style=\"min-height:200px\" data-spark-data='[{\"id\":\"de\",\"label\":\"Germany\",\"value\":83,\"x\":10,\"y\":-51},{\"id\":\"fr\",\"label\":\"France\",\"value\":68,\"x\":2,\"y\":-46},{\"id\":\"gb\",\"label\":\"UK\",\"value\":67,\"x\":-2,\"y\":-54},{\"id\":\"it\",\"label\":\"Italy\",\"value\":59,\"x\":12,\"y\":-42},{\"id\":\"es\",\"label\":\"Spain\",\"value\":47,\"x\":-4,\"y\":-40},{\"id\":\"pl\",\"label\":\"Poland\",\"value\":38,\"x\":19,\"y\":-52},{\"id\":\"ro\",\"label\":\"Romania\",\"value\":19,\"x\":25,\"y\":-46},{\"id\":\"nl\",\"label\":\"Netherlands\",\"value\":17,\"x\":5,\"y\":-52},{\"id\":\"gr\",\"label\":\"Greece\",\"value\":10,\"x\":22,\"y\":-39}]'>\n  <h3 class=\"m-0\">Weighted by size</h3><p class=\"m-0\">Bubbles sized by value behind this card.</p>\n</div>", label: 'As a card background' },
  ],
};
