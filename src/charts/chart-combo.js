/* chart-combo — bars + lines on one plot, optional second (right) y-axis.
   <div class="spark-chart-combo" data-spark-data='[{"name":"Revenue","data":[4,6,5],"type":"bar"},{"name":"Margin %","data":[20,30,25],"type":"line","axis":"right"}]' data-spark-labels="Jan|Feb|Mar"></div>
   Or plain data + data-spark-types="bar|line" data-spark-axes="left|right". */
import { COMMON, chart, valueAxis, clipTo, band, linePath, runs, axes, formatter, s, esc, withGoals } from './_lib.js';
import { on } from '../core.js';

const safeColor = c => { try { return typeof c === 'string' && CSS.supports('color', c) && !/[;{}"'<>]/.test(c) ? c : '#6366f1'; } catch (e) { return '#6366f1'; } };
const metaOf = r => (Array.isArray(r) ? r : r && (r.series || r.datasets)) || [];
let uid = 0;

export default {
  name: 'chart-combo',
  selector: '.spark-chart-combo',
  lazy: true,
  defaults: { ...COMMON, types: [], axes: [], smooth: true, dots: true, area: false, stacked: false, grid: true, radius: 4, prefix2: '', suffix2: '', max: '', max2: '' },
  init(el, o) {
    // per-series type/axis live in the raw JSON (parseData drops them); keep them in step with spark:data
    let meta = [];
    try {
      const j = el.querySelector(':scope > script[type="application/json"]');
      const raw = !o.source && o.data && /^\s*[[{]/.test(o.data) ? o.data : j && j.textContent;
      if (raw) meta = metaOf(JSON.parse(raw));
    } catch (e) {}
    const offData = on(el, 'spark:data', e => { if (e.detail && e.detail.series) meta = metaOf(e.detail); }); // before chart(): runs first
    const fmt2 = formatter({ ...o, prefix: o.prefix2, suffix: o.suffix2 });
    const kind = i => { const t = (meta[i] && meta[i].type) || o.types[i] || (i ? 'line' : 'bar'); return t === 'line' ? 'line' : 'bar'; };
    const side = i => ((meta[i] && meta[i].axis) || o.axes[i]) === 'right' ? 1 : 0;

    const draw = ({ g, w, h, data, visible, colors, fmt, deco }) => {
      const n = data.labels.length;
      if (!n || !visible.length) return [];
      const rows = visible.map(sr => ({ sr, k: kind(sr.index), a: side(sr.index), c: colors[sr.index] }));
      const right = !deco && rows.some(r => r.a);
      const pad = deco ? { t: 6, r: 0, b: 6, l: 0 } : { t: 12, r: right ? 48 : 16, b: 28, l: 44 };
      const cnt = Math.max(2, Math.floor(h / 50));
      const sc = [0, 1].map(a => {
        const rr = rows.filter(r => r.a === a);
        if (!rr.length) return null;
        let vals = rr.flatMap(r => r.sr.values.filter(v => v != null)).concat(rr.some(r => r.k === 'bar') ? 0 : []);
        if (o.stacked) { // bars stack: the domain must hold the running totals
          const bs = rr.filter(r => r.k === 'bar');
          vals = rr.filter(r => r.k === 'line').flatMap(r => r.sr.values.filter(v => v != null)).concat(0, ...data.labels.flatMap((_, i) => [bs.reduce((t, r) => t + Math.max(0, r.sr.values[i] || 0), 0), bs.reduce((t, r) => t + Math.min(0, r.sr.values[i] || 0), 0)]));
        }
        if (!vals.length) vals = [0];
        if (rr.some(r => !r.a) || !rows.some(r => !r.a)) vals = vals.concat(withGoals(o, vals[0] ?? Infinity, vals[0] ?? -Infinity).filter(Number.isFinite)); // targets belong to the left axis
        const nc = valueAxis({ max: a ? o.max2 : o.max }, Math.min(...vals), Math.max(...vals), cnt), f = nc.f(h - pad.b, pad.t);
        return { ...nc, f, bar: v => f(nc.cut ? Math.min(nc.max, v) : v) };
      });
      const L = sc[0] || sc[1], Y = r => sc[r.a].f;
      const b = band(n, [pad.l, w - pad.r], 0.3);
      const cx = i => b.x(i) + b.bw / 2;
      if (!deco) {
        axes(g, { w, h, pad, y: L.f, ticks: L.ticks, labels: data.labels, x: cx, fmt: sc[0] ? fmt : fmt2, grid: o.grid });
        if (right) {
          const ax = s('g', { class: 'spark-chart__axis', 'aria-hidden': 'true' }, g);
          const R = sc[1];
          R.ticks.forEach(t => { s('text', { x: w - pad.r + 8, y: R.f(t), 'dominant-baseline': 'middle' }, ax).textContent = fmt2(t); });
        }
      }
      const bars = rows.filter(r => r.k === 'bar'), st = o.stacked, bw = st ? b.bw : b.bw / Math.max(1, bars.length);
      const acc = [0, 1].map(() => data.labels.map(() => [0, 0])); // running [positive, negative] totals per axis
      bars.forEach((r, k) => {
        const f = sc[r.a].bar, z = f(0);
        r.sr.values.forEach((v, i) => {
          if (i >= n || v == null) return;
          const y1 = f(v), thick = Math.max(1, bw - (!st && bars.length > 1 ? 2 : 0));
          let y = Math.min(z, y1), hh = Math.abs(y1 - z);
          if (st) { const t = acc[r.a][i], j = v < 0 ? 1 : 0; const p = f(t[j]), q = f(t[j] + v); y = Math.min(p, q); hh = Math.abs(p - q); t[j] += v; }
          s('rect', { x: b.x(i) + (st ? 0 : k * bw), y, width: thick, height: hh, rx: st ? 0 : Math.min(o.radius, thick / 2), fill: r.c, class: 'spark-chart__grow', style: `--i:${i}` }, g);
        });
      });
      const base = h - pad.b, clips = [0, 1].map(a => sc[a] && (deco ? g : clipTo(g, sc[a], pad.l - 2, pad.t - 2, w - pad.r + 2, base + 2)));
      rows.filter(r => r.k === 'line').forEach((r, k) => {
        const pts = r.sr.values.slice(0, n).map((v, i) => [cx(i), v == null ? null : Y(r)(v)]);
        if (o.area && pts.length > 1) {
          const id = 'spark-cg' + ++uid, defs = s('defs', {}, g), lg = s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
          s('stop', { offset: 0, 'stop-color': r.c, 'stop-opacity': .3 }, lg);
          s('stop', { offset: 1, 'stop-color': r.c, 'stop-opacity': 0 }, lg);
          s('path', { d: runs(pts).map(q => linePath(q, o.smooth) + `L${q[q.length - 1][0]},${base}L${q[0][0]},${base}Z`).join(''), fill: `url(#${id})`, class: 'spark-chart__fade', style: `--i:${k}` }, clips[r.a]);
        }
        s('path', { d: linePath(pts, o.smooth), pathLength: 1, fill: 'none', stroke: r.c, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'spark-chart__draw' }, clips[r.a]);
      });
      if (deco) return [];
      const step = Math.min(1, 16 / n);
      return data.labels.map((label, i) => {
        const node = s('g', { class: 'spark-chart__mark spark-combo__pt' }, g);
        s('rect', { x: b.x(i) - (b.step - b.bw) / 2, y: pad.t, width: b.step, height: base - pad.t, class: 'spark-combo__band' }, node);
        const has = rows.filter(r => r.sr.values[i] != null);
        has.filter(r => r.k === 'line' && r.sr.values[i] <= sc[r.a].max).forEach(r => s('circle', { cx: cx(i), cy: Y(r)(r.sr.values[i]), r: 4, fill: r.c, class: 'spark-combo__dot ' + (o.dots ? 'spark-chart__fade' : 'spark-combo__hid'), style: `--i:${i * step}` }, node));
        const F = r => (r.a ? fmt2 : fmt);
        return {
          x: cx(i), y: Math.max(pad.t, Math.min(...has.map(r => Y(r)(r.sr.values[i])))), skip: !has.length, label, node, index: i, xOnly: true, group: i,
          value: rows[0].sr.values[i] ?? null, series: rows.length > 1 ? '' : rows[0].sr.name,
          valueText: rows.length > 1 ? rows.map(r => `${r.sr.name} ${F(r)(r.sr.values[i])}`).join(', ') : undefined,
          html: `<strong>${esc(label)}</strong>` + rows.map(r => `<span><i style="color:${esc(safeColor(r.c))}">●</i> ${esc(r.sr.name)} <b>${esc(F(r)(r.sr.values[i]))}</b></span>`).join(''),
        };
      });
    };
    draw.radius = Infinity;
    const off = chart(el, o, draw);
    return () => { offData(); off(); };
  },
};
