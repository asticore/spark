/* chart-notes — target lines and notes on charts that have a value axis.
   <div class="spark-chart-line" data-spark-data="4,6,5,9" data-spark-labels="Mon|Tue|Wed|Thu"
        data-spark-goals="7:Goal" data-spark-notes="Tue:New advert"></div>
   The chart widens its axis for the goals (withGoals in _lib.js); this file draws them, and is only loaded when used. */
import { goalList, s, esc } from './_lib.js';
import { add, phrase } from '../core.js';

const ROW = 16; // height of a row of text
let pen = null;
/** Width of a label in px, in the font of the chart. */
const len = t => pen.measureText(t).width + 1;
const cut = (t, px) => { if (len(t) <= px) return t; while (t.length > 1 && len(t + '…') > px) t = t.slice(0, -1).trimEnd(); return t + '…'; };

/** Rows for the notes above the plot, so that no text or leader line runs into another note. m.x = where the note points.
    Notes left of a split point have their text to the right of the leader and go right to left, the others the other way
    round: each group is a staircase that can't cross itself. Every split point is tried. */
function place(notes, w) {
  const all = [...notes].sort((p, q) => p.x - q.x);
  let best;
  for (const mode of [1, 0]) for (let j = Math.min(all.length, 40); j >= 0; j--) { // mode 1: texts may also go the other way
    const put = [];
    let miss = 0;
    [...all.slice(j), ...all.slice(0, j).reverse()].forEach((m, i) => {
      const t = cut(m.note, w - 8), tw = len(t), lx = m.x;
      const after = lx - 1, before = lx - tw + 1, xs = [i < all.length - j ? before : after, i < all.length - j ? after : before, Math.max(2, Math.min(lx, w - tw - 2))].filter(x => x >= 1 && x + tw <= w - 1).slice(0, 1 + mode * 2);
      const clash = (x, k) => put.some(q => (q.k === k ? x < q.x + q.tw + 8 && q.x < x + tw + 8 : q.k < k ? lx > q.x - 4 && lx < q.x + q.tw + 4 : q.lx > x - 4 && q.lx < x + tw + 4));
      let k = 0, x;
      while (k <= put.length && (x = xs.find(x => !clash(x, k))) == null) k++;
      if (x == null) { miss++; x = xs[0]; }
      put.push({ m, t, tw, lx, k, x });
    });
    const rows = Math.max(0, ...put.map(q => q.k + 1)), cost = miss * 99 + rows;
    if (!best || cost < best.cost) best = { put, rows, cost };
  }
  return best;
}

/** Target lines and notes, drawn on top of the marks. `ax` is what the chart passed to axes(), or, with a sideways value axis,
    { v: value -> x, pad, w, h, fmt, hz: true for sideways bars }. Returns the px needed above and to the right of the plot, so the labels never cover the data. */
function overlay(g, ax, o, marks, full) {
  const top = s('g', { class: 'spark-chart__over', 'aria-hidden': 'true' }, g), { pad, w, h, y, v } = ax, b = h - pad.b, limit = full * .4;
  const text = (x, y, t) => { s('text', { x, y }, top).textContent = t; };
  pen = pen || document.createElement('canvas').getContext('2d');
  pen.font = '600 12px ' + getComputedStyle(g).fontFamily;
  const line = (x1, y1, x2, y2, c) => s('line', { x1, y1, x2, y2, class: 'spark-chart__' + c }, top);
  // texts above the plot, each with a line down to what it is about
  const above = (items, base) => {
    const { put, rows } = place(items, w);
    put.forEach(({ m, t, k, x }) => {
      const ty = pad.t - 11 - (base + k) * ROW;
      text(x, ty, t);
      if (m.to > ty + 12) line(m.x, ty + 5, m.x, m.to, m.c);
    });
    return rows;
  };
  const goals = goalList(o).map(q => ({ ...q, at: (v || y)(q.v) })).filter(q => (v ? q.at >= pad.l - 1 && q.at <= w - pad.r + 1 : q.at >= pad.t - 1 && q.at <= b + 1)); // some may be outside the zoomed part
  let rows = 0, tail = 0;
  if (v) rows = above(goals.map(q => ({ x: q.at, note: `${q.t} ${ax.fmt(q.v)}`.trim(), to: b, c: 'goal' })), 0);
  else { // beside the plot: name above value, moved apart when two lines are close
    let last = -1e9;
    goals.sort((p, q) => p.at - q.at).forEach(q => {
      const ls = [q.t, ax.fmt(q.v)].filter(Boolean).map(t => cut(t, limit)), tall = ls.length * 14;
      line(pad.l, q.at, w - pad.r, q.at, 'goal');
      const ty = Math.max(last, q.at - tall / 2);
      ls.forEach((t, i) => { text(w - pad.r + (pad.r > 30 ? pad.r : 8), ty + 11 + i * 14, t); tail = Math.max(tail, len(t) + (pad.r > 30 ? pad.r : 8) - pad.r); });
      last = ty + tall + 2;
    });
  }
  const notes = marks.filter(m => m.note);
  if (ax.hz) notes.forEach(m => { // sideways bars: at the end of the bar
    const t = cut(m.note, limit), x = (m.top ?? m.x) + 8 + (o.values ? len(ax.fmt(m.value)) + 10 : 0);
    text(x, m.y + 4, t);
    tail = Math.max(tail, x + len(t) - w);
  });
  else rows += above(notes.map(m => ({ x: m.x, note: m.note, to: (m.top ?? m.y) - (o.values ? 20 : 7), c: 'lead' })), rows);
  g.querySelectorAll('.spark-chart__value').forEach(n => top.append(n)); // values stay readable on top of the lines
  return [rows && rows * ROW + 14 - pad.t, Math.ceil(tail)];
}

add('chart-part', 'over', ({ g, o, marks, full, view }) => {
  String(o.notes).split('|').map(n => n.trim()).filter(Boolean).forEach(n => { // a label may hold a ":" itself (10:30), so match it whole
    const m = marks.filter(k => !k.skip && n.startsWith(k.label + ':')).sort((p, q) => q.label.length - p.label.length || p.y - q.y)[0];
    if (m) m.note = n.slice(m.label.length + 1).trim(); // also shown in the tooltip
    else if (!view) console.warn('[spark] chart-notes: no label matches', n);
  });
  return [...overlay(g, g.ax, o, marks, full), goalList(o).map(q => `<li>${esc(q.t || phrase('Target'))}: ${esc(g.ax.fmt(q.v))}</li>`).join('')];
});

export default {
  name: 'chart-notes',
  selector: '[data-spark-goals], [data-spark-notes]:not(.spark-chart-pyramid)',
  lazy: true,
  init(el) { el.dispatchEvent(new CustomEvent('spark:redraw')); }, // the chart may have been drawn before this file arrived
};
