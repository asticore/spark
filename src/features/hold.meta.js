/* Docs data for hold (not bundled). */
module.exports = {
  title: 'Hold to confirm',
  group: 'Buttons & borders',
  summary: 'A button that must be held until it fills, for deleting, paying and other actions that are hard to undo. Its normal click or form submit only happens after the hold. Works with a pointer, Space and Enter; screen readers and voice control press twice instead.',
  classes: [
    ['spark-hold', 'The button.'],
    ['is-holding / is-done', 'While it fills, and for a moment after.'],
  ],
  options: [
    ['data-spark-duration', '1200', 'How long to hold, in ms.'],
    ['data-spark-done', '', 'Text to show for a moment afterwards.'],
  ],
  vars: [
    ['--spark-hold-color', 'currentColor', 'Color of the fill.'],
  ],
  events: [
    ['click', 'The normal click, only after a full hold.'],
    ['spark:done', 'Also fired after a full hold (bubbles).'],
  ],
  examples: [
    { html: `<div class="cluster gap-3"><button class="btn btn-outline tone-danger spark-hold" data-spark-done="Deleted">Hold to delete</button><button class="btn tone-primary spark-hold" data-spark-done="Paid">Hold to pay $25</button></div>` },
  ],
};
