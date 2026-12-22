/* Docs data for diagram-kanban (not bundled). */
module.exports = {
  title: 'Kanban board',
  group: 'Diagrams',
  dataFormat: `Plain HTML. Each column is an element with <code>data-spark-col="Title"</code>; every other child of it is a card. Optional <code>data-spark-limit="3"</code> sets a WIP limit (the count badge turns red when exceeded and drops into a full column are refused).
<code>&lt;div class="spark-diagram-kanban"&gt;&lt;section data-spark-col="To do" data-spark-limit="3"&gt;&lt;article&gt;Card&lt;/article&gt;&lt;/section&gt;&lt;section data-spark-col="Done"&gt;&lt;/section&gt;&lt;/div&gt;</code>
Cards can hold any markup (links and buttons stay clickable). Without JS the columns stack as normal content.`,
  summary: 'A kanban board from plain HTML with drag-and-drop between and within columns. Pointer, touch (long-press) and keyboard (Space to pick up, arrows to move, Space to drop, Esc to cancel) with live announcements, WIP limits and a count badge per column.',
  classes: [['spark-diagram-kanban', 'On a wrapper whose children are columns (data-spark-col).']],
  options: [
    ['data-spark-col', '', 'On each column: its title.'],
    ['data-spark-limit', '0', 'On a column: WIP limit (0 = none).'],
    ['data-spark-delay', '200', 'Touch long-press in ms before a drag starts.'],
    ['data-spark-animate', 'true', 'FLIP animation (off for reduced motion).'],
    ['data-spark-title', '', 'Accessible name of the board.'],
  ],
  vars: [['--spark-color', 'tone', 'Drop target and focus colour.']],
  events: [['spark:move', 'Card moved. detail = { card, from, to, index, fromIndex } (from/to are the column elements; index is the new position).']],
  examples: [
    { label: 'Drag cards, or focus one and press Space (WIP limit on Doing)', html: `<div class="spark-diagram-kanban" data-spark-title="Sprint board">
  <section data-spark-col="To do"><article>Write the docs</article><article>Fix login redirect</article><article>Design empty state</article></section>
  <section data-spark-col="Doing" data-spark-limit="2"><article>Refactor billing</article></section>
  <section data-spark-col="Done"><article>Set up CI</article></section></div>` },
    { label: 'Four columns, rich cards', html: `<div class="spark-diagram-kanban">
  <section data-spark-col="Backlog"><article><b>Search</b><br><small>Fuzzy match</small></article><article><b>Export</b><br><small>CSV + PDF</small></article></section>
  <section data-spark-col="Build"><article><b>Auth</b><br><small>OAuth</small></article></section>
  <section data-spark-col="Review"></section>
  <section data-spark-col="Shipped"><article><b>Landing</b></article></section></div>` },
  ],
};
