/* Docs data for mark (not bundled). */
module.exports = {
  title: 'Hand-drawn marks',
  group: 'Text',
  summary: 'A highlighter, underline, circle or strike that draws itself onto a phrase when it scrolls into view. Follows line breaks and redraws when the text wraps differently. The text itself is not changed; reduced motion shows the finished drawing.',
  classes: [
    ['spark-mark', 'The phrase to mark. Works on a <span>, <mark>, <em>, <s> or a whole heading.'],
    ['is-drawn', 'Added when the drawing starts.'],
  ],
  options: [
    ['data-spark-type', 'highlight', 'highlight · underline · circle · strike'],
    ['data-spark-trigger', 'view', 'view (once, when scrolled into view) · hover (also on keyboard focus of a link or button around it) · none (drawn from the start)'],
    ['data-spark-delay', '0', 'Wait before drawing, in ms. Use it to draw several marks one after another.'],
    ['data-spark-duration', '700', 'Drawing time per line of text, in ms.'],
    ['data-spark-width', '0', 'Thickness of the line in px. 0 = follows the text size.'],
  ],
  vars: [
    ['--spark-mark', 'yellow for highlight, else --spark-color, --sh-tone or --sh-accent', 'Color of the drawing.'],
  ],
  examples: [
    { html: `<p class="text-2xl" style="line-height:1.8;max-width:26em">Our plan is <span class="spark-mark">simple to start</span>, used to cost <s class="spark-mark" data-spark-type="strike" data-spark-delay="600">$40</s> and is now only <span class="spark-mark" data-spark-type="circle" data-spark-delay="1200" style="margin-inline:.4em">$25</span> a month, with <span class="spark-mark" data-spark-type="underline" data-spark-delay="1900">no contract</span>.</p>` },
    { html: `<p class="text-lg">Point at <a href="#mark" style="text-decoration:none"><span class="spark-mark" data-spark-type="underline" data-spark-trigger="hover">this link</span></a> or <a href="#mark" style="text-decoration:none"><span class="spark-mark tone-success" data-spark-type="circle" data-spark-trigger="hover">this one</span></a>.</p>` },
  ],
};
