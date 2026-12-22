/* Docs data for divider (not bundled). */
module.exports = {
  title: 'Shape dividers',
  group: 'Sections',
  summary: 'Animated SVG dividers (waves, clouds, mountains, drips…) generated inline and colored to match the neighbouring section.',
  classes: [['spark-divider', 'Placeholder block; JS fills it with an SVG. Shapes: wave, waves, tilt, curve, triangle, arrow, zigzag, clouds, mountains, drips (hangs from the top), steps, spikes, sawtooth, chevron, swoosh, leaves, hills, book, split, pyramids, curve-asym, wave-brush, round, blob, fan, tilt-opacity, curve-opacity. Or draw your own with data-spark-path.']],
  options: [
    ['data-spark-shape', 'wave', 'Any shape above, or any registered divider-shape.'],
    ['data-spark-color', '', 'Fill color; "#a|#b" = horizontal gradient; empty = --spark-divider-color or Shine --sh-bg.'],
    ['data-spark-height', '80', 'Height in px.'],
    ['data-spark-width', '100', 'Shape width in % of the section; above 100 stretches it past the edges.'],
    ['data-spark-flip', 'false', 'Mirror horizontally.'],
    ['data-spark-invert', 'false', 'Mirror vertically (for dividers at the top of a section).'],
    ['data-spark-animate', 'none', 'none · morph (shape undulates in place, SMIL path morph; also used for any truthy value) · layers (3 depth copies, offset phases) · mirror (slides back and forth) · water (rock + pulse) · breathe · float · scroll (grows in as it enters the viewport) · hover (morphs while the section is hovered) · drift (legacy one-way slide, periodic shapes).'],
    ['data-spark-speed', '12', 'Seconds per cycle (morph runs a little faster).'],
    ['data-spark-motion', 'natural', 'light · natural · strong: strength of morph, water rock and pulse.'],
    ['data-spark-depth', '0', 'Number of stacked copies 1-3 (opacity .25/.5/1); 0 = 3 for layers, otherwise 1.'],
    ['data-spark-opacity', '1', 'Overall opacity 0-1.'],
    ['data-spark-front', 'false', 'Draw the divider above the section content.'],
    ['data-spark-path', '', 'Custom SVG path data in a 1200x120 viewBox (e.g. "M0,60 C300,0 700,120 1200,40 L1200,120 L0,120 Z"); overrides shape, not periodic (drift falls back to float; morph only for M/L/C/Q/S/T absolute paths).'],
    ['data-spark-position', '', 'top · bottom = absolutely placed on the parent section edge; empty = normal block.'],
  ],
  extend: [
    ['divider-shape', '{ periodic: 0|1, layers: [[y0, side, tile(ox) -> "L x,y…"]], ops?: [opacity…] }', 'Each layer is an SVG path in a 1200x120 viewBox: it starts at M0,y0, tile(ox) returns the path segments for one 1200-wide tile starting at x offset ox (periodic shapes must end at the same y they start so tiles join), side b|t = filled below|above. periodic 1 lets animate=drift/mirror slide it a full tile. Use absolute M/L/C/Q/S/T commands (no arcs) so morph can animate it.'],
  ],
  extendExample: `<script>
window.SparkConfig = { extend(E) {
  E.add('divider-shape', 'saw', { periodic: 1, layers: [[100, 'b', ox => { let d = ''; for (let i = 0; i < 10; i++) d += 'L' + (ox + i * 120 + 100) + ',30L' + (ox + i * 120 + 120) + ',100'; return d; }]] });
} };
</script>
<section style="position:relative;height:160px;background:#4f46e5"><div class="spark-divider" data-spark-shape="saw" data-spark-position="bottom" data-spark-color="#fff"></div></section>`,
  vars: [['--spark-divider-color', 'var(--sh-bg)', 'Fill color (use the next section\'s background).']],
  examples: [
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Morphing waves</h3><p>The waves undulate in place (default animation).</p>
  <div class="spark-divider" data-spark-shape="waves" data-spark-animate="morph" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Layered depth</h3><p>Three copies, different speeds and phases.</p>
  <div class="spark-divider" data-spark-shape="wave" data-spark-animate="layers" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Water</h3><p>Rock and pulse, strong preset.</p>
  <div class="spark-divider" data-spark-shape="wave" data-spark-animate="water" data-spark-motion="strong" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Mirror</h3><p>Slides left, then right.</p>
  <div class="spark-divider" data-spark-shape="hills" data-spark-animate="mirror" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:#0f172a;color:#fff">
  <h3>Gradient</h3><p>Two-color fill, wider than the section.</p>
  <div class="spark-divider" data-spark-shape="blob" data-spark-animate="morph" data-spark-width="130" data-spark-position="bottom" data-spark-height="90" data-spark-color="#f472b6|#fde68a"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Scroll</h3><p>Grows in as it scrolls into view.</p>
  <div class="spark-divider" data-spark-shape="mountains" data-spark-animate="scroll" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:260px;overflow:hidden;background:var(--sh-primary,#4f46e5);color:#fff">
  <h3>Hover</h3><p>Hover the section: it only moves while hovered.</p>
  <div class="spark-divider" data-spark-shape="round" data-spark-animate="hover" data-spark-opacity=".9" data-spark-position="bottom" data-spark-height="90" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:220px;overflow:hidden;background:#0f172a;color:#fff">
  <h3>Custom path</h3><p>The white edge is a custom data-spark-path; it morphs too.</p>
  <div class="spark-divider" data-spark-path="M0,70 C200,0 400,120 700,60 S1050,10 1200,50 L1200,120 L0,120 Z" data-spark-animate="morph" data-spark-position="bottom" data-spark-height="60" data-spark-color="#fff"></div>
</section>` },
    { html: `<section class="p-6" style="position:relative;height:220px;overflow:hidden;background:#0f172a;color:#fff">
  <h3>Legacy drift</h3><p>One-way slide, kept for compatibility.</p>
  <div class="spark-divider" data-spark-shape="hills" data-spark-animate="drift" data-spark-position="bottom" data-spark-height="80" data-spark-color="#6366f1"></div>
</section>` },
  ],
};
