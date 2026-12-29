/* Docs data for edge (not bundled). */
module.exports = {
  title: 'Soft blurred edge',
  group: 'Images',
  summary: 'Content melts into a blur at the edge instead of being cut off. Around something that scrolls, an edge clears once you reach that end, so nothing stays hidden.',
  classes: [
    ['spark-edge', 'Wrapper around a picture or a scrolling box.'],
  ],
  options: [
    ['data-spark-side', 'end', 'end (bottom, or right) · start (top, or left) · both'],
    ['data-spark-axis', 'y', 'y · x, for boxes that scroll sideways'],
    ['data-spark-size', '64', 'Depth of the blurred strip in px.'],
    ['data-spark-blur', '8', 'Strength of the blur in px.'],
  ],
  vars: [],
  examples: [
    { html: `<div class="grid md:grid-cols-2 gap-4"><div class="spark-edge" data-spark-side="both"><div tabindex="0" role="region" aria-label="Scrolling example" style="height:200px;overflow:auto"><p>Scroll this box. The text fades into a soft blur at the top and bottom, and each edge clears when you get there.</p><p>That way people can see there is more to read, without a hard line through the middle of a sentence.</p><p>It works around lists, menus, chat windows and long tables.</p><p>This is the last line, and nothing covers it.</p></div></div><div class="spark-edge rounded overflow-hidden" data-spark-size="90"><svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills at sunset" style="display:block;width:100%;height:200px"><rect width="600" height="340" fill="#a78bfa"/><circle cx="410" cy="150" r="52" fill="#fef3c7"/><path fill="#8b5cf6" d="M0 210q110-90 220-20t190-30 190 30v150H0z"/><path fill="#6d28d9" d="M0 260q150-80 300-10t300-30v120H0z"/><path fill="#4c1d95" d="M0 310q180-70 330-15t270-25v70H0z"/></svg></div></div>` },
  ],
};
