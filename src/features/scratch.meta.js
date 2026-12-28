/* Docs data for scratch (not bundled). */
module.exports = {
  title: 'Scratch card',
  group: 'Components',
  summary: 'Rub off a foil layer to see an offer or a code. A Reveal button does the same for people who can\'t drag. The content is in the page all along, so don\'t use it to keep a secret.',
  classes: [
    ['spark-scratch', 'The card. Its content lies under the foil.'],
    ['is-open', 'When the foil is gone.'],
  ],
  options: [
    ['data-spark-label', 'Scratch here', 'Text on the foil.'],
    ['data-spark-reveal', '0.45', 'Part of the foil to rub off before the rest disappears, 0 to 1.'],
    ['data-spark-brush', '38', 'Width of the stroke in px.'],
    ['data-spark-colors', 'silver', 'Foil colors, separated by |.'],
    ['data-spark-button', 'true', 'false = no Reveal button. Offer another way in if you turn it off.'],
  ],
  vars: [],
  events: [
    ['spark:done', 'When the card is open (bubbles). Add spark-confetti with data-spark-trigger="done" for a burst.'],
  ],
  examples: [
    { html: `<div class="card spark-scratch spark-confetti" data-spark-trigger="done" style="max-width:320px;height:150px;display:grid;place-items:center;text-align:center"><div><strong class="text-2xl">SPARK15</strong><br>15% off your order</div></div>` },
  ],
};
