/* Docs data for sortable (not bundled). */
module.exports = {
  title: 'Sortable lists',
  group: 'Components',
  summary: 'Drag-to-reorder for any list: mouse, touch (long-press so scrolling still works) and keyboard. Siblings glide aside with a FLIP animation, lists sharing a group accept each other\'s items, and screen readers get live announcements.',
  classes: [['spark-sortable', 'On a list (ul, ol or div): its direct children become sortable items.']],
  options: [
    ['data-spark-group', '', 'Lists with the same group name exchange items.'],
    ['data-spark-items', '', 'CSS selector limiting which children are sortable (others stay put).'],
    ['data-spark-delay', '200', 'Touch long-press in ms before a drag starts.'],
    ['data-spark-animate', 'true', 'FLIP animation (always off with reduced motion).'],
    ['[data-spark-handle]', '', 'Put on an element inside an item: only that handle starts a drag.'],
  ],
  vars: [['--spark-color', 'tone', 'Placeholder and focus colour.']],
  events: [['spark:sort', 'Order changed. detail = { item, from, to, oldIndex, newIndex } (from/to are the list elements).']],
  examples: [
    { label: 'Single list, whole item draggable (or Space, arrows, Space on keyboard)', html: `<ul class="spark-sortable card p-4" aria-label="Priorities" style="list-style:none;display:grid;gap:.5rem;max-width:22rem">
  <li class="card p-3">Write the docs</li><li class="card p-3">Fix the flaky test</li><li class="card p-3">Ship v2</li><li class="card p-3">Celebrate</li></ul>` },
    { label: 'Two connected lists with drag handles', html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
  <ul class="spark-sortable card p-4" data-spark-group="todo" aria-label="Backlog" style="list-style:none;display:grid;gap:.5rem;align-content:start;min-height:9rem">
    <li class="card p-3"><span data-spark-handle aria-hidden="true">⋮⋮</span> Design</li><li class="card p-3"><span data-spark-handle aria-hidden="true">⋮⋮</span> Build</li></ul>
  <ul class="spark-sortable card p-4" data-spark-group="todo" aria-label="Done" style="list-style:none;display:grid;gap:.5rem;align-content:start;min-height:9rem">
    <li class="card p-3"><span data-spark-handle aria-hidden="true">⋮⋮</span> Plan</li></ul></div>` },
  ],
};
