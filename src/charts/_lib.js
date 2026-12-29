/* Spark charts — shared toolkit (bundled once, used by every chart-* feature).
   Tiny re-implementations of the d3 ideas charts need: data parsing, linear/band
   scales with "nice" ticks, monotone curves, arcs, number formatting, a shared
   tooltip, a toggle legend, keyboard navigation, resize + entrance animation.

   Every chart is mounted with chart(el, opts, draw):
     draw(ctx) -> marks[]   ctx = { svg, w, h, data, colors, o, g(), add(), sx/sy helpers… }
     marks: [{ x, y, label, value, series, html?, node? }] — used for tooltip, keyboard
     focus (←/→) and the spark:select event. */
import { onVisible, motionOK, on, rafThrottle, get, parseCSV, phrase } from '../core.js';

const NS = 'http://www.w3.org/2000/svg';

/* ------------------------------------------------------------- options */
/** Defaults shared by every chart; spread into each feature's `defaults`. */
export const COMMON = {
  data: '',          // "12,19,7"  or JSON [[..],[..]] / [{name,data}]
  labels: [],        // "Mon|Tue|Wed"
  names: [],         // series names "2025|2026"
  source: '',        // CSS selector of a <table> (e.g. a Shine .table) to read data from
  colors: [],        // "#f43f5e|#8b5cf6" (default: Shine tone palette)
  height: 260,       // px (0 = use the element's CSS height)
  background: false, // decorative mode: fills the element, no axes/legend/tooltip, aria-hidden
  legend: true,
  tooltip: true,
  animate: true,
  prefix: '',
  suffix: '',
  decimals: -1,      // -1 = auto
  compact: false,    // 12.3k
  format: '',        // name of a registered formatter: Spark.add('format', 'gbp', v => '£' + v.toFixed(2))
  csv: '',           // CSV text or URL: header row = names, first column = labels (or inline <script type="text/csv">)
  live: '',          // name of a source registered with Spark.chartSource(name, (push, el) => …)
  goals: '',         // target lines on the value axis: "500:Goal|300"
  notes: '',         // notes pinned to a label: "Wed:New advert|Sun:Sale"
  title: '',         // accessible name (falls back to aria-label / first heading)
};

/* --------------------------------------------------------------- data */
/** Text -> number; null when there is no number, so missing data is never drawn as 0. */
const num = v => { const n = parseFloat(String(v).replace(/[^\d.eE+-]/g, '')); return Number.isFinite(n) ? n : null; };
/** First n items of a; says so in the console when some are left out. */
export const cap = (a, n, what) => { if (a.length > n) console.warn(`[spark] ${what}: using the first ${n} of ${a.length}`); return a.slice(0, n); };
/** Strict Number(): null, undefined and '' give NaN instead of 0. */
export const toNum = v => (v == null || v === '' ? NaN : +v);

/** CSV rows -> { labels, series }. First column = labels, other columns = series; header row optional. */
function fromCSV(text) {
  const rows = parseCSV(text);
  if (!rows.length) return null;
  const head = rows[0].slice(1).some(c => c.trim() !== '' && Number.isNaN(parseFloat(c)));
  const body = head ? rows.slice(1) : rows, names = head ? rows[0].slice(1) : [];
  return { labels: body.map(r => r[0]), series: Array.from({ length: Math.max(0, mx(rows.map(r => r.length), 0) - 1) }, (_, i) => ({ name: names[i] || phrase('Series {0}', i + 1), values: body.map(r => num(r[i + 1])) })) };
}
const isUrl = t => !/[\n,]/.test(t) && /^(https?:\/\/|\/|\.\.?\/)\S+|\.csv(\?\S*)?$/i.test(t.trim());

function fromTable(table) {
  const head = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
  const rows = [...table.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent.trim()));
  // first column = labels, other columns = series
  return {
    labels: rows.map(r => r[0]),
    series: head.slice(1).map((name, i) => ({ name, values: rows.map(r => num(r[i + 1])) })),
  };
}

