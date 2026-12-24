/* viz-voronoi — Voronoi cells of x/y points, coloured by group; hover a cell to highlight its point.
   <div class="spark-viz-voronoi" data-spark-data='[{"x":1,"y":2,"group":"a","label":"Ann"},…]'></div>
   Cells are built by clipping the plot rectangle with each neighbour's bisector (same result as the Delaunay dual). */
import { COMMON, chart, palette, linear, nice, axes, s, toNum, cap } from './_lib.js';
import { on } from '../core.js';

const json = v => { try { return typeof v === 'string' ? (v.trim() ? JSON.parse(v) : null) : v; } catch (e) { return null; } };
const pts = d => {
  d = json(d);
  if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
  return cap(Array.isArray(d) ? d : [], 600, 'viz-voronoi points').map(p => (Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]), g: p[2] } : p && typeof p === 'object' ? { x: toNum(p.x), y: toNum(p.y), g: p.group, l: p.label } : null)).filter(p => p && isFinite(p.x) && isFinite(p.y));
};
// keep the half-plane (x-ax)*nx + (y-ay)*ny <= 0 side of polygon
const clip = (poly, ax, ay, nx, ny) => {
  const out = [], f = p => (p[0] - ax) * nx + (p[1] - ay) * ny;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = f(p), b = f(q);
    if (a <= 0) out.push(p);
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
};

export default {
  name: 'viz-voronoi',
  selector: '.spark-viz-voronoi',
  lazy: true,
  defaults: { ...COMMON, height: 360, legend: false, radius: 3 },
  init(el, o) {
    const j = el.querySelector(':scope > script[type="application/json"]');
    let P = pts((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { P = e.detail ? pts(e.detail) : P; }); // before chart(): runs first
    let dots = [];
    const draw = ({ g, w, h, deco }) => {
      dots = [];
      if (!P.length) return [];
      const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
      const ext = k => { let a = Infinity, b = -Infinity; P.forEach(p => { a = Math.min(a, p[k]); b = Math.max(b, p[k]); }); return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6); };
      const X = ext('x'), Y = ext('y');
      const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
      if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: i => sx(X.ticks[i]), fmt: String });
      const S = P.map(p => ({ ...p, px: sx(p.x), py: sy(p.y) })), groups = [...new Set(S.map(p => p.g))], pal = palette(el, o, groups.length);
      const cg = s('g', { class: 'spark-viz__cells' }, g), dg = s('g', { class: 'spark-viz__sites', 'aria-hidden': 'true' }, g);
      return S.map((p, i) => {
        let poly = [[pad.l, pad.t], [w - pad.r, pad.t], [w - pad.r, h - pad.b], [pad.l, h - pad.b]];
        let R = Infinity;
        const near = S.filter((q, k) => k !== i && (q.px !== p.px || q.py !== p.py)).map(q => [Math.hypot(q.px - p.px, q.py - p.py), q]).sort((a, b) => a[0] - b[0]);
        for (const [d, q] of near) {
          if (d / 2 > R) break; // every remaining bisector is outside the cell
          poly = clip(poly, (p.px + q.px) / 2, (p.py + q.py) / 2, q.px - p.px, q.py - p.py);
          if (poly.length < 3) break;
          R = Math.max(...poly.map(v => Math.hypot(v[0] - p.px, v[1] - p.py)));
        }
        const node = s('path', { d: poly.length > 2 ? 'M' + poly.map(v => v[0].toFixed(1) + ',' + v[1].toFixed(1)).join('L') + 'Z' : '', fill: pal[groups.indexOf(p.g)], class: 'spark-chart__mark spark-chart__fade spark-viz__cell', style: `--i:${i % 20}` }, cg);
        dots.push(s('circle', { cx: p.px, cy: p.py, r: o.radius, class: 'spark-viz__site' }, dg));
        return { x: p.px, y: p.py, label: String(p.l ?? `${+p.x.toFixed(3)}, ${+p.y.toFixed(3)}`), series: p.g != null ? String(p.g) : '', value: p.x, valueText: `x ${+p.x.toFixed(3)}, y ${+p.y.toFixed(3)}`, node, index: i };
      });
    };
    draw.radius = 1e9; // the nearest site IS the cell under the pointer
    draw.onShow = m => dots.forEach((d, i) => d.classList.toggle('is-active', !!m && m.index === i));
    const stop = chart(el, { ...o, data: '' }, draw);
    return () => { offData(); stop(); dots = []; };
  },
};
