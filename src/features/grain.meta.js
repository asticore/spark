/* Docs data for grain (not bundled). */
module.exports = {
  title: 'Film grain',
  group: 'Images',
  summary: 'A fine film grain over a picture, gradient or section. CSS only. It doesn\'t move, so there is nothing to pause.',
  classes: [
    ['spark-grain', 'The element to cover. An <img> can\'t hold the layer itself, so wrap it.'],
  ],
  options: [],
  vars: [
    ['--spark-grain', '.5', 'Strength, 0 to 1.'],
    ['--spark-grain-size', '180px', 'Size of the noise tile. Larger = coarser.'],
  ],
  examples: [
    { html: `<div class="grid md:grid-cols-2 gap-4"><div class="spark-grain rounded overflow-hidden"><svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills at sunset" style="display:block;width:100%;height:200px"><rect width="600" height="340" fill="#a78bfa"/><circle cx="410" cy="150" r="52" fill="#fef3c7"/><path fill="#8b5cf6" d="M0 210q110-90 220-20t190-30 190 30v150H0z"/><path fill="#6d28d9" d="M0 260q150-80 300-10t300-30v120H0z"/><path fill="#4c1d95" d="M0 310q180-70 330-15t270-25v70H0z"/></svg></div><div class="spark-grain rounded" style="--spark-grain:.9;height:200px;background:linear-gradient(135deg,#f97316,#db2777)"></div></div>` },
  ],
};
