/* Docs data for ring (not bundled). */
module.exports = {
  title: 'Circle text',
  group: 'Text',
  summary: 'Text set around a circle, turning slowly around whatever is inside: an arrow, a logo, a play button. The letters are spaced and sized so the text closes the circle. Stops on hover, off-screen and with the pause button; still with reduced motion. Not for joined scripts such as Arabic.',
  classes: [
    ['spark-ring', 'The circle. What it contains sits in the middle.'],
  ],
  options: [
    ['data-spark-text', '', 'The text. End it with a separator, such as "Scroll to explore · ". Short texts repeat.'],
    ['data-spark-size', '160', 'Diameter in px.'],
    ['data-spark-speed', '24', 'Seconds per turn.'],
    ['data-spark-reverse', 'false', 'Turn the other way.'],
    ['data-spark-pause', 'true', 'Stop on hover and keyboard focus.'],
  ],
  vars: [],
  examples: [
    { html: `<div class="cluster gap-6"><a class="spark-ring text-2xl" href="#ring" style="text-decoration:none" data-spark-text="Scroll to explore · New work · ">↓</a>
<div class="spark-ring text-3xl" data-spark-text="Play the film · " data-spark-size="130" data-spark-reverse>▶</div></div>` },
  ],
};