/** Normalise every supported input into { labels: string[], series: [{name, values:(number|null)[]}] }. null = missing. */
export function parseData(el, o) {
  let out = null;
  const json = el.querySelector(':scope > script[type="application/json"]');
  try {
    // Precedence: live update (o.update) > table source > data-spark-data > inline <script> JSON.
    if (o.update) out = o.update;
    if (!out && o.source) { const t = document.querySelector(o.source); if (t) out = fromTable(t); }
    if (!out && o.csv && !isUrl(o.csv)) out = fromCSV(o.csv);
    const csvTag = el.querySelector(':scope > script[type="text/csv"]');
    if (!out && csvTag) out = fromCSV(csvTag.textContent);
    if (!out && o.data) {
      const raw = String(o.data).trim();
      if (raw[0] === '[' || raw[0] === '{') out = JSON.parse(raw);
      else out = { series: raw.split('|').map(s => ({ values: s.split(',').map(num) })) };
    }
    if (!out && json) out = JSON.parse(json.textContent);
  } catch (err) { console.warn('[spark] chart data', err); }
  if (!out || typeof out !== 'object') out = {};
  const arr = v => (Array.isArray(v) ? v : []);
  // Flat shorthands: [1,2,3] -> one series; [{label,value}] -> labels + one series.
  if (Array.isArray(out)) {
    if (out.length && out.every(d => d == null || typeof d !== 'object' || (!Array.isArray(d) && !('data' in d) && !('values' in d)))) out = { data: out };
    else out = { series: out };
  }
  let series = arr(out.series || out.datasets).filter(x => x != null).map((s0, i) => {
    const sr = Array.isArray(s0) ? { values: s0 } : typeof s0 === 'object' ? s0 : { values: [s0] };
    const values = arr(sr.values || sr.data).map(v => num(v && typeof v === 'object' ? v.value : v));
    return { name: String(sr.name ?? sr.label ?? o.names[i] ?? phrase('Series {0}', i + 1)), values, color: typeof sr.color === 'string' ? sr.color : undefined };
  });
  const flat = arr(out.data);
  if (!series.length && flat.length) series = [{ name: String(o.names[0] || ''), values: flat.map(d => num(d && typeof d === 'object' ? d.value : d)) }];
  const n = mx(series.map(s0 => s0.values.length), 0);
  const labels = (o.labels.length ? o.labels : arr(out.labels).length ? arr(out.labels) : flat.map(d => (d && typeof d === 'object' ? d.label : undefined))).slice(0, Math.max(n, o.labels.length));
  for (let i = 0; i < n; i++) if (labels[i] == null) labels[i] = String(i + 1);
  return { labels: labels.map(String), series };
}

/* -------------------------------------------------------------- colors */
const TOKENS = ['--sh-primary', '--sh-accent', '--sh-success', '--sh-warning', '--sh-info', '--sh-danger', '--sh-secondary'];
const FALLBACK = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#0ea5e9', '#ef4444', '#8b5cf6'];
/** n colors: data-spark-colors, else --spark-chart-1..7, else Shine tones, else defaults. */
export function palette(el, o, n) {
  const cs = getComputedStyle(el);
  const base = o.colors.length ? o.colors
    : TOKENS.map((t, i) => cs.getPropertyValue(`--spark-chart-${i + 1}`).trim() || cs.getPropertyValue(t).trim() || FALLBACK[i]);
  return Array.from({ length: Math.max(n, 1) }, (_, i) => base[i % base.length]);
}

/* -------------------------------------------------------------- scales */
/** Stack-safe Math.max / Math.min over an array, skipping null (spreading 300k values overflows the call stack). */
export const mx = (a, init = -Infinity) => { let m = init; for (let i = 0; i < a.length; i++) if (a[i] != null && a[i] > m) m = a[i]; return m; };
export const mn = (a, init = Infinity) => { let m = init; for (let i = 0; i < a.length; i++) if (a[i] != null && a[i] < m) m = a[i]; return m; };
/** Inclusive index range [a,b] (at least 2 points) of a zoom view [f0,f1] over n items, evenly spaced or at `at` (dateSpots). */
export const idxRange = (view, n, at) => {
  if (!view || n < 3) return [0, Math.max(0, n - 1)];
  if (at) { const z = at.findIndex(p => p >= view[1] - 1e-9), y = at.findIndex(p => p > view[0] + 1e-9); view = [Math.max(0, y - 1) / (n - 1), (z < 0 ? n - 1 : z) / (n - 1)]; }
  let a = Math.max(0, Math.floor(view[0] * (n - 1) + 1e-9)), b = Math.min(n - 1, Math.ceil(view[1] * (n - 1) - 1e-9));
  if (b - a < 1) { a = Math.min(a, n - 2); b = a + 1; }
  return [a, b];
};

/** d3-style tick step: 1, 2 or 5 × 10^k closest to span/count. */
export function tickStep(start, stop, count) {
  const step0 = Math.abs(stop - start) / Math.max(1, count);
  let step1 = Math.pow(10, Math.floor(Math.log10(step0 || 1)));
  const err = step0 / step1;
  if (err >= 7.07) step1 *= 10; else if (err >= 3.16) step1 *= 5; else if (err >= 1.41) step1 *= 2;
  return step1;
}
/** Extend [min,max] to round tick values; returns { min, max, ticks }. */
export function nice(min, max, count = 5) {
  if (min === max) { max = min + 1; if (min > 0) min = 0; }
  const step = tickStep(min, max, count);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(step > 0)) return { min: min || 0, max: max || 1, ticks: [min || 0, max || 1] };
  for (let i = 0, v = lo; v <= hi + step / 2 && i < 100; v = lo + ++i * step) ticks.push(+v.toFixed(10));
  return { min: lo, max: hi, ticks };
}
/** Linear scale function with .ticks and .domain. */
export function linear([d0, d1], [r0, r1]) {
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  const f = v => r0 + (v - d0) * k;
  f.invert = r => d0 + (r - r0) / (k || 1);
  return f;
}
/** The value axis of a chart, from its data range [lo, hi] and the options max and log: { min, max, ticks, f(r0, r1) -> scale, log, cut }.
    cut: some of the data may lie outside the axis. vals = all values (for log); bars: leave room under the smallest one. */
