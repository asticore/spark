/* viz-network — force-directed graph (own velocity-Verlet simulation, no deps).
   <div class="spark-viz-network" data-spark-data='{"nodes":[{"id":"a","group":"x"},{"id":"b"}],"links":[{"source":"a","target":"b"}]}'></div>
   Drag nodes, Ctrl/Cmd+wheel (or pinch) to zoom, drag background to pan, hover highlights neighbours, arrows move between nodes. */
import { COMMON, chart, palette, s, esc, groupLegend, cap, pinch } from './_lib.js';
import { on, onVisible, motionOK, phrase } from '../core.js';

const zoomHint = el => { // brief "Ctrl + scroll to zoom" overlay on plain wheel
  let h = null, t = 0;
  const show = () => {
    if (!h) {
      h = document.createElement('div'); h.setAttribute('aria-hidden', 'true'); h.textContent = phrase('{0} + scroll to zoom', /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl');
      h.style.cssText = 'position:fixed;z-index:9;pointer-events:none;padding:.35em .8em;border-radius:99px;font:600 .8rem system-ui,sans-serif;background:rgba(0,0,0,.72);color:#fff;transform:translate(-50%,-50%);transition:opacity .2s';
      document.body.appendChild(h);
    }
    const r = el.getBoundingClientRect();
    h.style.left = r.left + r.width / 2 + 'px'; h.style.top = r.top + Math.min(r.height / 2, innerHeight / 2) + 'px'; h.style.opacity = 1;
    clearTimeout(t); t = setTimeout(() => { h && (h.style.opacity = 0); }, 1100);
  };
  show.stop = () => { clearTimeout(t); h && h.remove(); h = null; };
  return show;
};
const arr = v => (Array.isArray(v) ? v : []);
const norm = d => {
  d = d && typeof d === 'object' ? d : {};
  const ix = new Map();
  const N = cap(arr(d.nodes), 2000, 'viz-network nodes').map(n => (n && typeof n === 'object' ? { ...n } : { id: n })).filter(n => n.id != null).map((n, i) => (ix.set(String(n.id), i), { ...n, id: String(n.id), i }));
  const id = v => ix.get(String(v && typeof v === 'object' ? v.id : v));
  const L = arr(d.links).map(l => l && { s: id(l.source), t: id(l.target), v: +l.value || 1 }).filter(l => l && l.s != null && l.t != null && l.s !== l.t);
  return { N, L };
};

export default {
  name: 'viz-network',
  selector: '.spark-viz-network',
  lazy: true,
  defaults: { ...COMMON, height: 420, legend: false, label: false, zoom: true, linkDistance: 70, charge: 60, radius: 5 },
  init(el, o) {
    const read = r => { try { return norm(typeof r === 'string' ? JSON.parse(r) : r); } catch (e) { return norm(); } };
    const j = el.querySelector(':scope > script[type="application/json"]');
    let d = read((o.data || '').trim() || (j && j.textContent));
    const offData = on(el, 'spark:data', e => { d = e.detail ? norm(e.detail) : d; }); // before chart(): runs first
    const hint = zoomHint(el);
    let applyHide = () => {};
    const gl = groupLegend(el, o, () => applyHide());
    let S, raf = 0, seen = true, resume = null, offPinch = () => {}, view = { k: 1, x: 0, y: 0 }, bound = 0, cur;
    const cancel = () => { cancelAnimationFrame(raf); raf = 0; };

    const tick = () => {
      const { N, L } = S, a = (S.a += (S.t - S.a) * S.dec), n = N.length;
      L.forEach(l => {
        const A = N[l.s], B = N[l.t];
        let dx = B.x + B.vx - A.x - A.vx || 1e-6, dy = B.y + B.vy - A.y - A.vy || 1e-6;
        const k = (Math.hypot(dx, dy) - o.linkDistance) / Math.hypot(dx, dy) * a * l.k;
        dx *= k; dy *= k;
        B.vx -= dx * l.b; B.vy -= dy * l.b; A.vx += dx * (1 - l.b); A.vy += dy * (1 - l.b);
      });
      const push = (A, B) => {
        let dx = B.x - A.x || Math.random() * 1e-3, dy = B.y - A.y || Math.random() * 1e-3, d2 = dx * dx + dy * dy;
        if (d2 < 4e4) { const f = o.charge * a / Math.max(d2, 1); A.vx -= dx * f; A.vy -= dy * f; B.vx += dx * f; B.vy += dy * f; }
        const rr = A.r + B.r + 1, dd = Math.sqrt(d2);
        if (dd < rr) { const m = (rr - dd) / dd * 0.35; A.vx -= dx * m; A.vy -= dy * m; B.vx += dx * m; B.vy += dy * m; }
      };
      // Nodes only push others less than 200px away, so sort them into 200px squares and compare neighbouring squares.
      const cells = new Map();
      N.forEach(p => { const k = Math.floor(p.x / 200) * 4096 + Math.floor(p.y / 200), c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]); });
      cells.forEach((c, k) => {
        for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) push(c[i], c[j]);
        for (const q of [1, 4095, 4096, 4097]) { const d = cells.get(k + q); if (d) for (const A of c) for (const B of d) push(A, B); }
      });
      let sx = 0, sy = 0;
      N.forEach(p => { p.vx += (S.cx - p.x) * 0.03 * a; p.vy += (S.cy - p.y) * 0.03 * a; sx += p.x; sy += p.y; });
      sx = sx / n - S.cx; sy = sy / n - S.cy;
      N.forEach(p => {
        if (p.fx != null) { p.x = p.fx; p.y = p.fy; p.vx = p.vy = 0; } else { p.x += (p.vx *= 0.6) - sx; p.y += (p.vy *= 0.6) - sy; }
      });
    };

    const draw = ({ svg, g, w, h, deco }) => {
      cancel();
      if (!d.N.length) return [];
      const { N, L } = d;
      if (!S || S.src !== d) {
        const deg = N.map(() => 0);
        L.forEach(l => { deg[l.s]++; deg[l.t]++; });
        L.forEach(l => { l.k = 1 / Math.min(deg[l.s], deg[l.t]); l.b = deg[l.s] / (deg[l.s] + deg[l.t]); });
        const mean = N.reduce((a, n) => a + (+n.size || 1), 0) / N.length;
        N.forEach((n, i) => { const q = 10 * Math.sqrt(0.5 + i), t = i * 2.4; Object.assign(n, { x: w / 2 + q * Math.cos(t), y: h / 2 + q * Math.sin(t), vx: 0, vy: 0, fx: null, fy: null, r: o.radius * Math.sqrt((+n.size || 1) / mean), deg: deg[i] }); });
        S = { src: d, N, L, a: 1, t: 0, dec: 1 - Math.pow(0.001, 1 / 300), cx: w / 2, cy: h / 2 };
      } else {
        N.forEach(n => { n.x += w / 2 - S.cx; n.y += h / 2 - S.cy; });
        Object.assign(S, { cx: w / 2, cy: h / 2, a: Math.max(S.a, 0.3) });
      }
      const groups = [...new Set(N.map(n => n.group))], pal = palette(el, o, groups.length);
      const big = N.length > 300; // no fades: moving hundreds of shapes that have CSS transitions takes twice as long
      const zg = s('g', { class: 'spark-viz__zoom' + (big ? ' is-big' : ''), transform: `translate(${view.x} ${view.y}) scale(${view.k})` }, g);
      const lines = L.map(l => s('line', { class: 'spark-viz__link', 'stroke-width': Math.min(4, 0.6 + Math.sqrt(l.v)) }, zg));
      const circles = N.map((n, i) => s('circle', { r: n.r, fill: pal[groups.indexOf(n.group)], class: 'spark-chart__mark spark-viz__node' + (big ? '' : ' spark-chart__fade'), 'data-i': i, style: `--i:${i % 20}` }, zg));
      const texts = o.label && !deco ? N.map(n => { const t = s('text', { class: 'spark-viz__label', 'text-anchor': 'middle' }, zg); t.textContent = n.label ?? n.id; return t; }) : [];
      const marks = N.map((n, i) => ({
        label: String(n.label ?? n.id), series: n.group != null ? String(n.group) : '', value: n.size ?? n.deg, valueText: phrase(n.deg === 1 ? '{0} link' : '{0} links', n.deg), node: circles[i], index: i,
        rel: L.filter(l => l.s === i || l.t === i).map(l => (l.s === i ? l.t : l.s)),
        hit: (px, py) => Math.hypot(px - marks[i].x, py - marks[i].y) <= n.r * view.k + 3,
      }));
      // group legend: hide/show a group's nodes, their links and labels (no re-render)
      gl.set(groups.some(x => x != null) ? groups.map((x, i) => ({ key: x, label: x == null ? phrase('Other') : String(x), color: pal[i] })) : []);
      applyHide = () => {
        const off = N.map(n => gl.off(n.group));
        circles.forEach((c, i) => { c.style.display = off[i] ? 'none' : ''; marks[i].skip = off[i]; if (texts[i]) texts[i].style.display = off[i] ? 'none' : ''; });
        lines.forEach((ln, i) => { ln.style.display = off[L[i].s] || off[L[i].t] ? 'none' : ''; });
      };
      applyHide();
      const paint = () => {
        N.forEach((n, i) => {
          circles[i].setAttribute('cx', n.x); circles[i].setAttribute('cy', n.y);
          if (texts[i]) { texts[i].setAttribute('x', n.x); texts[i].setAttribute('y', n.y - n.r - 4); }
          marks[i].x = n.x * view.k + view.x; marks[i].y = n.y * view.k + view.y;
        });
        L.forEach((l, i) => { const A = N[l.s], B = N[l.t]; lines[i].setAttribute('x1', A.x); lines[i].setAttribute('y1', A.y); lines[i].setAttribute('x2', B.x); lines[i].setAttribute('y2', B.y); });
      };
      const still = () => !motionOK() || !o.animate;
      let last = 0;
      const frame = now => {
        raf = 0;
        if (!seen) { resume = go; last = 0; return; }
        // when drawing is slow, take several steps per picture: the graph settles as soon as on a fast device
        for (let k = last ? Math.max(1, Math.min(6, Math.round((now - last) / 16.7))) : 1; k > 0; k--) tick();
        last = now;
        paint();
        if (S.a > 0.001 || S.t) raf = requestAnimationFrame(frame); else last = 0;
      };
      const go = () => {
        if (!still()) { if (!raf) raf = requestAnimationFrame(frame); return; }
        settle();
      };
      const settle = () => {
        const cap = Math.max(10, Math.min(300, Math.floor(4e6 / (N.length * N.length)))); // keep big graphs from freezing the page
        for (let i = 0; i < cap && (S.a > 0.001 || (S.t && i < 20)); i++) tick();
        paint();
      };
      draw.onShow = m => lines.forEach((ln, i) => ln.classList.toggle('is-dim', !!m && L[i].s !== m.index && L[i].t !== m.index));
      go();
      if (deco) return marks;

      // pointer: drag a node (reheat) or pan the background; wheel zooms around the pointer
      cur = { go, settle, paint, zg };
      if (!bound++) {
        const P = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * (svg.viewBox.baseVal.width / r.width), (e.clientY - r.top) * (svg.viewBox.baseVal.height / r.height)]; };
        const apply = () => { cur.zg.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`); cur.paint(); };
        let drag, pan;
        const zoomTo = (p0, p1, z) => { // zoom by z, moving what is at p0 to p1
          const k = Math.max(0.3, Math.min(8, view.k * z)), q = k / view.k;
          view = { k, x: p1[0] - (p0[0] - view.x) * q, y: p1[1] - (p0[1] - view.y) * q };
          apply();
        };
        svg.addEventListener('pointerdown', e => {
          const i = e.target.getAttribute && e.target.getAttribute('data-i');
          if (i != null) { drag = S.N[i]; S.t = 0.3; svg.setPointerCapture(e.pointerId); cur.go(); }
          else if (o.zoom && e.pointerType !== 'touch') { pan = [e.clientX - view.x, e.clientY - view.y]; svg.setPointerCapture(e.pointerId); }
        });
        svg.addEventListener('pointermove', e => {
          if (drag) { const [x, y] = P(e); drag.fx = (x - view.x) / view.k; drag.fy = (y - view.y) / view.k; cur.go(); }
          else if (pan) { view.x = e.clientX - pan[0]; view.y = e.clientY - pan[1]; apply(); }
        });
        const up = () => { if (drag) { drag.fx = drag.fy = null; S.t = 0; cur.go(); } drag = pan = null; };
        svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
        if (o.zoom) {
          const at = q => P({ clientX: q[0], clientY: q[1] });
          svg.style.touchAction = 'pan-x pan-y'; // one finger scrolls the page, two zoom the graph
          offPinch = pinch(svg, up, (a, b, q) => zoomTo(at(a), at(b), q));
        }
        if (o.zoom) svg.addEventListener('wheel', e => {
          if (!e.ctrlKey && !e.metaKey) { hint(); return; } // plain wheel scrolls the page
          e.preventDefault();
          const p = P(e);
          zoomTo(p, p, Math.exp(-e.deltaY * 0.0015));
        }, { passive: false });
      }
      return marks;
    };
    draw.radius = 1;
    const stop = chart(el, o, draw);
    const offPrint = on(document, 'spark:print', () => { if (cur && S.a > 0.001) cur.settle(); }); // finish the layout before it goes on paper
    const offSeen = onVisible(el, v => { seen = v; if (v && resume) { resume(); resume = null; } }); // no work while off-screen
    return () => { cancel(); offPrint(); offSeen(); offPinch(); offData(); stop(); hint.stop(); gl.destroy(); };
  },
};
