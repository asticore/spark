/* viz-contour — density contours: gaussian KDE on a grid + marching squares, filled bands.
   <div class="spark-viz-contour" data-spark-thresholds="6" data-spark-points data-spark-data='[{"x":1,"y":2},…]'></div>
   Each threshold fills the region at/above it; stacked low→high they read as isobands. */
import { COMMON, chart, palette, linear, nice, axes, s, toNum, cap } from './_lib.js';
import { on, phrase } from '../core.js';

const json = v => { try { return typeof v === 'string' ? (v.trim() ? JSON.parse(v) : null) : v; } catch (e) { return null; } };
const pts = d => {
  d = json(d);
  if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
  return cap(Array.isArray(d) ? d : [], 5000, 'viz-contour points').map(p => (Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]) } : p && typeof p === 'object' ? { x: toNum(p.x), y: toNum(p.y) } : null)).filter(p => p && isFinite(p.x) && isFinite(p.y));
};
// oriented segments per marching-squares case (corners a=TL b=TR c=BR d=BL, bits 8,4,2,1; edges T R B L)
const SEG = { 1: ['LB'], 2: ['BR'], 3: ['LR'], 4: ['RT'], 6: ['BT'], 7: ['LT'], 8: ['TL'], 9: ['TB'], 11: ['TR'], 12: ['RL'], 13: ['RB'], 14: ['BL'] };

