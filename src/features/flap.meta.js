/* Docs data for flap (not bundled). */
module.exports = {
  title: 'Split-flap board',
  group: 'Text',
  summary: 'Departure-board letters that flip through the alphabet to each phrase. Stops off-screen and with the pause button. Screen readers get plain text; reduced motion shows the first phrase without flipping.',
  classes: [
    ['spark-flap', 'The element that holds the phrase. Its text size sets the size of the letters.'],
  ],
  options: [
    ['data-spark-words', 'the text inside', 'Phrases separated by |.'],
    ['data-spark-pause', '3500', 'How long each phrase stays, in ms.'],
    ['data-spark-speed', '90', 'Time per flip, in ms.'],
    ['data-spark-flips', '12', 'Most flips a letter makes on the way.'],
    ['data-spark-loop', 'true', 'false = stop at the last phrase.'],
    ['data-spark-upper', 'true', 'false = keep small letters.'],
  ],
  vars: [
    ['--spark-flap-bg', '#1e293b', 'Color of the flaps.'],
    ['--spark-flap-color', '#f8fafc', 'Color of the letters.'],
  ],
  examples: [
    { html: `<p class="spark-flap m-0" style="font-size:clamp(1.3rem,6vw,2.6rem)" data-spark-words="Now open|Book today|Save 20">Now open</p>` },
  ],
};
