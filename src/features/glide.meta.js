/* Docs data for glide (not bundled). */
module.exports = {
  title: 'Gliding highlight',
  group: 'Components',
  summary: 'One highlight that slides between the items of a menu, tab bar or list. Follows the pointer and keyboard focus, and rests on the current item. Made for Shine tabs and navigation; it reads the current item from the page and never changes it.',
  classes: [
    ['spark-glide', 'The menu, tab bar or list.'],
  ],
  options: [
    ['data-spark-type', 'pill', 'pill (a tinted background) · line (a line under the item)'],
    ['data-spark-hover', 'true', 'false = only move when another item becomes current.'],
    ['data-spark-items', 'a,button,[role="tab"]', 'Selector of the items.'],
  ],
  vars: [
    ['--spark-glide', 'a tint of --spark-color', 'Color of the highlight.'],
    ['--spark-glide-radius', '--sh-btn-radius', 'Corner radius of the pill.'],
  ],
  examples: [
    { html: `<div class="stack gap-6"><nav class="tabs tabs-pills spark-glide" aria-label="Pill example"><a href="#glide" aria-current="page">Home</a><a href="#glide">Pricing</a><a href="#glide">Docs</a><a href="#glide">Blog</a></nav>
<nav class="tabs spark-glide" data-spark-type="line" aria-label="Line example"><a href="#glide">Overview</a><a href="#glide" aria-current="page">Reviews</a><a href="#glide">Questions</a></nav></div>` },
  ],
};
