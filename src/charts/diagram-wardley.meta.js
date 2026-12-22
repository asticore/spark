/* Docs data for diagram-wardley (not bundled). */
module.exports = {
  title: 'Wardley map',
  group: 'Diagrams',
  dataFormat: `JSON in <code>data-spark-data</code> or an inline <code>&lt;script type="application/json"&gt;</code>:
<code>{"components":[{"name":"Customer","evolution":0.7,"visibility":0.95,"inertia":false,"to":0.9,"tone":"success"}],"links":[{"from":"Customer","to":"Cup of tea"}]}</code>
<code>evolution</code> (0 genesis to 1 commodity) and <code>visibility</code> (0 hidden to 1 visible) are 0..1. <code>to</code> (or <code>move</code>) is the planned evolution and draws a dashed movement arrow; <code>inertia: true</code> adds an inertia bar; <code>tone</code> is a Shine tone or CSS colour. Links refer to component names.`,
  summary: 'A Wardley map: evolution stages with dividers, a value-chain axis, dependency links, inertia bars and planned-movement arrows. Hovering or focusing a component highlights its links; every component is keyboard focusable with a spoken description.',
  classes: [['spark-diagram-wardley', 'On a div that holds the map data.']],
  options: [
    ['data-spark-data', '', 'JSON (or use an inline script tag).'],
    ['data-spark-stages', 'Genesis|Custom|Product|Commodity', 'Stage names; four use the classic uneven widths, other counts split evenly.'],
    ['data-spark-height', '420', 'Map height in px.'],
    ['data-spark-x-label', 'Evolution', 'X axis title.'],
    ['data-spark-y-label', 'Value chain', 'Y axis title.'],
    ['data-spark-animate', 'true', 'Fade components in (off for reduced motion).'],
    ['data-spark-title', '', 'Accessible name.'],
  ],
  vars: [['--spark-color', 'tone', 'Highlight and movement colour.']],
  events: [],
  examples: [
    { label: 'Tea shop with movement + inertia', html: `<div class="card p-6"><div class="spark-diagram-wardley" data-spark-title="Tea shop map"><script type="application/json">
{"components":[
 {"name":"Customer","evolution":0.72,"visibility":0.97,"tone":"primary"},
 {"name":"Cup of tea","evolution":0.62,"visibility":0.82,"to":0.85},
 {"name":"Kettle","evolution":0.78,"visibility":0.6},
 {"name":"Tea","evolution":0.84,"visibility":0.7},
 {"name":"Hot water","evolution":0.9,"visibility":0.45},
 {"name":"Power","evolution":0.95,"visibility":0.15,"inertia":true},
 {"name":"Brewing app","evolution":0.25,"visibility":0.5,"to":0.5,"tone":"accent"}],
 "links":[{"from":"Customer","to":"Cup of tea"},{"from":"Cup of tea","to":"Kettle"},{"from":"Cup of tea","to":"Tea"},{"from":"Cup of tea","to":"Brewing app"},{"from":"Kettle","to":"Hot water"},{"from":"Hot water","to":"Power"}]}
</script></div></div>` },
    { label: 'Custom stages, tiny map', html: `<div class="card p-6"><div class="spark-diagram-wardley" data-spark-height="300" data-spark-stages="Idea|Build|Run" data-spark-data='{"components":[{"name":"User","evolution":0.8,"visibility":0.9},{"name":"API","evolution":0.5,"visibility":0.5,"to":0.8},{"name":"ML model","evolution":0.15,"visibility":0.25}],"links":[{"from":"User","to":"API"},{"from":"API","to":"ML model"}]}'></div></div>` },
  ],
};
