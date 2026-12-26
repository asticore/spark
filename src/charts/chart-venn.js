/* chart-venn — area-proportional Venn diagram for 2 or 3 sets.
   <div class="spark-chart-venn" data-spark-data='[{"sets":["Design"],"size":12},{"sets":["Dev"],"size":10},{"sets":["Design","Dev"],"size":4}]'></div>
   A one-set entry is that set's total size; a multi-set entry is the size of the overlap. */
import { COMMON, chart, palette, s, mx, mn, labelSpots } from './_lib.js';
import { on } from '../core.js';

let uid = 0;
const norm = d => (Array.isArray(d) ? d : (d && d.items) || []).filter(q => q && typeof q === 'object').map(q => ({
  sets: [...new Set((Array.isArray(q.sets) ? q.sets : String(q.sets == null ? '' : q.sets).split(/[&,|]/)).map(v => String(v).trim()).filter(Boolean))].slice(0, 3),
  size: +q.size,
})).filter(q => q.sets.length && q.size > 0);
// area of the lens where circles (radii a, b) at distance d overlap
const lens = (a, b, d) => {
  if (d >= a + b) return 0;
  if (d <= Math.abs(a - b)) return Math.PI * Math.min(a, b) ** 2;
  return a * a * Math.acos((d * d + a * a - b * b) / (2 * d * a)) + b * b * Math.acos((d * d + b * b - a * a) / (2 * d * b)) -
    0.5 * Math.sqrt((-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b));
};
const gap = (a, b, area) => { let lo = Math.abs(a - b), hi = a + b; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lens(a, b, m) > area) lo = m; else hi = m; } return (lo + hi) / 2; };

// area of the 3-way intersection (deterministic grid sample over the circles' shared bounding box)
const triArea = (C, R, n = 32) => {
  const x0 = mx(C.map((c, i) => c[0] - R[i])), x1 = mn(C.map((c, i) => c[0] + R[i])), y0 = mx(C.map((c, i) => c[1] - R[i])), y1 = mn(C.map((c, i) => c[1] + R[i]));
  if (!(x1 > x0 && y1 > y0)) return 0;
  let hit = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const px = x0 + (i + 0.5) / n * (x1 - x0), py = y0 + (j + 0.5) / n * (y1 - y0);
    if (C.every((c, k) => Math.hypot(px - c[0], py - c[1]) <= R[k])) hit++;
  }
  return hit / (n * n) * (x1 - x0) * (y1 - y0);
};
/* 3 sets: refine the triangle layout by pattern search so every pairwise lens (and the triple region, when given) matches its requested area.
   T[i][j] = requested overlap area, tri = requested triple area (0 = unconstrained). Circle 0 stays at the origin, circle 1 on the x axis. */
const fit = (C, R, T, tri) => {
  let P = [C[1][0], C[2][0], C[2][1]];
  const build = p => [[0, 0], [p[0], 0], [p[1], p[2]]];
  const err = p => {
    const Q = build(p);
    let e = 0;
    [[0, 1], [0, 2], [1, 2]].forEach(([i, j]) => { e += (lens(R[i], R[j], Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1])) - T[i][j]) ** 2; });
    if (tri > 0) e += (triArea(Q, R) - tri) ** 2;
    return e;
  };
  let best = err(P);
  const top = mx(R, 1e-9);
  for (let it = 0, step = top * 0.25; it < 300 && step > 1e-4 * top; it++) {
    let moved = false;
    for (let k = 0; k < 3; k++) for (const sg of [1, -1]) {
      const q = P.slice(); q[k] += sg * step;
      const e = err(q);
      if (e < best - 1e-12) { best = e; P = q; moved = true; }
    }
    if (!moved) step /= 2;
  }
  return build(P);
};

