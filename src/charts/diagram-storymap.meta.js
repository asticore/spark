/* Docs data for diagram-storymap (not bundled). */
module.exports = {
  title: 'Story map',
  group: 'Diagrams',
  dataFormat: `Either a nested list or JSON. List: activities are the top-level <code>&lt;li&gt;</code>, tasks the next level, stories the third; mark a story's release with <code>data-spark-release="MVP"</code> and list the lanes in <code>data-spark-releases="MVP|v1.1|Later"</code> (or they are taken from the stories in order). A top-level <code>data-spark-tone</code> colours an activity's column.
JSON (<code>data-spark-data</code> or inline script): <code>{"releases":["MVP","v1.1"],"activities":[{"name":"Browse","tone":"primary","tasks":[{"name":"Search","stories":[{"name":"Keyword search","release":"MVP"},"Filters"]}]}]}</code>. A story without a release goes in the first lane.`,
  summary: 'A user story map: activities across the top, tasks beneath, and stories sliced into release lanes. The list stays the readable no-JS version; on narrow screens the map scrolls sideways while the release names stay pinned.',
  classes: [['spark-diagram-storymap', 'On the nested list (or a div holding JSON).']],
  options: [
    ['data-spark-releases', '', 'Release lane names: MVP|v1.1|Later.'],
    ['data-spark-data', '', 'JSON model (alternative to the list).'],
    ['data-spark-title', '', 'Accessible name.'],
  ],
  vars: [['--spark-tone', 'per activity', 'Set by data-spark-tone.']],
  events: [],
  examples: [
    { label: 'From a nested list', html: `<div class="card p-6"><ul class="spark-diagram-storymap" data-spark-releases="MVP|v1.1|Later" aria-label="Shop story map">
  <li data-spark-tone="primary">Browse<ul>
    <li>Search<ul><li data-spark-release="MVP">Keyword search</li><li data-spark-release="v1.1">Filters</li></ul></li>
    <li>Compare<ul><li data-spark-release="Later">Side-by-side</li></ul></li></ul></li>
  <li data-spark-tone="success">Buy<ul>
    <li>Check out<ul><li data-spark-release="MVP">Card payment</li><li data-spark-release="MVP">Order email</li><li data-spark-release="v1.1">Apple Pay</li></ul></li></ul></li>
  <li data-spark-tone="warning">Support<ul>
    <li>Get help<ul><li data-spark-release="v1.1">Live chat</li></ul></li></ul></li></ul></div>` },
    { label: 'From JSON', html: `<div class="card p-6"><div class="spark-diagram-storymap" data-spark-data='{"releases":["Now","Next"],"activities":[{"name":"Write","tone":"info","tasks":[{"name":"Draft","stories":[{"name":"Autosave","release":"Now"},{"name":"Templates","release":"Next"}]}]},{"name":"Share","tone":"accent","tasks":[{"name":"Publish","stories":[{"name":"Public link","release":"Now"}]},{"name":"Review","stories":[{"name":"Comments","release":"Next"}]}]}]}'></div></div>` },
  ],
};