export function valueAxis(o, lo, hi, count, vals = [], bars) {
  const top = o.max === '' || o.max == null ? NaN : +o.max;
  if (o.log) {
    const v = vals.concat(goalList(o).map(g => g.v)), a = o.min > 0 ? +o.min : mn(v.map(x => (x > 0 ? x : null))), b = top > 0 ? top : mx(v);
    if (b > 0 && a < Infinity && !(mn(v) < 0)) {
      let e0 = Math.floor(Math.log10(a) + 1e-9), e1 = Math.ceil(Math.log10(b) - 1e-9);
      if (e1 <= e0) e1 = e0 + 1;
      const pow = e => +Math.pow(10, e).toPrecision(12);
      if (bars && !(o.min > 0) && a <= pow(e0) * 1.0001) e0--;
      const min = o.min > 0 ? a : pow(e0), max = top > min ? top : [2, 5, 10].map(k => +(k * pow(e1 - 1)).toPrecision(12)).find(t => t >= b * (1 - 1e-9)) || pow(e1), every = Math.max(1, Math.ceil((e1 - e0) / Math.max(2, count))), ticks = [];
      for (let e = e0; e <= e1; e += every) for (const k of e1 - e0 < 3 ? [1, 2, 5] : [1]) { const t = +(k * pow(e)).toPrecision(12); if (t >= min && t <= max) ticks.push(t); }
      return { min, max, ticks, log: true, cut: top > min || o.min > 0, f: (r0, r1) => { const q = linear([Math.log10(min), Math.log10(max)], [r0, r1]); return x => (x > 0 ? q(Math.log10(x)) : r0); } };
    }
    console.warn('[spark] chart: a log axis needs values above 0');
  }
  const cap = top > lo, n = nice(lo, cap ? top : hi, count), max = cap ? top : n.max, cut = cap || mn(vals) < n.min;
  return { min: n.min, max, ticks: n.ticks.filter(t => t <= max), cut, f: (r0, r1) => linear([n.min, max], [r0, r1]) };
}
/** A group in `g` that hides what is drawn outside the plot area; `g` itself when the axis holds all the data. */
export function clipTo(g, sc, x0, y0, x1, y1) {
  if (!sc.cut) return g;
  const id = 'spark-clip' + ++uid, box = s('clipPath', { id }, s('defs', {}, g));
  s('rect', { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0) }, box);
  return s('g', { 'clip-path': `url(#${id})` }, g);
}
const ISO = /^\d{4}-\d\d(-\d\d([T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?)?$/;
/** Where dated labels ("2026-01-31", "2026-01", "2026-01-31 14:30") belong between the first (0) and the last (1); null when they are not dates in order. */
export function dateSpots(labels) {
  if (labels.length < 3 || !labels.every(l => ISO.test(l))) return null;
  const t = labels.map(l => Date.parse(l.replace(' ', 'T'))), a = t[0], z = t[t.length - 1];
  return t.every((v, i) => v === v && (!i || v > t[i - 1])) ? t.map(v => (v - a) / (z - a)) : null;
}
/** Band scale: n slots across [r0,r1] with inner padding (0..1). Returns { x(i), bw, step }. */
export function band(n, [r0, r1], padding = 0.25) {
  const step = (r1 - r0) / Math.max(1, n);
  const bw = step * (1 - padding);
  return { x: i => r0 + i * step + (step - bw) / 2, bw, step };
}

/* --------------------------------------------------------------- paths */
/** Split points into runs without gaps (a point whose y is null is missing). */
export const runs = pts => pts.reduce((a, p) => { if (p[1] == null) a.push([]); else a[a.length - 1].push(p); return a; }, [[]]).filter(r => r.length);
/** Polyline or monotone-cubic (Fritsch–Carlson, as d3.curveMonotoneX) path through points; breaks at missing ones. */
export function linePath(pts, smooth = true) {
  if (!pts.length) return '';
  if (pts.some(p => p[1] == null)) return runs(pts).map(r => linePath(r, smooth)).join('');
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}h0`; // a dot with round line caps
  if (!smooth || pts.length < 3) return 'M' + pts.map(p => `${p[0]},${p[1]}`).join('L');
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}
const pt = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]; // 0 rad = 12 o'clock, clockwise
/** Annular sector path (angles in radians, 0 at top, clockwise). r0 = 0 for a pie slice. */
export function arcPath(cx, cy, r0, r1, a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = pt(cx, cy, r1, a0), [x1, y1] = pt(cx, cy, r1, a1);
  let d = `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}`;
  if (r0 > 0) { const [x2, y2] = pt(cx, cy, r0, a1), [x3, y3] = pt(cx, cy, r0, a0); d += `L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`; }
  else d += `L${cx},${cy}Z`;
  return d;
}
export { pt as polar };

/* -------------------------------------------------------------- format */
/** Value formatter from the chart options; a missing value (null) reads "No data". */
export function formatter(o) {
  const f = numberFormat(o), all = v => (v == null ? phrase('No data') : f(v));
  if (!o.format) all.short = numberFormat({ ...o, compact: true, decimals: -1 });
  return all;
}
function numberFormat(o) {
  const custom = o.format && get('format', o.format);
  if (typeof custom === 'function') return v => String(custom(v, o));
  const opts = o.compact ? { notation: 'compact', maximumFractionDigits: 1 } : {};
  if (o.decimals >= 0) { opts.minimumFractionDigits = o.decimals; opts.maximumFractionDigits = o.decimals; }
  let nf;
  try { nf = new Intl.NumberFormat(undefined, opts); } catch (e) { nf = { format: v => String(v) }; }
  return v => o.prefix + nf.format(v) + o.suffix;
}

/* ----------------------------------------------------------------- svg */
/** Create an SVG element with attributes, optionally appended to parent. */
export function s(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { esc };

/** Y axis gridlines + labels and X labels. Returns nothing; draws into g. */
export function axes(g, ax0) {
  const { w, h, pad, y, ticks, labels, x, fmt, grid = true, rotate = false, uneven } = g.ax = ax0;
  const ax = s('g', { class: 'spark-chart__axis', 'aria-hidden': 'true' }, g);
  const tf = fmt.short && ticks.some(t => fmt(t).length > 8) ? fmt.short : fmt; // 1M instead of 1,000,000, which runs out of the chart
  for (const t of ticks) {
    const yy = y(t);
    if (grid) s('line', { x1: pad.l, x2: w - pad.r, y1: yy, y2: yy, class: 'spark-chart__grid' }, ax);
    s('text', { x: pad.l - 8, y: yy, 'text-anchor': 'end', 'dominant-baseline': 'middle' }, ax).textContent = tf(t);
  }
  if (labels && x && uneven) { // spaced by date: as many labels as fit, always the first and the last
    const put = (l, i, half = l.length * 3.4) => { s('text', { x: Math.max(half, Math.min(w - half, x(i))), y: h - pad.b + 18, 'text-anchor': 'middle' }, ax).textContent = l; };
    const n = labels.length - 1, wide = l => l.length * 6.8 + 12;
    let end = x(0) + wide(labels[0]) / 2 + 12;
    const stop = w - wide(labels[n]);
    put(labels[0], 0); if (n) put(labels[n], n);
    labels.forEach((l, i) => { if (!i || i === n || x(i) - wide(l) / 2 < end - 12 || x(i) + wide(l) / 2 > Math.min(stop, x(n) - wide(labels[n]) / 2)) return; put(l, i); end = x(i) + wide(l) / 2 + 12; });
  } else if (labels && x) {
    const every = Math.ceil(labels.length / Math.max(1, Math.floor((w - pad.l - pad.r) / 56)));
    labels.forEach((l, i) => {
      if (i % every) return;
      const t = s('text', { x: x(i), y: h - pad.b + 18, 'text-anchor': rotate ? 'end' : 'middle' }, ax);
      if (rotate) t.setAttribute('transform', `rotate(-35 ${x(i)} ${h - pad.b + 18})`);
      t.textContent = l;
    });
  }
}

/** "500:Goal|300" -> [{ v, t }]. */
export const goalList = o => (o.background || !o.goals ? [] : String(o.goals).split('|').map(g => { const [v, ...t] = g.split(':'); return { v: num(v), t: t.join(':').trim() }; }).filter(g => g.v != null));
/** [min, max] widened to hold the chart's target lines, so they are always in view. */
export const withGoals = (o, lo, hi) => { const v = goalList(o).map(g => g.v); return [mn(v, lo), mx(v, hi)]; };
/** Label placement: free(x, y, text) is true (and the spot is taken) unless a label placed earlier is in the way. x = middle of the text. */
export const labelSpots = (ch = 6.8, lh = 13) => {
  const taken = [];
  return (x, y, text) => {
    const r = String(text).length * ch / 2 + 2;
    if (taken.some(q => Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - y) < lh)) return false;
    taken.push([x, y, r]);
    return true;
  };
};

/* ---------------------------------------------------------- transitions */
// On spark:data, old mark geometry is snapshotted by (tag, ordinal) and tweened to the new one.
const GEO = { rect: ['x', 'y', 'width', 'height'], circle: ['cx', 'cy', 'r'], line: ['x1', 'y1', 'x2', 'y2'], path: ['d'] };
const SKIP = '.spark-chart__axis,defs,clipPath,.spark-chart__brush';
const marksOf = root => [...root.querySelectorAll('rect,circle,line,path')].filter(n => !n.closest(SKIP));
function snapshot(root) {
  const all = marksOf(root);
  if (!all.length || all.length > 1500) return null;
  const cnt = {}, out = new Map();
  all.forEach(n => { const t = n.localName; out.set(t + (cnt[t] = (cnt[t] || 0) + 1), GEO[t].map(a => n.getAttribute(a))); });
  return out;
}
const TOK = /-?\d*\.?\d+(?:[eE][-+]?\d+)?|[a-zA-Z]/g, isCmd = t => /[a-zA-Z]/.test(t);
/** Interpolator between two path strings, or null when their command structure differs. Arc flags snap to the target. */
function pathMix(a, b) {
  const A = (a || '').match(TOK) || [], B = (b || '').match(TOK) || [];
  if (!A.length || A.length !== B.length) return null;
  let cmd = '', ai = 0;
  const plan = [];
  for (let i = 0; i < A.length; i++) {
    if (isCmd(A[i]) !== isCmd(B[i]) || (isCmd(A[i]) && A[i] !== B[i])) return null;
    if (isCmd(A[i])) { cmd = A[i]; ai = 0; plan.push(A[i]); continue; }
    const flag = (cmd === 'A' || cmd === 'a') && (ai % 7 === 3 || ai % 7 === 4);
    plan.push(flag ? B[i] : [+A[i], +B[i]]);
    ai++;
  }
  return u => plan.map(p => (typeof p === 'string' ? p : +(p[0] + (p[1] - p[0]) * u).toFixed(3))).join(' ');
}
/** Start the tween; returns a cancel function. */
function tweenFrom(root, prev, ms = 450) {
  const jobs = [], fades = [], cnt = {};
  marksOf(root).forEach(n => {
    const t = n.localName, k = t + (cnt[t] = (cnt[t] || 0) + 1), from = prev.get(k), A = GEO[t];
    if (!from) { fades.push(n); return; }
    const to = A.map(a => n.getAttribute(a));
    if (t === 'path') {
      if (from[0] === to[0]) return;
      const mix = pathMix(from[0], to[0]);
      if (!mix) fades.push(n); else jobs.push(u => n.setAttribute('d', u >= 1 ? to[0] : mix(u)));
    } else {
      const f = from.map(Number), e = to.map(Number);
      if (f.some(v => !Number.isFinite(v)) || e.some(v => !Number.isFinite(v))) return;
      if (f.every((v, i) => v === e[i])) return;
      jobs.push(u => A.forEach((a, i) => n.setAttribute(a, u >= 1 ? to[i] : f[i] + (e[i] - f[i]) * u)));
    }
  });
  fades.forEach(n => { try { n.animate({ opacity: [0, 1] }, { duration: ms, easing: 'ease-out' }); } catch (e) { /* no WAAPI */ } });
  if (!jobs.length) return () => {};
  jobs.forEach(j => j(0));
  let id = 0, t0 = 0;
  const step = now => {
    t0 = t0 || now;
    const p = Math.min(1, (now - t0) / ms), u = 1 - Math.pow(1 - p, 3);
    jobs.forEach(j => j(u));
    id = p < 1 ? requestAnimationFrame(step) : 0;
  };
  id = requestAnimationFrame(step);
  return () => { if (id) { cancelAnimationFrame(id); id = 0; jobs.forEach(j => j(1)); } };
}

/** Group legend for viz-* graphs: toggle buttons per group. items = [{ key, label, color }]; api.off(key) = hidden.
    onToggle() should re-apply visibility to the drawn nodes (the chart is not re-rendered). Rebuilt only when items change. */
export function groupLegend(el, o, onToggle) {
  const box = document.createElement('div');
  box.className = 'spark-chart__legend spark-chart__legend--groups';
  const hidden = new Set();
  let sig = '';
  return {
    off: key => hidden.has(String(key)),
    set(items) {
      if (!o.legend || o.background || items.length < 2) { box.remove(); sig = ''; return; }
      const next = JSON.stringify(items);
      if (next === sig) return;
      sig = next; box.innerHTML = '';
      items.forEach(it => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'spark-chart__key';
        b.setAttribute('aria-pressed', String(!hidden.has(String(it.key))));
        b.style.setProperty('--spark-key', it.color);
        b.textContent = it.label;
        b.addEventListener('click', () => {
          const k = String(it.key);
          hidden.has(k) ? hidden.delete(k) : hidden.add(k);
          if (hidden.size >= items.length) hidden.delete(k); // keep one group visible
          b.setAttribute('aria-pressed', String(!hidden.has(k)));
          onToggle();
        });
        box.appendChild(b);
      });
      el.appendChild(box);
    },
    destroy() { box.remove(); },
  };
}

/* --------------------------------------------------------------- mount */
let uid = 0;

/** Two-finger pinch on `el`. Calls move([x, y] before, [x, y] now, ratio) with the point between the fingers (client px) and
    how far they spread since the last call; start() runs once per pinch. Other listeners don't see the fingers meanwhile. */
export function pinch(el, start, move) {
  const P = new Map();
  let last;
  const read = () => { const [a, b] = [...P.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))]; };
  const hold = id => { try { el.setPointerCapture(id); } catch (e) { /* synthetic pointer */ } }; // the finger's mark may be redrawn away
  const drop = e => { P.delete(e.pointerId); };
  const offs = [
    on(el, 'pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      if (e.isPrimary) P.clear();
      if (P.size > 1) return e.stopImmediatePropagation(); // third finger
      P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size < 2) return;
      e.stopImmediatePropagation();
      [...P.keys()].forEach(hold);
      last = read(); start();
    }, true),
    on(el, 'pointermove', e => {
      if (!P.has(e.pointerId)) return;
      P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size < 2) return;
      e.stopImmediatePropagation();
      const n = read(), was = last;
      last = n;
      move(was, n, n[2] / was[2]);
    }, true),
    on(window, 'pointerup', drop), on(window, 'pointercancel', drop),
    on(el, 'touchmove', e => { if (P.size > 1 && e.cancelable) e.preventDefault(); }, { passive: false }), // not a page scroll or page zoom
  ];
  return () => offs.forEach(f => f());
}

/** Mount a chart on el. Handles container, svg, legend, tooltip, keyboard, resize, entrance, data updates. */
export function chart(el, o, draw) {
  const id = 'spark-c' + ++uid;
  const restore = { pos: el.style.position, iso: el.style.isolation };
  const deco = o.background;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  // Background mode: chart layer sits under the element's own content (z-index -1 inside an isolated host).
  if (deco) el.style.isolation = 'isolate';

  // Keep author content (e.g. a fallback <script type=application/json> or text); add our layer.
  const wrap = document.createElement('div');
  wrap.className = 'spark-chart__wrap' + (deco ? ' spark-chart__wrap--bg' : '');
  if (deco) wrap.setAttribute('aria-hidden', 'true');
  const svg = s('svg', { class: 'spark-chart__svg', role: deco ? null : 'img', 'aria-labelledby': deco ? null : id + '-t', focusable: 'false' });
  const title = s('title', { id: id + '-t' }, svg);
  wrap.appendChild(svg);
  const tip = document.createElement('div');
  tip.className = 'spark-chart__tip';
  tip.setAttribute('role', 'status');
  tip.hidden = true;
  const legend = document.createElement('div');
  legend.className = 'spark-chart__legend';
  const sr = document.createElement('ul');
  sr.className = 'spark-chart__sr';
  if (deco) el.prepend(wrap); else el.append(wrap, tip, legend, sr);
  el.classList.add('spark-chart');

  let data = parseData(el, o);
  const hidden = new Set();
  let view = null, drag = null, swallow = false, endTween = () => {};
  let head = 0, tail = 0; // px above and right of the plot, for notes and target lines
  let marks = [], active = -1, w = 0, h = 0, played = !o.animate || !motionOK();
  const fmt = formatter(o);

  const zoomOn = !!o.zoom && !deco && !!draw.zoomable;
  const reset = document.createElement('button');
  reset.type = 'button'; reset.className = 'spark-chart__reset'; reset.hidden = true; reset.textContent = phrase('Reset zoom');
  if (zoomOn) { wrap.appendChild(reset); el.classList.add('spark-chart--zoom'); }

  const name = () => o.title || el.getAttribute('aria-label') || (el.querySelector('h1,h2,h3,h4,h5,h6,figcaption') || {}).textContent || phrase('Chart');

  // Another part of the page points at a label or series: el.dispatchEvent(new CustomEvent('spark:highlight', { detail: 'Email' })), null = stop.
  let lit = null;
  const light = () => {
    if (lit === null) return;
    const has = m => m.label === lit || m.series === lit, any = marks.some(has);
    marks.forEach(m => { if (m.node) { m.node.classList.toggle('is-dim', any && !has(m)); m.node.classList.toggle('is-active', any && has(m)); } });
  };
  const tell = d => el.dispatchEvent(new CustomEvent('spark:hover', { bubbles: true, detail: d }));

  function render(again) {
    endTween();
    if (again !== 2) head = tail = 0;
    w = Math.max(16, el.clientWidth);
    h = deco ? Math.max(20, el.clientHeight) : (draw.height && draw.height(w, data)) || o.height || el.clientHeight || 260;
    svg.setAttribute('viewBox', `0 ${-head} ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    w -= tail; h -= head;
    [...svg.childNodes].forEach(n => n !== title && n.remove());
    title.textContent = name();
    // Series legends hide series; label legends (pie, funnel) pass `hidden` so draw() can skip labels.
    const visible = draw.legendByLabel ? data.series.map((s0, i) => ({ ...s0, index: i })) : data.series.map((s0, i) => ({ ...s0, index: i })).filter(x => !hidden.has(x.index));
    const colors = palette(el, o, data.series.length).map((c, i) => data.series[i] && data.series[i].color || c);
    const g = s('g', { class: 'spark-chart__plot' + (played ? ' is-in' : '') }, svg);
    marks = draw({ el, svg, g, w, h, o, data, visible, hidden, colors, fmt, deco, again, view }) || [];
    const over = g.ax && (o.goals || o.notes) && get('chart-part', 'over'); // chart-notes: target lines and notes
    const [up, side, goals] = over ? over({ g, o, marks, full: w + tail, view }) : [0, 0, ''];
    if (again !== 2 && (up > 0 || side > 0)) { head = Math.max(0, up); tail = Math.max(0, side); return render(2); } // draw again with room for them
    if (marks.length > 1000) g.classList.add('is-in'); // too many shapes to animate in smoothly
    reset.hidden = !view;
    if (!deco) {
      sr.innerHTML = marks.slice(0, 200).map(m => `<li>${esc(m.label)}${m.series ? ' (' + esc(m.series) + ')' : ''}: ${esc(m.valueText ?? fmt(m.value))}${m.note ? '. ' + esc(m.note) : ''}</li>`).join('') + goals + (marks.length > 200 ? `<li>${esc(phrase('{0} more values not listed', marks.length - 200))}</li>` : '');
      svg.setAttribute('tabindex', marks.length ? '0' : '-1');
    }
    light();
  }

  function renderLegend() {
    legend.innerHTML = '';
    if (deco || !o.legend || data.series.length < 2 && !draw.legendByLabel) return;
    const colors = palette(el, o, Math.max(data.series.length, data.labels.length));
    const items = draw.legendByLabel ? data.labels : data.series.map(x => x.name);
    items.forEach((label, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'spark-chart__key';
      b.setAttribute('aria-pressed', String(!hidden.has(i)));
      b.style.setProperty('--spark-key', (data.series[i] && data.series[i].color) || colors[i]);
      b.textContent = label;
      b.addEventListener('click', () => {
        hidden.has(i) ? hidden.delete(i) : hidden.add(i);
        if (hidden.size >= items.length) hidden.delete(i); // keep one visible
        b.setAttribute('aria-pressed', String(!hidden.has(i)));
        render(true);
      });
      legend.appendChild(b);
    });
  }

  /* tooltip + highlight */
  function show(i) {
    if (deco) return;
    const m = marks[i], was = marks[active];
    if (!m) return hide();
    active = i;
    if (was && was.node) was.node.classList.remove('is-active');
    // Keep undimmed: the mark itself, marks in the same group, and marks it lists in `rel` (indexes).
    const rel = new Set(m.rel || []);
    // dimming thousands of marks on every hover would stall the page
    if (marks.length <= 1000) marks.forEach((k, j) => k.node && k.node.classList.toggle('is-dim', j !== i && !rel.has(j) && (m.group == null || k.group !== m.group)));
    if (m.node) m.node.classList.add('is-active');
    if (draw.onShow) draw.onShow(m);
    tell({ label: m.label, series: m.series, value: m.value });
    if (!o.tooltip) return;
    tip.innerHTML = m.html || `<strong>${esc(m.label)}</strong>${m.series ? `<span>${esc(m.series)}</span>` : ''}<b>${esc(m.valueText ?? fmt(m.value))}</b>`;
    if (m.note) tip.innerHTML += `<em>${esc(m.note)}</em>`;
    tip.hidden = false;
    const r = el.getBoundingClientRect(), sv = svg.getBoundingClientRect();
    const x = sv.left - r.left + m.x * (sv.width / (w + tail)), y = sv.top - r.top + (m.y + head) * (sv.height / (h + head));
    tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, x - tip.offsetWidth / 2)) + 'px';
    // Above the point when the viewport has room (may overflow the element, e.g. inline sparks), else below.
    const above = r.top + y - tip.offsetHeight - 10 > 0;
    tip.style.top = (above ? y - tip.offsetHeight - 10 : y + 14) + 'px';
  }
  function hide() {
    if (active >= 0) tell(null);
    active = -1;
    tip.hidden = true;
    marks.forEach(k => k.node && k.node.classList.remove('is-dim', 'is-active'));
    if (draw.onShow) draw.onShow(null);
    light();
  }
  const nearest = (px, py) => {
    let best = -1, bd = Infinity;
    marks.forEach((m, i) => {
      if (m.skip) return;
      if (m.hit && m.hit(px, py)) { bd = -1; best = i; return; }
      if (bd < 0) return;
      const d = m.xOnly ? Math.abs(m.x - px) : Math.hypot(m.x - px, m.y - py);
      if (d < bd) { bd = d; best = i; }
    });
    return bd === -1 || bd < (draw.radius || 48) ? best : -1;
  };
  const pos = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * ((w + tail) / r.width), (e.clientY - r.top) * ((h + head) / r.height) - head]; };
  const offs = [];
  if (!deco) {
    const move = rafThrottle(e => { if (drag && drag.rect) return; const i = nearest(...pos(e)); if (i < 0) hide(); else if (i !== active) show(i); });
    offs.push(
      on(svg, 'pointermove', move),
      on(svg, 'pointerleave', () => { move.cancel(); hide(); }),
      () => move.cancel(),
      on(svg, 'click', e => { if (swallow) { swallow = false; return; } const i = nearest(...pos(e)); if (i >= 0) select(i); }),
      on(svg, 'keydown', e => {
        if (!marks.length) return;
        const k = e.key;
        const nxt = (i, d) => { for (let q = 0; q < marks.length; q++) { i = (i + d + marks.length) % marks.length; if (!marks[i].skip) return i; } return -1; }; // skips marks hidden by a group legend
        if (k === 'ArrowRight' || k === 'ArrowDown') show(nxt(active, 1));
        else if (k === 'ArrowLeft' || k === 'ArrowUp') show(nxt(Math.max(active, 0), -1));
        else if (k === 'Home') show(nxt(-1, 1));
        else if (k === 'End') show(nxt(marks.length, -1));
        else if ((k === 'Enter' || k === ' ') && active >= 0) select(active);
        else if (k === 'Escape') { hide(); if (view) setView(null); }
        else return;
        e.preventDefault();
      }),
      on(svg, 'blur', hide),
    );
  }
  /* zoom: drag = brush an x-range, ctrl/cmd+wheel or pinch = zoom at pointer, dblclick / Esc / button = reset */
  function setView(v) {
    if (v && v[1] - v[0] > 0.999) v = null;
    view = v; hide(); render(true);
  }
  const frac = px => { const p = draw.plot, a = view ? view[0] : 0, b = view ? view[1] : 1; return a + (px - p.l) / (p.r - p.l) * (b - a); };
  if (zoomOn) {
    const clampX = px => Math.max(draw.plot.l, Math.min(draw.plot.r, px));
    const stop = () => { if (drag && drag.rect) drag.rect.remove(); drag = null; };
    /** Zoom by k, keeping the data at px0 under px1. */
    const zoomAt = (px0, px1, k) => {
      const p = draw.plot, a = view ? view[0] : 0, b = view ? view[1] : 1, span = Math.max(0.01, Math.min(1, (b - a) / k));
      const a2 = Math.max(0, Math.min(1 - span, frac(clampX(px0)) - (clampX(px1) - p.l) / (p.r - p.l) * span));
      setView([a2, a2 + span]);
    };
    const at = q => pos({ clientX: q[0], clientY: q[1] })[0];
    offs.push(
      pinch(svg, () => { stop(); hide(); }, (q0, q1, k) => { if (draw.plot) zoomAt(at(q0), at(q1), k); }),
      on(reset, 'click', () => setView(null)),
      on(svg, 'dblclick', () => view && setView(null)),
      on(svg, 'pointerdown', e => {
        const p = draw.plot;
        if (e.button || !p || !(p.r > p.l)) return;
        const [px, py] = pos(e);
        if (px < p.l || px > p.r || py < p.t || py > p.b) return;
        swallow = false; drag = { x: px, rect: null };
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      }),
      on(svg, 'pointermove', e => {
        if (!drag) return;
        const x = clampX(pos(e)[0]), p = draw.plot;
        if (!drag.rect) { if (Math.abs(x - drag.x) < 6) return; drag.rect = s('rect', { class: 'spark-chart__brush', y: p.t, height: Math.max(0, p.b - p.t) }, svg); hide(); }
        drag.rect.setAttribute('x', Math.min(x, drag.x)); drag.rect.setAttribute('width', Math.abs(x - drag.x));
      }),
      on(svg, 'pointerup', e => {
        if (!drag) return;
        const d = drag, x = clampX(pos(e)[0]);
        stop();
        if (d.rect && Math.abs(x - d.x) >= 6) { swallow = true; const a = frac(Math.min(x, d.x)), b = frac(Math.max(x, d.x)); setView([a, Math.max(b, a + 0.01)]); }
      }),
      on(svg, 'pointercancel', stop),
      on(svg, 'wheel', e => {
        if (!(e.ctrlKey || e.metaKey) || !draw.plot) return; // plain wheel scrolls the page
        e.preventDefault();
        const x = pos(e)[0];
        zoomAt(x, x, Math.pow(1.005, -Math.max(-100, Math.min(100, e.deltaY))));
      }, { passive: false }),
    );
  }
  function select(i) {
    const m = marks[i];
    el.dispatchEvent(new CustomEvent('spark:select', { bubbles: true, detail: { index: m.index ?? i, label: m.label, value: m.value, series: m.series } }));
  }

  offs.push(on(el, 'spark:redraw', () => render(true)));
  offs.push(on(el, 'spark:highlight', e => { lit = e.detail == null ? null : String(e.detail); hide(); }));

  /* data updates: el.dispatchEvent(new CustomEvent('spark:data', { detail: { labels, series } })) */
  offs.push(on(el, 'spark:data', e => {
    const d = e.detail || {};
    data = parseData(el, { ...o, update: d, labels: Array.isArray(d.labels) ? d.labels : [] });
    hidden.clear(); // old hidden indexes may not exist in the new data
    view = null;
    const plot = svg.querySelector('.spark-chart__plot'), prev = o.animate && played && motionOK() && plot ? snapshot(plot) : null;
    renderLegend();
    render(true);
    if (prev) endTween = tweenFrom(svg.querySelector('.spark-chart__plot'), prev);
  }));

  const onResize = rafThrottle(() => { if (Math.abs(el.clientWidth - w - tail) > 1 || deco && Math.abs(el.clientHeight - h) > 1) render(true); });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(el);

  // csv URL / live source: push data in through the same path as spark:data
  const feed = d => el.dispatchEvent(new CustomEvent('spark:data', { detail: d }));
  let gone = false;
  if (o.csv && isUrl(o.csv)) fetch(o.csv).then(r => r.text()).then(t => { const d = !gone && fromCSV(t); if (d) feed(d); }).catch(e => console.warn('[spark] chart csv', e));
  const src = o.live && get('chart-source', o.live);
  if (typeof src === 'function') { try { const c = src(d => { if (!gone) feed(d); }, el); if (typeof c === 'function') offs.push(c); } catch (e) { console.warn('[spark] chart source', e); } }

  renderLegend();
  render(false);
  let stopVis = () => {};
  const play = () => {
    played = true;
    svg.querySelectorAll('.spark-chart__plot').forEach(p => p.classList.add('is-in'));
    stopVis();
  };
  offs.push(on(document, 'spark:print', play));
  if (!played) stopVis = onVisible(el, (vis, e) => {
    // play at 25% visible, or when a tall element fills a quarter of the viewport
    if (vis && (e.intersectionRatio >= 0.25 || e.intersectionRect.height >= innerHeight * 0.25)) play();
  }, '0px', [0, 0.01, 0.05, 0.1, 0.25]);

  return () => {
    gone = true;
    offs.forEach(f => f());
    stopVis();
    onResize.cancel();
    endTween();
    el.classList.remove('spark-chart--zoom');
    if (ro) ro.disconnect();
    wrap.remove(); tip.remove(); legend.remove(); sr.remove();
    el.classList.remove('spark-chart');
    el.style.position = restore.pos;
    el.style.isolation = restore.iso;
  };
}
