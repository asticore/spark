/* Docs data for marquee (not bundled). */
module.exports = {
  title: 'Marquee',
  group: 'Scroll',
  summary: 'Infinite scrolling ticker. Content is cloned (aria-hidden) to fill the width; pauses on hover/focus and when off-screen (add a spark-pause button for touch screens); wraps statically with reduced motion.',
  classes: [
    ['spark-marquee', 'Container whose children scroll endlessly.'],
  ],
  options: [
    ['data-spark-speed', '60', 'Pixels per second.'],
    ['data-spark-direction', 'left', 'left · right. On right-to-left pages the default is right.'],
    ['data-spark-pause', 'true', 'Pause on hover and keyboard focus.'],
    ['data-spark-gap', '32', 'Space between items in px.'],
    ['data-spark-boost', '0', 'Scrolling the page pushes the strip faster and leans it. 1 is a good start, 2 is strong.'],
  ],
  vars: [
    ['--spark-gap', 'set from data-spark-gap', 'Space between items.'],
  ],
  examples: [
    { html: `<div class="spark-marquee" data-spark-speed="80"><span class="btn">Alpha</span><span class="btn tone-primary">Beta</span><span class="btn">Gamma</span><span class="btn tone-secondary">Delta</span><span class="btn">Epsilon</span></div>` },
    { html: `<div class="spark-marquee text-3xl font-bold" data-spark-boost="1"><span>Scroll</span><span>the page</span><span>to push</span><span>this strip</span></div>` },
  ],
};
