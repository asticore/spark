/* Docs data for deck (not bundled). */
module.exports = {
  title: 'Card pile',
  group: 'Components',
  summary: 'A small pile of cards you flick through: swipe or click the top card, or use the left and right arrow keys. The pile is as tall as its tallest card, and goes around forever. Without JavaScript the cards are a normal list.',
  classes: [
    ['spark-deck', 'Container. Each child is a card; give the cards a background.'],
  ],
  options: [
    ['data-spark-show', '3', 'Cards you can see at once.'],
    ['data-spark-rotate', '2', 'How crooked the pile is, in degrees. 0 = straight.'],
    ['data-spark-offset', '9', 'How far each card sticks out below the one above, in px.'],
    ['data-spark-click', 'true', 'A click on the top card shows the next one. Links and buttons on a card keep working.'],
  ],
  vars: [],
  events: [
    ['spark:step', 'Another card is on top (bubbles). detail = { index }.'],
  ],
  examples: [
    { html: `<div class="spark-deck" style="max-width:320px;margin:0 auto">
  <div class="card p-6"><p class="text-lg">“Set up in an afternoon.”</p><p class="text-muted m-0">Example quote one</p></div>
  <div class="card p-6"><p class="text-lg">“The charts sold it to our team.”</p><p class="text-muted m-0">Example quote two</p></div>
  <div class="card p-6"><p class="text-lg">“It just works on phones.”</p><p class="text-muted m-0">Example quote three</p></div>
</div>` },
  ],
};
