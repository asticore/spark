/* viz-hexbin — hexagonal binning of x/y points, coloured by count.
   <div class="spark-viz-hexbin" data-spark-radius="16" data-spark-data='[{"x":1,"y":2},{"x":1.2,"y":2.1}]'></div>
   Points: [{x,y}] or [[x,y]] (or {"points":[…]}). Bin colour = one Shine colour mixed toward the surface. */
import { COMMON, chart, palette, linear, nice, axes, s, esc, toNum, cap } from './_lib.js';
import { on, phrase } from '../core.js';

const json = v => { try { return typeof v === 'string' ? (v.trim() ? JSON.parse(v) : null) : v; } catch (e) { return null; } };
const pts = d => {
  d = json(d);
  if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
  return cap(Array.isArray(d) ? d : [], 50000, 'viz-hexbin points').map(p => (Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]) } : p && typeof p === 'object' ? { x: toNum(p.x), y: toNum(p.y) } : null)).filter(p => p && isFinite(p.x) && isFinite(p.y));
};
const SIN = Math.sin(Math.PI / 3);

export default {
  name: 'viz-hexbin',
  selector: '.spark-viz-hexbin',
  lazy: true,
  defaults: { ...COMMON, height: 360, legend: false, radius: 16 },
  init(el, o) {
    const j = el.querySelector(':scope > script[type="application/json"]');
    let P = pts((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { P = e.detail ? pts(e.detail) : P; }); // before chart(): runs first
    const draw = ({ g, w, h, deco, fmt, colors }) => {
      if (!P.length) return [];
      const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
      const ext = k => { let a = Infinity, b = -Infinity; P.forEach(p => { a = Math.min(a, p[k]); b = Math.max(b, p[k]); }); return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6); };
      const X = ext('x'), Y = ext('y');
      const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
      if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: i => sx(X.ticks[i]), fmt: String });
      // bin in pixel space (pointy-top hexagons, d3-hexbin lattice)
      const r = Math.max(3, o.radius || 16), dx = r * 2 * SIN, dy = r * 1.5, bins = new Map();
      P.forEach(p => {
        let px = sx(p.x) / dx, py = sy(p.y) / dy, pj = Math.round(py), pi = Math.round(px - (pj & 1) / 2);
        const py1 = py - pj;
        if (Math.abs(py1) * 3 > 1) {
          const px1 = px - pi, pi2 = pi + (px < pi ? -1 : 1) / 2, pj2 = pj + (py < pj ? -1 : 1), px2 = px - pi2, py2 = py - pj2;
          if (px1 * px1 + py1 * py1 > px2 * px2 + py2 * py2) { pi = pi2 + ((pj & 1) ? 1 : -1) / 2; pj = pj2; }
        }
        const k = pj + ',' + pi, b = bins.get(k);
        if (b) b.n++; else bins.set(k, { n: 1, x: (pi + (pj & 1) / 2) * dx, y: pj * dy });
      });
      const L = [...bins.values()].sort((a, b) => a.y - b.y || a.x - b.x), max = Math.max(...L.map(b => b.n));
      const hex = 'M' + [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i + Math.PI / 6; return (r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2); }).join('L') + 'Z';
      const hg = s('g', { class: 'spark-viz__hexes' }, g);
      return L.map((b, i) => {
        const node = s('path', { d: hex, transform: `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`, class: 'spark-chart__mark spark-chart__fade spark-viz__hex', style: `--i:${i % 20};fill:color-mix(in srgb, ${colors[0]} ${Math.round(18 + 82 * b.n / max)}%, var(--sh-surface, #fff))` }, hg);
        return { x: b.x, y: b.y, label: `${fmt(sx.invert(b.x))}, ${fmt(sy.invert(b.y))}`, value: b.n, valueText: phrase(b.n === 1 ? '{0} point' : '{0} points', b.n), node, index: i, hit: (qx, qy) => Math.hypot(qx - b.x, qy - b.y) <= r * SIN };
      });
    };
    draw.radius = 1;
    const stop = chart(el, { ...o, data: '' }, draw);
    return () => { offData(); stop(); };
  },
};
