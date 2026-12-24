/* viz-bundle — hierarchical edge bundling: leaves on a circle, links bent through their common ancestors.
   <div class="spark-viz-bundle" data-spark-beta="0.85" data-spark-data='{"nodes":["a.x","a.y","b.z"],"links":[{"source":"a.x","target":"b.z"}]}'></div>
   Node ids are dot paths ("flare.vis.axis"); parents are implied. Hover a node: outgoing links one colour, incoming another. */
import { COMMON, chart, palette, s, cap } from './_lib.js';
import { on } from '../core.js';

const arr = v => (Array.isArray(v) ? v : []);
const norm = d => {
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } }
  d = d && typeof d === 'object' ? d : {};
  const info = new Map(), kids = new Map([['', []]]);
  const add = (id, meta) => { // register id and every ancestor path
    const seg = id.split('.');
    for (let k = 1; k <= seg.length; k++) {
      const p = seg.slice(0, k).join('.'), par = seg.slice(0, k - 1).join('.');
      if (!kids.has(p)) { kids.set(p, []); kids.get(par).push(p); }
    }
    info.set(id, meta);
  };
  cap(arr(d.nodes), 1500, 'viz-bundle nodes').forEach(n => { const o = n && typeof n === 'object' ? n : { id: n }; if (o.id != null && String(o.id)) add(String(o.id), o); });
  const links = cap(arr(d.links), 4000, 'viz-bundle links').map(l => l && { s: String(l.source), t: String(l.target) }).filter(l => l && l.s !== l.t && kids.has(l.s) && kids.has(l.t));
  return { kids, info, links };
};
// uniform cubic B-spline through control points (d3 curveBasis)
const basis = P => {
  if (P.length < 3) return 'M' + P.map(p => p.join(',')).join('L');
  let d = 'M' + P[0], [x0, y0] = P[0], [x1, y1] = P[1];
  d += `L${(5 * x0 + x1) / 6},${(5 * y0 + y1) / 6}`;
  P.slice(2).concat([P[P.length - 1]]).forEach(([x, y]) => {
    d += `C${(2 * x0 + x1) / 3},${(2 * y0 + y1) / 3},${(x0 + 2 * x1) / 3},${(y0 + 2 * y1) / 3},${(x0 + 4 * x1 + x) / 6},${(y0 + 4 * y1 + y) / 6}`;
    x0 = x1; y0 = y1; x1 = x; y1 = y;
  });
  return d + `L${x1},${y1}`;
};

export default {
  name: 'viz-bundle',
  selector: '.spark-viz-bundle',
  lazy: true,
  defaults: { ...COMMON, height: 520, legend: false, label: true, beta: 0.85 },
  init(el, o) {
    const j = el.querySelector(':scope > script[type="application/json"]');
    let d = norm((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { d = e.detail ? norm(e.detail) : d; }); // before chart(): runs first
    let paths = [], ends = [];
    const draw = ({ g, w, h, deco }) => {
      paths = []; ends = [];
      const { kids, links } = d;
      if (kids.size < 2) return [];
      const leaves = [], pos = new Map(), dep = new Map(), par = new Map();
      let maxD = 1;
      const walk = (id, dp) => { // leaf order = depth-first order, so siblings stay together
        dep.set(id, dp); maxD = Math.max(maxD, dp);
        const c = kids.get(id);
        if (!c.length) { leaves.push(id); return; }
        c.forEach(k => { par.set(k, id); walk(k, dp + 1); });
      };
      walk('', 0);
      const lab = o.label && !deco, pad = deco ? 4 : lab ? 90 : 16, cx = w / 2, cy = h / 2, R = Math.max(20, Math.min(w, h) / 2 - pad);
      const ang = new Map(leaves.map((id, i) => [id, i / leaves.length * 2 * Math.PI]));
      const place = id => { // internal nodes: mean angle of children, radius by depth
        const c = kids.get(id);
        if (!c.length) return ang.get(id);
        const a = c.map(place);
        const m = Math.atan2(a.reduce((q, v) => q + Math.sin(v), 0), a.reduce((q, v) => q + Math.cos(v), 0));
        ang.set(id, m);
        return m;
      };
      place('');
      kids.forEach((_, id) => { const r = kids.get(id).length ? R * dep.get(id) / (maxD + 1) : R, a = ang.get(id); pos.set(id, [cx + r * Math.sin(a), cy - r * Math.cos(a)]); });
      const chain = id => { const c = [id]; while (par.has(c[c.length - 1])) c.push(par.get(c[c.length - 1])); return c; };
      const beta = Math.max(0, Math.min(1, isFinite(o.beta) ? o.beta : 0.85));
      const pal = palette(el, o, 3), top = [...new Set(leaves.map(id => id.split('.')[0]))], gp = palette(el, o, top.length);
      const lg = s('g', { class: 'spark-viz__links', style: `--spark-out:${pal[1]};--spark-inc:${pal[2]}` }, g);
      links.forEach(l => {
        const a = chain(l.s), b = chain(l.t);
        while (a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] && a[a.length - 2] === b[b.length - 2]) { a.pop(); b.pop(); } // keep one shared ancestor
        const ids = a.concat(b.slice(0, -1).reverse()), P = ids.map(id => pos.get(id)), n = P.length - 1;
        const Q = P.map((p, i) => [beta * p[0] + (1 - beta) * (P[0][0] + (P[n][0] - P[0][0]) * i / n), beta * p[1] + (1 - beta) * (P[0][1] + (P[n][1] - P[0][1]) * i / n)].map(v => +v.toFixed(1)));
        paths.push(s('path', { d: basis(Q), class: 'spark-viz__bundle', fill: 'none' }, lg));
        ends.push(l);
      });
      const ng = s('g', { class: 'spark-viz__nodes' }, g);
      const ix = new Map(leaves.map((id, i) => [id, i]));
      return leaves.map((id, i) => {
        const [x, y] = pos.get(id), a = ang.get(id), deg = (a * 180 / Math.PI + 270) % 360, flip = deg > 90 && deg < 270, meta = d.info.get(id) || {}, name = String(meta.label ?? id.split('.').pop());
        const node = s('circle', { cx: x, cy: y, r: deco ? 2.5 : 4, fill: gp[top.indexOf(id.split('.')[0])], class: 'spark-chart__mark spark-chart__fade spark-viz__node', style: `--i:${i % 20}` }, ng);
        if (lab) {
          const t = s('text', { class: 'spark-viz__label', transform: `translate(${x} ${y}) rotate(${flip ? deg + 180 : deg}) translate(${flip ? -8 : 8} 0)`, 'text-anchor': flip ? 'end' : 'start', 'dominant-baseline': 'middle' }, ng);
          t.textContent = name;
        }
        const out = [], inc = [];
        ends.forEach((l, k) => { if (l.s === id) out.push(ix.get(l.t)); if (l.t === id) inc.push(ix.get(l.s)); });
        return { x, y, label: name, series: id.split('.').slice(0, -1).join('.'), value: out.length + inc.length, valueText: `${out.length} out, ${inc.length} in`, node, index: i, fullId: id, rel: out.concat(inc).filter(v => v != null) };
      });
    };
    draw.radius = 14;
    draw.onShow = m => paths.forEach((p, k) => {
      const l = ends[k], id = m && m.fullId;
      p.classList.toggle('is-out', !!m && l.s === id);
      p.classList.toggle('is-inc', !!m && l.t === id);
      p.classList.toggle('is-dim', !!m && l.s !== id && l.t !== id);
    });
    const stop = chart(el, { ...o, data: '' }, draw);
    return () => { offData(); stop(); paths = []; ends = []; };
  },
};