export default {
  name: 'viz-contour',
  selector: '.spark-viz-contour',
  lazy: true,
  defaults: { ...COMMON, height: 360, legend: false, thresholds: 6, bandwidth: 24, points: false },
  init(el, o) {
    const j = el.querySelector(':scope > script[type="application/json"]');
    let P = pts((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { P = e.detail ? pts(e.detail) : P; }); // before chart(): runs first
    const draw = ({ g, w, h, deco, colors }) => {
      if (!P.length) return [];
      const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
      const ext = k => { let a = Infinity, b = -Infinity; P.forEach(p => { a = Math.min(a, p[k]); b = Math.max(b, p[k]); }); return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6); };
      const X = ext('x'), Y = ext('y');
      const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
      if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: i => sx(X.ticks[i]), fmt: String });
      const pw = Math.max(32, w - pad.l - pad.r), ph = Math.max(32, h - pad.t - pad.b), bw = Math.max(4, o.bandwidth || 24);
      const st = Math.max(3, pw / 160, ph / 160), nx = Math.ceil(pw / st) + 1, ny = Math.ceil(ph / st) + 1, W = nx + 2;
      // KDE: splat each point's gaussian onto a grid padded by one zero cell (so contours always close)
      const D = new Float32Array(W * (ny + 2)), R = Math.ceil(2.5 * bw / st);
      P.forEach(p => {
        const gx = (sx(p.x) - pad.l) / st, gy = (sy(p.y) - pad.t) / st;
        for (let j = Math.max(0, Math.round(gy) - R); j <= Math.min(ny - 1, Math.round(gy) + R); j++) for (let i = Math.max(0, Math.round(gx) - R); i <= Math.min(nx - 1, Math.round(gx) + R); i++) {
          const q = ((i - gx) ** 2 + (j - gy) ** 2) * st * st / (bw * bw);
          D[(j + 1) * W + i + 1] += Math.exp(-q / 2);
        }
      });
      let max = 0;
      D.forEach(v => { if (v > max) max = v; });
      if (!(max > 0)) return [];
      const K = Math.max(1, Math.min(12, Math.round(o.thresholds) || 6)), T = Array.from({ length: K }, (_, k) => max * (0.08 + 0.84 * k / K));
      const base = colors[0], cg = s('g', { class: 'spark-viz__bands' }, g);
      const cx = i => pad.l + (i - 1) * st, cy = j => pad.t + (j - 1) * st;
      const bands = T.map((t, k) => {
        const pt = new Map(), nxt = new Map(), at = (i, j) => D[j * W + i];
        const edge = (e, i, j) => { // edge key + interpolated grid position
          const hz = e === 'T' || e === 'B', ei = e === 'R' ? i + 1 : i, ej = e === 'B' ? j + 1 : j;
          const key = (hz ? 'h' : 'v') + ei + ',' + ej;
          if (!pt.has(key)) { const a = at(ei, ej), b = hz ? at(ei + 1, ej) : at(ei, ej + 1), f = a === b ? 0.5 : (t - a) / (b - a); pt.set(key, hz ? [ei + f, ej] : [ei, ej + f]); }
          return key;
        };
        for (let j = 0; j < ny + 1; j++) for (let i = 0; i < nx + 1; i++) {
          const a = at(i, j) >= t, b = at(i + 1, j) >= t, c = at(i + 1, j + 1) >= t, d = at(i, j + 1) >= t;
          let idx = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0), sg = SEG[idx];
          if (idx === 10 || idx === 5) { const m = (at(i, j) + at(i + 1, j) + at(i + 1, j + 1) + at(i, j + 1)) / 4 >= t; sg = idx === 10 ? (m ? ['TR', 'BL'] : ['TL', 'BR']) : (m ? ['LT', 'RB'] : ['RT', 'LB']); }
          if (sg) sg.forEach(q => nxt.set(edge(q[0], i, j), edge(q[1], i, j)));
        }
        let dstr = '';
        const seen = new Set();
        nxt.forEach((_, k0) => {
          if (seen.has(k0)) return;
          let k = k0, guard = 0;
          do { seen.add(k); const p = pt.get(k); dstr += (k === k0 ? 'M' : 'L') + cx(p[0]).toFixed(1) + ',' + cy(p[1]).toFixed(1); k = nxt.get(k); } while (k != null && k !== k0 && guard++ < 1e5);
          dstr += 'Z';
        });
        const node = s('path', { d: dstr, 'fill-rule': 'evenodd', class: 'spark-chart__mark spark-chart__fade spark-viz__band', style: `--i:${k};fill:color-mix(in srgb, ${base} ${Math.round(14 + 86 * k / Math.max(1, K - 1))}%, var(--sh-surface, #fff))` }, cg);
        return { node, k };
      });
      if (o.points && !deco) { const pg = s('g', { class: 'spark-viz__pts', 'aria-hidden': 'true' }, g); cap(P, 1500, 'viz-contour drawn points').forEach(p => s('circle', { cx: sx(p.x), cy: sy(p.y), r: 1.6 }, pg)); }
      const band = (px, py) => { // band index (0-based) under a pixel, -1 outside
        const i = Math.round((px - pad.l) / st) + 1, j = Math.round((py - pad.t) / st) + 1;
        if (i < 1 || j < 1 || i > nx || j > ny) return -1;
        const v = D[j * W + i];
        let k = -1;
        T.forEach((t, q) => { if (v >= t) k = q; });
        return k;
      };
      const sum = T.map(() => [0, 0, 0]);
      for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) { const q = band(pad.l + (i - 1) * st, pad.t + (j - 1) * st); if (q >= 0) { sum[q][0] += cx(i); sum[q][1] += cy(j); sum[q][2]++; } }
      return bands.map(({ node, k }) => {
        const [x, y, n] = sum[k], lo = Math.round(100 * T[k] / max), hi = k < K - 1 ? Math.round(100 * T[k + 1] / max) : 100;
        return { x: n ? x / n : w / 2, y: n ? y / n : h / 2, label: phrase('Density band {0}', k + 1), value: lo, valueText: phrase('{0}–{1}% of peak density', lo, hi), node, index: k, hit: (px, py) => band(px, py) === k };
      });
    };
    draw.radius = 1;
    const stop = chart(el, { ...o, data: '' }, draw);
    return () => { offData(); stop(); };
  },
};
