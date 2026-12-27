/* chart-line — multi-series line chart with optional gradient area / stacked area.
   <div class="spark-chart-line" data-spark-data="3,5,4,8|2,4,6,5" data-spark-labels="Mon|Tue|Wed|Thu" data-spark-area></div>
   data-spark-stream = streamgraph (stacked, wiggle baseline centred on zero, smooth). */
import { COMMON, chart, linear, valueAxis, clipTo, dateSpots, linePath, runs, axes, s, esc, mx, mn, idxRange, withGoals } from './_lib.js';

const safeColor = c => { try { return typeof c === 'string' && CSS.supports('color', c) && !/[;{}"'<>]/.test(c) ? c : '#6366f1'; } catch (e) { return '#6366f1'; } };

let uid = 0;
export default {
  name: 'chart-line',
  selector: '.spark-chart-line',
  lazy: true,
  defaults: { ...COMMON, area: false, smooth: true, dots: true, stacked: false, stream: false, grid: true, min: '', max: '', log: false, dates: true, zoom: false },
  init(el, o) {
    const draw = ({ g, w, h, data: d0, visible: v0, colors, fmt, deco, view }) => {
      // zoom: keep only the visible index window (marks keep their original index)
      const at = o.dates ? dateSpots(d0.labels) : null;
      const [za, zb] = idxRange(view, d0.labels.length, at), cut = a => (view ? a.slice(za, zb + 1) : a);
      const data = view ? { ...d0, labels: cut(d0.labels) } : d0, visible = view ? v0.map(sr => ({ ...sr, values: cut(sr.values) })) : v0;
      const n = data.labels.length;
      if (!n || !visible.some(sr => sr.values.some(v => v != null))) return [];
      const pad = deco ? { t: 6, r: 0, b: 6, l: 0 } : { t: 12, r: 16, b: 28, l: o.stream ? 8 : 44 };
      const sk = o.stream, stack = o.stacked || sk, area = o.area || stack;
      let acc = Array(n).fill(0);
      if (sk) { // wiggle offset (Byron & Wattenberg), then centred on zero
        let y0 = 0;
        acc = acc.map((_, j) => {
          if (j) {
            let s1 = 0, s2 = 0, c = 0;
            visible.forEach(sr => { const v = sr.values[j] || 0; s1 += v; s2 += (v / 2 + c) * (v - (sr.values[j - 1] || 0)); c += v; });
            if (s1) y0 -= s2 / s1;
          }
          return y0;
        });
        const tot = acc.map((a, j) => a + visible.reduce((q, sr) => q + (sr.values[j] || 0), 0)), mid = (mn(acc) + mx(tot)) / 2;
        acc = acc.map(a => a - mid);
      }
      const rows = visible.map(sr => {
        const lo = acc, hi = sr.values.map((_, i) => 0);
        for (let i = 0; i < n; i++) hi[i] = stack ? lo[i] + (sr.values[i] || 0) : sr.values[i] ?? null; // missing: gap, or nothing added to a stack
        if (stack) acc = hi;
        return { sr, lo, hi, c: colors[sr.index] };
      });
      const vals = rows.flatMap(r => r.hi).concat(sk ? rows[0].lo : area ? 0 : []);
      const lo0 = o.min === '' || o.min == null ? NaN : +o.min;
      const ax = stack ? { ...o, log: false } : o; // a stack has no meaning on a log axis
      const sc = valueAxis(sk ? {} : ax, ...(sk ? [mn(vals), mx(vals)] : withGoals(o, Number.isFinite(lo0) ? lo0 : mn(vals), mx(vals))), Math.max(2, Math.floor(h / 50)), vals);
      if (sk) Object.assign(sc, { min: mn(vals), max: mx(vals), ticks: [], f: (a, b) => linear([sc.min, sc.max], [a, b]) });
      const y0 = sc.f(h - pad.b, pad.t), y = v => (sc.log && !(v > 0) ? null : y0(v)), off = v => v == null || y(v) == null || sc.cut && (v > sc.max || v < sc.min);
      const pos = i => (at ? (at[za + i] - at[za]) / (at[zb] - at[za]) : i / (n - 1));
      const x = i => n > 1 ? pad.l + pos(i) * (w - pad.l - pad.r) : (pad.l + w - pad.r) / 2;
      draw.plot = { l: pad.l, r: w - pad.r, t: pad.t, b: h - pad.b };
      if (!deco) axes(g, { w, h, pad, y, ticks: sc.ticks, labels: data.labels, x, fmt, grid: o.grid, uneven: !!at });
      const pg = deco ? g : clipTo(g, sc, pad.l - 2, pad.t - 2, w - pad.r + 2, h - pad.b + 2);
      const P = a => a.map((v, i) => [x(i), v == null ? null : y(v)]);
      const base = y0(sc.log ? sc.min : Math.max(sc.min, 0));
      if (area) {
        const defs = s('defs', {}, g);
        rows.forEach((r, k) => {
          const id = 'spark-lg' + ++uid;
          const lg = s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
          s('stop', { offset: 0, 'stop-color': r.c, 'stop-opacity': sk ? .85 : .35 }, lg);
          s('stop', { offset: 1, 'stop-color': r.c, 'stop-opacity': sk ? .85 : 0 }, lg);
          const d = stack ? linePath(P(r.hi), o.smooth) + 'L' + linePath(P(r.lo).reverse(), o.smooth).slice(1) + 'Z'
            : runs(P(r.hi)).map(q => linePath(q, o.smooth) + `L${q[q.length - 1][0]},${base}L${q[0][0]},${base}Z`).join('');
          s('path', { d, fill: `url(#${id})`, class: 'spark-chart__fade', style: `--i:${k}` }, pg);
        });
      }
      if (!sk) rows.forEach(r => s('path', { d: linePath(P(r.hi), o.smooth), pathLength: 1, fill: 'none', stroke: r.c, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'spark-chart__draw' }, pg));
      if (deco) return [];
      const step = Math.min(1, 16 / n);
      const point = (i, dots) => {
        const node = s('g', { class: 'spark-chart__mark spark-chart-line__pt' }, g);
        s('line', { x1: x(i), x2: x(i), y1: pad.t, y2: h - pad.b, class: 'spark-chart-line__x' }, node);
        rows.forEach(r => r.sr.values[i] != null && !off(r.hi[i]) && s('circle', { cx: x(i), cy: y(sk ? (r.lo[i] + r.hi[i]) / 2 : r.hi[i]), r: 4, fill: r.c, class: 'spark-chart-line__dot ' + (dots ? 'spark-chart__fade' : 'spark-chart-line__hid'), style: `--i:${i * step}` }, node));
        return node;
      };
      // Dots closer than their own size would hide the line (and thousands of nodes are slow): then only the hovered point is drawn.
      const crowded = n > 1 && (w - pad.l - pad.r) / (n - 1) < 8;
      let live = null;
      draw.onShow = crowded ? m => {
        if (live) live.remove();
        live = m && point(m.index - za, false);
        if (live) live.classList.add('is-active');
      } : null;
      return data.labels.map((label, i) => {
        const node = crowded ? null : point(i, o.dots);
        const multi = rows.length > 1, has = rows.filter(r => r.sr.values[i] != null);
        return {
          x: x(i), y: Math.max(sc.cut ? pad.t : -Infinity, Math.min(...has.map(r => y(r.hi[i]) ?? h - pad.b))), skip: !has.length, label, node, index: i + za, xOnly: true, group: i,
          value: stack ? rows[rows.length - 1].hi[i] : rows[0].sr.values[i] ?? null, series: multi ? '' : rows[0].sr.name,
          valueText: multi ? rows.map(r => `${r.sr.name} ${fmt(r.sr.values[i])}`).join(', ') : undefined,
          html: `<strong>${esc(label)}</strong>` + rows.map(r => `<span>${multi ? `<i style="color:${esc(safeColor(r.c))}">●</i> ${esc(r.sr.name)} ` : ''}<b>${esc(fmt(r.sr.values[i]))}</b></span>`).join(''),
        };
      });
    };
    draw.radius = Infinity; // crosshair snaps to the nearest x from anywhere in the plot
    draw.zoomable = true;
    return chart(el, o, draw);
  },
};
