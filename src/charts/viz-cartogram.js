/* viz-cartogram — Dorling cartogram: one circle per region, area = value, nudged apart so none overlap.
   <div class="spark-viz-cartogram" data-spark-data='[{"id":"fr","label":"France","value":68,"x":2,"y":46},…]'></div>
   x/y = approximate centroid on any scale (y grows downward, so use -latitude for maps). Optional "group" sets the colour. */
import { COMMON, chart, palette, s, cap } from './_lib.js';
import { on } from '../core.js';

const json = v => { try { return typeof v === 'string' ? (v.trim() ? JSON.parse(v) : null) : v; } catch (e) { return null; } };
const regions = d => {
  d = json(d);
  if (d && !Array.isArray(d) && Array.isArray(d.regions)) d = d.regions;
  return cap(Array.isArray(d) ? d : [], 400, 'viz-cartogram regions').filter(r => r && typeof r === 'object' && isFinite(r.x) && isFinite(r.y) && r.x !== null && r.y !== null)
    .map((r, i) => ({ id: String(r.id ?? i), label: String(r.label ?? r.name ?? r.id ?? i), v: Math.max(0, +r.value || 0), x: +r.x, y: +r.y, g: r.group }));
};

export default {
  name: 'viz-cartogram',
  selector: '.spark-viz-cartogram',
  lazy: true,
  defaults: { ...COMMON, height: 380, legend: false, label: true, padding: 1.5 },
  init(el, o) {
    const j = el.querySelector(':scope > script[type="application/json"]');
    let R = regions((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { R = e.detail ? regions(e.detail) : R; }); // before chart(): runs first
    const draw = ({ g, w, h, deco, fmt, colors }) => {
      if (!R.length) return [];
      const m = deco ? 4 : 14, pw = Math.max(10, w - 2 * m), ph = Math.max(10, h - 2 * m);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      R.forEach(r => { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x); y0 = Math.min(y0, r.y); y1 = Math.max(y1, r.y); });
      const k = Math.min(pw / (x1 - x0 || 1), ph / (y1 - y0 || 1)); // one scale for both axes keeps the shape
      const ox = m + (pw - (x1 - x0) * k) / 2, oy = m + (ph - (y1 - y0) * k) / 2;
      const vmax = Math.max(...R.map(r => r.v)) || 1, sum = R.reduce((a, r) => a + r.v, 0) || 1;
      // circle area share: ~35% of the plot, but the biggest circle never exceeds a quarter of the short side
      const c = Math.min(Math.sqrt(0.35 * pw * ph / Math.PI / sum), Math.min(pw, ph) / 4 / Math.sqrt(vmax));
      const N = R.map(r => { const px = ox + (r.x - x0) * k, py = oy + (r.y - y0) * k; return { ...r, ax: px, ay: py, px, py, r: Math.max(2.5, c * Math.sqrt(r.v)) }; });
      const gap = Math.max(0, +o.padding || 0);
      for (let it = 0; it < 300; it++) { // relax: push overlaps apart, spring back toward the true centroid
        let worst = 0;
        for (let i = 0; i < N.length; i++) for (let q = i + 1; q < N.length; q++) {
          const a = N[i], b = N[q];
          let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy);
          const ov = a.r + b.r + gap - d;
          if (ov <= 0) continue;
          if (d < 1e-6) { dx = Math.cos(i + q); dy = Math.sin(i + q); d = 1; }
          worst = Math.max(worst, ov);
          const f = ov / 2 / d, wa = b.r * b.r / (a.r * a.r + b.r * b.r); // the lighter circle moves further
          a.px -= dx * f * 2 * wa; a.py -= dy * f * 2 * wa; b.px += dx * f * 2 * (1 - wa); b.py += dy * f * 2 * (1 - wa);
        }
        N.forEach(n => {
          n.px += (n.ax - n.px) * 0.02; n.py += (n.ay - n.py) * 0.02;
          n.px = Math.max(m + n.r, Math.min(w - m - n.r, n.px)); n.py = Math.max(m + n.r, Math.min(h - m - n.r, n.py));
        });
        if (worst < 0.25 && it > 5) break;
      }
      const groups = [...new Set(N.map(n => n.g))], hasG = N.some(n => n.g != null), pal = palette(el, o, groups.length), cg = s('g', { class: 'spark-viz__bubbles' }, g);
      const lab = o.label && !deco;
      return N.map((n, i) => {
        const fill = hasG ? pal[groups.indexOf(n.g)] : `color-mix(in srgb, ${colors[0]} ${Math.round(30 + 70 * n.v / vmax)}%, var(--sh-surface, #fff))`;
        const node = s('circle', { cx: n.px.toFixed(1), cy: n.py.toFixed(1), r: n.r.toFixed(1), fill, class: 'spark-chart__mark spark-chart__fade spark-viz__bubble', style: `--i:${i % 20}` }, cg);
        if (lab && n.r * 2 > n.label.length * 6.4 + 6) { const t = s('text', { x: n.px, y: n.py, class: 'spark-viz__tag', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, cg); t.textContent = n.label; }
        return { x: n.px, y: n.py, label: n.label, series: n.g != null ? String(n.g) : '', value: n.v, node, index: i, hit: (qx, qy) => Math.hypot(qx - n.px, qy - n.py) <= n.r };
      });
    };
    draw.radius = 1;
    const stop = chart(el, { ...o, data: '' }, draw);
    return () => { offData(); stop(); };
  },
};
