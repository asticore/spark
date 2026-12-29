/* Docs data for expand (not bundled). */
module.exports = {
  title: 'Expand on scroll',
  group: 'Scroll',
  summary: 'A picture or video that grows from a small rounded frame to its full width as you scroll to it. The page layout never moves. Full size from the start with reduced motion, without JavaScript and in print.',
  classes: [
    ['spark-expand', 'Wrapper around one picture, video or other block.'],
  ],
  options: [
    ['data-spark-inset', '18', 'How far the frame starts from the sides, in % (up to 45).'],
    ['data-spark-radius', '28', 'Corner radius at the start, in px.'],
    ['data-spark-zoom', '1.2', 'Zoom of the picture at the start.'],
    ['data-spark-start', '0.95', 'Where the top of the element is when it starts to grow: 0 = top of the screen, 1 = bottom.'],
    ['data-spark-end', '0.25', 'Where it reaches full size.'],
  ],
  vars: [
    ['--spark-p', 'set by JS', 'Progress from 0 to 1, for your own CSS.'],
  ],
  examples: [
    { html: `<div class="spark-expand"><svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills at sunset" style="display:block;width:100%;height:360px"><rect width="600" height="340" fill="#a78bfa"/><circle cx="410" cy="150" r="52" fill="#fef3c7"/><path fill="#8b5cf6" d="M0 210q110-90 220-20t190-30 190 30v150H0z"/><path fill="#6d28d9" d="M0 260q150-80 300-10t300-30v120H0z"/><path fill="#4c1d95" d="M0 310q180-70 330-15t270-25v70H0z"/></svg></div>` },
  ],
};