export default {
  name: 'chart-venn',
  selector: '.spark-chart-venn',
  lazy: true,
  defaults: { ...COMMON, height: 300, legend: false, opacity: 0.4 },
  init(el, o) {
    const read = d => { try { return norm(d); } catch (e) { return []; } };
    const j = el.querySelector(':scope > script[type="application/json"]');
    let items = [];
    try { items = read(JSON.parse((o.data || '').trim() || (j ? j.textContent : '[]'))); } catch (e) { console.warn('[spark] chart data', e); }
    const jt = j && j.getAttribute('type');
    if (j) j.setAttribute('type', 'application/x-spark-json');
    o.source = '';
    o.data = '[]';
    const off = on(el, 'spark:data', e => { items = read(e.detail); });
    const draw = ({ g, w, h, fmt, deco }) => {
      const names = [];
      items.filter(q => q.sets.length === 1).forEach(q => names.includes(q.sets[0]) || names.push(q.sets[0]));
      items.forEach(q => q.sets.forEach(n => names.includes(n) || names.push(n)));
      names.splice(3);
      const sizeOf = ids => { const key = ids.map(i => names[i]).sort().join('\0'); const q = items.find(t => t.sets.slice().sort().join('\0') === key); return q ? q.size : 0; };
      const tot = names.map((n, i) => sizeOf([i]) || mx(items.filter(q => q.sets.includes(n)).map(q => q.size)));
      if (!names.length) return [];
      const R = tot.map(v => Math.sqrt(v / Math.PI));
      const D = (a, b) => { const ov = Math.min(sizeOf([a, b]), tot[a], tot[b]); return ov > 0 ? gap(R[a], R[b], ov) : R[a] + R[b] + R[a] * 0.08; };
      let C = [[0, 0]];
      if (names.length > 1) C.push([D(0, 1), 0]);
      if (names.length > 2) {
        const ab = Math.max(C[1][0], 1e-6), ac = D(0, 2), bc = D(1, 2), px = (ac * ac - bc * bc + ab * ab) / (2 * ab);
        C.push([px, -Math.sqrt(Math.max(0, ac * ac - px * px))]);
        const ov = (a, b) => Math.min(sizeOf([a, b]), tot[a], tot[b]), o01 = ov(0, 1), o02 = ov(0, 2), o12 = ov(1, 2);
        C = fit(C, R, [[0, o01, o02], [o01, 0, o12], [o02, o12, 0]], sizeOf([0, 1, 2]));
      }
      const x0 = mn(C.map((c, i) => c[0] - R[i])), x1 = mx(C.map((c, i) => c[0] + R[i]));
      const y0 = mn(C.map((c, i) => c[1] - R[i])), y1 = mx(C.map((c, i) => c[1] + R[i]));
      const pd = deco ? 6 : 14, k = Math.min((w - 2 * pd) / (x1 - x0), (h - 2 * pd) / (y1 - y0));
      const ox = (w - k * (x0 + x1)) / 2, oy = (h - k * (y0 + y1)) / 2;
      const c = C.map((p, i) => ({ x: ox + k * p[0], y: oy + k * p[1], r: k * R[i] }));
      const pal = palette(el, o, 3);
      const inside = (ids, px, py) => ids.every(i => Math.hypot(px - c[i].x, py - c[i].y) <= c[i].r);
      const regions = names.map((n, i) => ({ ids: [i], size: tot[i], name: n }));
      [[0, 1], [0, 2], [1, 2], [0, 1, 2]].forEach(ids => {
        if (ids.every(i => i < names.length) && sizeOf(ids) > 0) regions.push({ ids, size: sizeOf(ids), name: ids.map(i => names[i]).join(' ∩ ') });
      });
      // 3 sets: centroid of each exclusive region (grid sample in pixel space) places the labels where the region really is
      const cen = {};
      if (!deco && names.length > 2) {
        const gx0 = mn(c.map(q => q.x - q.r)), gx1 = mx(c.map(q => q.x + q.r)), gy0 = mn(c.map(q => q.y - q.r)), gy1 = mx(c.map(q => q.y + q.r)), N = 70, acc = {};
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
          const px = gx0 + (i + 0.5) / N * (gx1 - gx0), py = gy0 + (j + 0.5) / N * (gy1 - gy0);
          let key = '';
          c.forEach((q, t) => { if (Math.hypot(px - q.x, py - q.y) <= q.r) key += t; });
          if (key) { const a = acc[key] || (acc[key] = [0, 0, 0]); a[0] += px; a[1] += py; a[2]++; }
        }
        for (const k in acc) if (acc[k][2] > 3) cen[k] = [acc[k][0] / acc[k][2], acc[k][1] / acc[k][2]];
      }
      const id = 'spark-v' + ++uid;
      // circles
      c.forEach((q, i) => {
        regions[i].node = s('circle', { cx: q.x, cy: q.y, r: q.r, fill: pal[i], 'fill-opacity': o.opacity, stroke: pal[i], 'stroke-width': 1.5, class: 'spark-chart__mark spark-venn__c spark-chart__fade', style: `--i:${i * 2}` }, g);
      });
      // intersection highlights: circle a clipped to b (and c)
      regions.slice(names.length).forEach((r, m) => {
        const [a, b, d] = r.ids, cp = (n, t) => { const p = s('clipPath', { id: `${id}-${m}-${n}` }, g); s('circle', { cx: c[t].x, cy: c[t].y, r: c[t].r }, p); return `url(#${id}-${m}-${n})`; };
        const host = d == null ? g : s('g', { 'clip-path': cp(1, d) }, g);
        r.node = s('circle', { cx: c[a].x, cy: c[a].y, r: c[a].r, 'clip-path': cp(0, b), class: 'spark-chart__mark spark-venn__x' }, host);
      });
      if (!deco) {
        const free = labelSpots(7.2, 15);
        const txt = (x, y, cls, str, i, dy) => { if (!free(x, y + (dy || 0), str)) return; const t = s('text', { x, y: y + (dy || 0), 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: cls + ' spark-chart__fade', style: `--i:${i}` }, g); t.textContent = str; };
        c.forEach((q, i) => {
          const oth = c.filter((_, j) => j !== i), mx = oth.reduce((a, p) => a + p.x, 0) / (oth.length || 1), my = oth.reduce((a, p) => a + p.y, 0) / (oth.length || 1);
          const dx = q.x - mx, dy = q.y - my, l = oth.length ? Math.hypot(dx, dy) || 1 : 1, sh = oth.length ? q.r * (names.length > 2 ? 0.5 : 0.42) : 0;
          let lx = q.x + (oth.length ? dx / l : 0) * sh, ly = q.y + (oth.length ? dy / l : 0) * sh;
          if (cen[i]) [lx, ly] = cen[i];
          txt(lx, ly, 'spark-chart__value', names[i], i + 3, -7);
          txt(lx, ly, 'spark-venn__n', fmt(tot[i]), i + 3, 9);
        });
        regions.slice(names.length).forEach((r, m) => {
          let px, py;
          const ck = cen[r.ids.join('')];
          if (ck) { px = ck[0]; py = ck[1]; }
          else if (r.ids.length === 3) { px = (c[0].x + c[1].x + c[2].x) / 3; py = (c[0].y + c[1].y + c[2].y) / 3; }
          else {
            const [a, b] = r.ids, d = Math.hypot(c[b].x - c[a].x, c[b].y - c[a].y) || 1, ux = (c[b].x - c[a].x) / d, uy = (c[b].y - c[a].y) / d;
            const t = d <= Math.abs(c[a].r - c[b].r) ? (c[a].r < c[b].r ? 0 : d) : (d - c[b].r + c[a].r) / 2;
            px = c[a].x + ux * t; py = c[a].y + uy * t;
            const third = names.length > 2 && sizeOf([0, 1, 2]) > 0 ? c[3 - a - b] : null;
            if (third) { const ex = px - third.x, ey = py - third.y, el2 = Math.hypot(ex, ey) || 1, wd = Math.max(0, Math.min(c[a].r + c[b].r - d, 2 * Math.min(c[a].r, c[b].r))); px += (ex / el2) * wd * 0.5; py += (ey / el2) * wd * 0.5; }
          }
          txt(px, py, 'spark-chart__value spark-venn__i', w < 380 ? String(r.size) : fmt(r.size), names.length + 3 + m);
        });
      }
      return regions.map((r, i) => ({
        x: r.ids.reduce((a, t) => a + c[t].x, 0) / r.ids.length, y: r.ids.reduce((a, t) => a + c[t].y, 0) / r.ids.length,
        label: r.name, value: r.size, node: r.node, index: i,
        hit: (px, py) => inside(r.ids, px, py) && !regions.some(q => q.ids.length > r.ids.length && q.ids.every(t => r.ids.includes(t)) && inside(q.ids, px, py)),
      }));
    };
    draw.radius = 0.001; // only the exact region under the pointer counts
    const stop = chart(el, o, draw);
    return () => { off(); stop(); if (j) { if (jt == null) j.removeAttribute('type'); else j.setAttribute('type', jt); } };
  },
};
