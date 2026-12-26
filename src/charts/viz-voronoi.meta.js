module.exports = {
  title: "Voronoi",
  group: 'Visualisations',
  dataFormat: "Points: <code>[{\"x\",\"y\",\"group?\",\"label?\"}]</code> or <code>[[x,y,group?]]</code> (up to 600).\nEach cell is the area closer to its point than to any other; colour = <code>group</code>.\nPass it via <code>data-spark-data</code> or an inline <code>&lt;script type=\"application/json\"&gt;</code>.\nExample: <code>[{\"x\":10,\"y\":20,\"group\":\"a\",\"label\":\"Ann\"},{\"x\":60,\"y\":40,\"group\":\"b\"}]</code>",
  summary: "Voronoi diagram of x/y points. Cells are coloured by group; hover a cell to highlight its site and tooltip (same group stays lit).",
  classes: [["spark-viz-voronoi", "Renders the voronoi from your data."]],
  options: [
  ['data-spark-data', '', 'JSON (see data format).'],
  [
    'data-spark-radius',
    '3',
    'Site dot radius in px.'
  ],
  [
    'data-spark-height',
    '360',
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
    ['spark:data (listen)', "Dispatch with a new points array (or {points}) as detail."],
  ],
  examples: [
    { html: "<div class=\"card p-6\">\n  <h3 class=\"m-0 mb-3\">Nearest team member</h3>\n  <div class=\"spark-viz-voronoi\" data-spark-data='[{\"x\":93.9,\"y\":87.6,\"group\":\"a\",\"label\":\"Ana\"},{\"x\":71.2,\"y\":99.1,\"group\":\"a\",\"label\":\"Ben\"},{\"x\":11.3,\"y\":11.1,\"group\":\"b\",\"label\":\"Cy\"},{\"x\":67.9,\"y\":54.3,\"group\":\"b\",\"label\":\"Dee\"},{\"x\":31.3,\"y\":79.1,\"group\":\"c\",\"label\":\"Eli\"},{\"x\":84.9,\"y\":40,\"group\":\"c\",\"label\":\"Fay\"},{\"x\":23.2,\"y\":98.9,\"group\":\"a\",\"label\":\"Gus\"},{\"x\":52.1,\"y\":43.7,\"group\":\"b\",\"label\":\"Hal\"},{\"x\":34,\"y\":54.3,\"group\":\"c\",\"label\":\"Ivy\"},{\"x\":25.9,\"y\":98.8,\"group\":\"a\",\"label\":\"Jo\"},{\"x\":85,\"y\":55.1,\"group\":\"b\",\"label\":\"Kim\"},{\"x\":63.5,\"y\":22.4,\"group\":\"c\",\"label\":\"Lou\"},{\"x\":91.1,\"y\":40.7,\"group\":\"a\",\"label\":\"Max\"},{\"x\":87.3,\"y\":68.3,\"group\":\"b\",\"label\":\"Ned\"},{\"x\":89.9,\"y\":48.8,\"group\":\"c\",\"label\":\"Oli\"},{\"x\":12.6,\"y\":83.1,\"group\":\"a\",\"label\":\"Pat\"},{\"x\":94.5,\"y\":0.1,\"group\":\"b\",\"label\":\"Quin\"},{\"x\":2.7,\"y\":9.8,\"group\":\"c\",\"label\":\"Rae\"}]'></div>\n</div>" },
    { html: "<div class=\"card p-8 spark-viz-voronoi\" data-spark-background data-spark-height=\"0\" style=\"min-height:180px\" data-spark-data='[{\"x\":50.4,\"y\":49.2,\"group\":\"a\"},{\"x\":34.6,\"y\":41.4,\"group\":\"b\"},{\"x\":84.5,\"y\":35.5,\"group\":\"c\"},{\"x\":0.7,\"y\":12.9,\"group\":\"a\"},{\"x\":53.4,\"y\":71,\"group\":\"b\"},{\"x\":87.2,\"y\":85,\"group\":\"c\"},{\"x\":40.6,\"y\":6.2,\"group\":\"a\"},{\"x\":52.8,\"y\":95,\"group\":\"b\"},{\"x\":37.6,\"y\":13.6,\"group\":\"c\"},{\"x\":20,\"y\":18.8,\"group\":\"a\"},{\"x\":4.3,\"y\":39,\"group\":\"b\"},{\"x\":22.5,\"y\":26.4,\"group\":\"c\"},{\"x\":69.5,\"y\":46.4,\"group\":\"a\"},{\"x\":8.2,\"y\":22.2,\"group\":\"b\"}]'>\n  <h3 class=\"m-0\">Territories</h3><p class=\"m-0\">Cells tiling the space behind this card.</p>\n</div>", label: 'As a card background' },
  ],
};
