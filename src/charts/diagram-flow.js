/* diagram-flow — HTML-first diagrams: flowcharts, process, architecture, state machines, ER/UML.
   Nodes are real HTML children with ids; an SVG overlay draws the connectors behind them.
   <div class="spark-diagram-flow" data-spark-layout="auto" data-spark-edges="a>b|b>c:yes|c~>a">
     <div id="a" data-spark-shape="pill">Start</div> <div id="b" data-spark-shape="diamond">Ok?</div> …</div>
   Edges: a>b solid, a~>b dashed, a=>b thick, a<>b both ways; ":label"; ER cardinality ":1..n" (1, n, 0n, 01).
   Place nodes with data-spark-cell="col,row[,colspan,rowspan]" (+ data-spark-cols), or data-spark-layout="auto"
   (direction TB|LR), or swimlanes data-spark-lanes="A|B" + data-spark-lane on nodes. data-spark-group="Name" boxes nodes. */
import { on, onVisible, rafThrottle, motionOK, phrase } from '../core.js';
import { s, esc, palette } from './_lib.js';

const OPS = /^([^<~=>:\s][^<~=>:]*?)\s*(<>|~>|=>|>)\s*([^:]+?)\s*(?::(.*))?$/;
const CARD = /^(1|n|m|\*|0n|01)$/i;
const NORM = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] };
const OPP = { r: 'l', l: 'r', t: 'b', b: 't' };
const f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
let uid = 0;

function rounded(P, rad = 10) {
  let d = 'M' + f(P[0]);
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1], l1 = dist(a, b), l2 = dist(b, c), r = Math.min(rad, l1 / 2, l2 / 2);
    if (!l1 || !l2) continue;
    d += 'L' + f([b[0] + (a[0] - b[0]) * r / l1, b[1] + (a[1] - b[1]) * r / l1]) + 'Q' + f(b) + ' ' + f([b[0] + (c[0] - b[0]) * r / l2, b[1] + (c[1] - b[1]) * r / l2]);
  }
  return d + 'L' + f(P[P.length - 1]);
}

/* longest-path ranks; back edges (cycles) are ignored */
function rankOf(ids, edges) {
  const out = new Map(ids.map(i => [i, []])), st = new Map(), order = [], back = new Set();
  edges.forEach(e => out.has(e.a) && out.has(e.b) && out.get(e.a).push(e.b));
  const dfs = u => {
    st.set(u, 1);
    for (const v of out.get(u)) { if (st.get(v) === 1) back.add(u + '>' + v); else if (!st.get(v)) dfs(v); }
    st.set(u, 2); order.push(u);
  };
  ids.forEach(u => st.get(u) || dfs(u));
  const r = new Map(ids.map(i => [i, 0]));
  order.reverse().forEach(u => out.get(u).forEach(v => back.has(u + '>' + v) || r.set(v, Math.max(r.get(v), r.get(u) + 1))));
  return { r, back };
}

export default {
  name: 'diagram-flow',
  selector: '.spark-diagram-flow',
  lazy: true,
  defaults: { edges: '', layout: '', direction: 'TB', cols: 0, lanes: [], route: 'orth', flow: false, colors: [], title: '' },
  init(el, o) {
    const undo = [];
    // custom properties (--spark-n) need setProperty; plain camelCase properties can use assignment
    const put = (n, k, v) => (k[0] === '-' ? (v ? n.style.setProperty(k, v) : n.style.removeProperty(k)) : (n.style[k] = v));
    const set = (n, k, v) => { undo.push([n, k, k[0] === '-' ? n.style.getPropertyValue(k) : n.style[k]]); put(n, k, v); };
    const find = id => { try { return el.querySelector('#' + CSS.escape(id)); } catch (e) { return null; } };
    const nameOf = n => (n.getAttribute('aria-label') || (n.querySelector(':scope > b') || n).textContent).replace(/\s+/g, ' ').trim();
    const E = String(o.edges).split('|').map(p => { const m = p.trim().match(OPS); return m && { a: m[1], b: m[3], op: m[2], label: (m[4] || '').trim() }; }).filter(Boolean);
    const byId = new Map(), nodes = new Set();
    E.forEach(e => [e.a, e.b].forEach(id => { const n = find(id); if (n) { byId.set(id, n); nodes.add(n); } }));
    el.querySelectorAll('[data-spark-shape],[data-spark-lane]').forEach(n => { nodes.add(n); if (n.id) byId.set(n.id, n); });
    const edges = E.filter(e => byId.has(e.a) && byId.has(e.b) && e.a !== e.b);

    let restore = false;
    if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; restore = true; }
    const iso0 = el.style.isolation;
    el.style.isolation = 'isolate';
    const added = [];
    const addCls = (n, c) => { if (!n.classList.contains(c)) { n.classList.add(c); added.push([n, c]); } };
    addCls(el, 'spark-diagram');

    /* ---------- layout */
    const gridify = (c, cols) => {
      set(c, 'display', 'grid'); set(c, 'gridTemplateColumns', `repeat(${cols},minmax(min-content,1fr))`);
      set(c, 'justifyItems', 'center'); set(c, 'alignItems', 'center');
    };
    const cell = (n, c, r, cs = 1, rs = 1) => { set(n, 'gridColumn', `${c} / span ${cs}`); set(n, 'gridRow', `${r} / span ${rs}`); };
    const lanes = o.lanes;
    if (lanes.length || o.layout === 'auto') {
      // boxes: groups that hold nodes; `inside` lists the node ids of each. An edge to a box's own id counts for all of its nodes.
      const all = [...byId.keys()], boxes = [...el.querySelectorAll('[data-spark-group]')];
      const inside = new Map(boxes.map(W => [W, all.filter(id => byId.get(id) !== W && W.contains(byId.get(id)) && !byId.get(id).hasAttribute('data-spark-group'))]).filter(x => x[1].length));
      const ids = all.filter(id => !inside.has(byId.get(id)));
      const ends = id => inside.get(byId.get(id)) || [id];
      const links = edges.flatMap(e => ends(e.a).flatMap(a => ends(e.b).filter(x => x !== a && !(ends(e.a).includes(x) || ends(e.b).includes(a))).map(x => ({ a, b: x }))));
      const owner = n => { const p = n.parentElement.closest('[data-spark-group]'); return inside.has(p) ? p : el; };
      const { r, back } = rankOf(ids, links);
      const R = Math.max(0, ...r.values());
      const layers = Array.from({ length: R + 1 }, () => []);
      ids.forEach(i => layers[r.get(i)].push(i));
      const pos = new Map(), fw = links.filter(e => !back.has(e.a + '>' + e.b));
      const order = (li, down) => {
        const L = layers[li], b = new Map(L.map(id => {
          const ns = fw.map(e => (down ? (e.b === id ? e.a : null) : (e.a === id ? e.b : null))).filter(x => x != null);
          return [id, ns.length ? ns.reduce((a, x) => a + pos.get(x), 0) / ns.length : pos.get(id)];
        }));
        L.sort((x, y) => b.get(x) - b.get(y)); L.forEach((id, k) => pos.set(id, k));
      };
      layers.forEach(L => L.forEach((id, k) => pos.set(id, k)));
      for (let i = 0; i < 3; i++) { for (let l = 1; l <= R; l++) order(l, true); for (let l = R - 1; l >= 0; l--) order(l, false); }
      // the nodes and boxes directly inside X
      const unitsOf = X => [...ids.filter(id => owner(byId.get(id)) === X).map(id => ({ n: byId.get(id), ids: [id] })), ...[...inside].filter(([W]) => owner(W) === X).map(([W, m]) => ({ n: W, ids: m, box: true }))];
      const range = (L, m) => { const v = L.map(id => m.get(id)); return [Math.min(...v), Math.max(...v)]; };
      const boxed = (W, cols, rows) => {
        set(W, 'justifySelf', 'stretch'); set(W, 'alignSelf', 'stretch');
        gridify(W, cols); set(W, 'gridTemplateRows', rows);
      };
      if (lanes.length) {
        const laneOf = n => { const h = n.closest('[data-spark-lane]'), v = h && el.contains(h) ? h.dataset.sparkLane : '', i = lanes.indexOf(v); return Math.min(lanes.length - 1, i >= 0 ? i : Math.max(0, (parseInt(v, 10) || 1) - 1)); };
        const own = id => parseInt(byId.get(id).dataset.sparkCell, 10) || 0; // the author's column
        const lane = new Map(ids.map(id => [id, laneOf(byId.get(id))])), col = new Map(ids.map(id => [id, own(id) || r.get(id) + 1]));
        /* Columns follow the flow. A node or box that would land on another one moves right, and takes what follows it along. */
        const settle = X => {
          const U = unitsOf(X), done = [];
          U.forEach(u => { if (u.box) settle(u.n); u.fixed = !u.box && own(u.ids[0]); u.l = range(u.ids, lane); u.c = range(u.ids, col); u.p = pos.get(u.ids[0]); });
          U.sort((a, b) => !!b.fixed - !!a.fixed || a.c[0] - b.c[0] || a.p - b.p).forEach(u => {
            let d = 0;
            if (!u.fixed) {
              fw.forEach(e => { if (u.ids.includes(e.b) && !own(e.a) && done.some(v => v.ids.includes(e.a))) d = Math.max(d, col.get(e.a) + 1 - col.get(e.b)); });
              while (done.some(v => u.c[0] + d <= v.c[1] && u.c[1] + d >= v.c[0] && u.l[0] <= v.l[1] && u.l[1] >= v.l[0])) d++;
            }
            u.ids.forEach(id => col.set(id, col.get(id) + d));
            u.c = [u.c[0] + d, u.c[1] + d]; done.push(u);
          });
        };
        settle(el);
        const fill = (X, c0, l0) => unitsOf(X).forEach(u => {
          if (u.n.parentElement !== X) return;
          const c = range(u.ids, col), l = range(u.ids, lane), cs = c[1] - c[0] + 1, rs = l[1] - l[0] + 1;
          cell(u.n, c[0] - c0 + 1, l[0] - l0 + 1, cs, rs);
          if (!u.box) return;
          boxed(u.n, cs, `repeat(${rs},minmax(0,1fr))`);
          set(u.n, 'gridTemplateColumns', 'subgrid'); set(u.n, 'gridTemplateRows', 'subgrid'); // line up with the lanes; ignored by browsers without subgrid
          fill(u.n, c[0], l[0]);
        });
        fill(el, 1, 0);
        gridify(el, Math.max(R + 1, ...col.values())); set(el, 'gridTemplateRows', `repeat(${lanes.length},minmax(var(--spark-lane-h,5.5rem),auto))`);
        addCls(el, 'spark-diagram--lanes');
      } else {
        const LR = /^l/i.test(o.direction), rel = id => (pos.get(id) + 0.5) / layers[r.get(id)].length;
        /* Every node (2 tracks wide) and every box gets tracks of its own for all the ranks it covers, so boxes can't overlap.
           Packed once towards the start and once towards the end; halfway between the two is centred and still free of overlap. */
        const pack = X => {
          const U = unitsOf(X);
          U.forEach(u => { u.in = u.box && pack(u.n); u.w = u.box ? u.in.w : 2; u.r = range(u.ids, r); u.k = u.ids.reduce((a, id) => a + rel(id), 0) / u.ids.length; });
          U.sort((a, b) => a.k - b.k);
          const hit = (a, b) => a.r[0] <= b.r[1] && a.r[1] >= b.r[0];
          U.forEach((u, i) => { u.lo = Math.max(0, ...U.slice(0, i).filter(v => hit(u, v)).map(v => v.lo + v.w)); });
          const w = Math.max(0, ...U.map(u => u.lo + u.w));
          for (let i = U.length - 1; i >= 0; i--) U[i].hi = Math.min(w, ...U.slice(i + 1).filter(v => hit(U[i], v)).map(v => v.hi)) - U[i].w;
          return { U, w };
        };
        const fill = (X, { U }, r0) => U.forEach(u => {
          if (u.n.parentElement !== X) return;
          const at = (u.lo + u.hi) / 2 + 1, k = u.r[0] - r0 + 1, len = u.r[1] - u.r[0] + 1;
          if (LR) cell(u.n, k, at, len, u.w); else cell(u.n, at, k, u.w, len);
          if (!u.box) return;
          boxed(u.n, LR ? len : u.w, `repeat(${LR ? u.w : len},auto)`);
          fill(u.n, u.in, u.r[0]);
        });
        const P = pack(el);
        fill(el, P, 0);
        gridify(el, LR ? R + 1 : P.w);
        if (LR) set(el, 'gridTemplateRows', `repeat(${P.w},auto)`);
      }
    } else {
      [el, ...el.querySelectorAll('[data-spark-group]')].forEach(c => {
        const kids = [...c.children].filter(k => k.dataset.sparkCell);
        let cols = parseInt(c.dataset.sparkCols, 10) || o.cols * (c === el) || 0;
        kids.forEach(k => {
          const m = k.dataset.sparkCell.split(',').map(x => parseInt(x, 10));
          cell(k, m[0] || 1, m[1] || 1, m[2] || 1, m[3] || 1); cols = Math.max(cols, (m[0] || 1) + (m[2] || 1) - 1);
        });
        if (cols) gridify(c, cols);
      });
    }

    /* ---------- node semantics */
    const colors = palette(el, o, 7);
    nodes.forEach(n => {
      addCls(n, 'spark-diagram__node');
      const t = n.dataset.sparkTone;
      if (t && /^[1-7]$/.test(t)) set(n, '--spark-n', colors[t - 1]);
      if (!n.hasAttribute('tabindex') && !n.matches('a[href],button,input,select,textarea,[contenteditable]')) { n.setAttribute('tabindex', '0'); undo.push([n, 'tabindex', null]); }
    });
    const attrs = [];
    const setAttr = (n, k, v) => { if (!n.hasAttribute(k)) { n.setAttribute(k, v); attrs.push([n, k]); } };
    nodes.forEach(n => n.hasAttribute('aria-label') && n.matches('div,span,p') && setAttr(n, 'role', 'group')); // a name needs a role
    setAttr(el, 'role', 'group');
    setAttr(el, 'aria-label', o.title || phrase('Diagram'));

    /* ---------- svg + screen-reader list */
    const svg = s('svg', { class: 'spark-diagram__svg', 'aria-hidden': 'true' });
    const mid = 'spark-dg-' + ++uid;
    el.appendChild(svg);
    const sr = document.createElement('ul');
    sr.className = 'spark-chart__sr spark-diagram__sr';
    sr.innerHTML = edges.map(e => `<li>${esc(nameOf(byId.get(e.a)))} → ${esc(nameOf(byId.get(e.b)))}${e.label ? ' (' + esc(e.label) + ')' : ''}</li>`).join('');
    el.appendChild(sr);

    const ed = [];
    let hl = null;
    const apply = () => {
      el.classList.toggle('is-focus', !!hl);
      nodes.forEach(n => n.classList.toggle('is-hl', !!hl && hl.n.has(n)));
      ed.forEach(x => x.g.classList.toggle('is-hl', !!hl && hl.e.has(x.i)));
    };
    const focusNode = n => {
      const hn = new Set([n]), he = new Set();
      edges.forEach((e, i) => { if (byId.get(e.a) === n || byId.get(e.b) === n) { he.add(i); hn.add(byId.get(e.a)); hn.add(byId.get(e.b)); } });
      hl = { n: hn, e: he }; apply();
    };
    const clear = () => { if (hl) { hl = null; apply(); } };

    const draw = () => {
      // too narrow for the nodes: scroll sideways instead of squashing them
      svg.style.inlineSize = '';
      el.classList.remove('spark-diagram--wide');
      if (el.scrollWidth > el.clientWidth + 1) el.classList.add('spark-diagram--wide');
      const wide = el.classList.contains('spark-diagram--wide');
      const r = el.getBoundingClientRect(), ox = r.left + el.clientLeft - el.scrollLeft, oy = r.top + el.clientTop, W = wide ? el.scrollWidth : el.clientWidth, H = el.clientHeight;
      if (wide) svg.style.inlineSize = W + 'px';
      const rc = new Map();
      byId.forEach((n, id) => { const q = n.getBoundingClientRect(); rc.set(id, { l: q.left - ox, t: q.top - oy, r: q.right - ox, b: q.bottom - oy, cx: (q.left + q.right) / 2 - ox, cy: (q.top + q.bottom) / 2 - oy }); });
      const cs = getComputedStyle(el);
      const tracks = lanes.length ? cs.gridTemplateRows.split(' ').map(parseFloat) : [];
      const gap = parseFloat(cs.rowGap) || 0, pt = parseFloat(cs.paddingTop) || 0, pl = parseFloat(cs.paddingLeft) || 0;
      const tone = edges.map(e => getComputedStyle(byId.get(e.a)).getPropertyValue('--spark-n').trim());

      /* sides + port spreading */
      const sides = edges.map(e => {
        const a = rc.get(e.a), b = rc.get(e.b), gx = Math.max(b.l - a.r, a.l - b.r), gy = Math.max(b.t - a.b, a.t - b.b);
        const h = gx > 0 && gx >= gy ? true : gy > 0 ? false : Math.abs(b.cx - a.cx) > Math.abs(b.cy - a.cy);
        const sa = h ? (b.cx >= a.cx ? 'r' : 'l') : (b.cy >= a.cy ? 'b' : 't');
        return [sa, OPP[sa]];
      });
      const route = String(o.route).toLowerCase();
      const port = (n, side, d) => side === 'r' ? [n.r, n.cy + d] : side === 'l' ? [n.l, n.cy + d] : side === 'b' ? [n.cx + d, n.b] : [n.cx + d, n.t];
      const elbow = (p1, p2, hz) => { const m = hz ? (p1[0] + p2[0]) / 2 : (p1[1] + p2[1]) / 2; return Math.abs(hz ? p1[1] - p2[1] : p1[0] - p2[0]) < 1 ? [p1, p2] : hz ? [p1, [m, p1[1]], [m, p2[1]], p2] : [p1, [p1[0], m], [p2[0], m], p2]; };
      /* Orthogonal edges that would run through another node detour around the outside of the nodes they cross
         (right side for vertical flow, below for horizontal flow), keeping inside the diagram box where it fits. */
      const blocked = (P, ia, ib) => {
        const A = rc.get(ia), B = rc.get(ib), within = (q, c) => c.cx > q.l && c.cx < q.r && c.cy > q.t && c.cy < q.b;
        for (let k = 1; k < P.length; k++) {
          const x0 = Math.min(P[k - 1][0], P[k][0]), x1 = Math.max(P[k - 1][0], P[k][0]), y0 = Math.min(P[k - 1][1], P[k][1]), y1 = Math.max(P[k - 1][1], P[k][1]);
          for (const [id, q] of rc) if (id !== ia && id !== ib && !within(q, A) && !within(q, B) && x1 > q.l + 2 && x0 < q.r - 2 && y1 > q.t + 2 && y0 < q.b - 2) return true;
        }
        return false;
      };
      // detoured edges leave from another side, so they take no room among the ports here
      const away = edges.map((e, i) => route !== 'straight' && route !== 'curve' && blocked(elbow(port(rc.get(e.a), sides[i][0], 0), port(rc.get(e.b), sides[i][1], 0), /[rl]/.test(sides[i][0])), e.a, e.b));
      const ports = new Map();
      edges.forEach((e, i) => away[i] || [[e.a, 0, e.b], [e.b, 1, e.a]].forEach(([id, end, other]) => {
        const k = id + ':' + sides[i][end], o2 = rc.get(other), v = /[rl]/.test(sides[i][end]) ? o2.cy : o2.cx;
        (ports.get(k) || ports.set(k, []).get(k)).push([i, end, v]);
      }));
      const off = edges.map(() => [0, 0]);
      ports.forEach(L => { L.sort((x, y) => x[2] - y[2]); L.forEach(([i, end], k) => { off[i][end] = (k - (L.length - 1) / 2) * Math.min(14, 60 / L.length); }); });

      /* writes */
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.textContent = '';
      const defs = s('defs', {}, svg);
      const mk = s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, defs);
      s('path', { d: 'M0,1 L9,5 L0,9 z', fill: 'context-stroke' }, mk);
      if (tracks.length) {
        const g = s('g', { class: 'spark-diagram__lanes' }, svg);
        let y = pt;
        tracks.forEach((h, i) => {
          const y0 = i ? y - gap / 2 : 0, y1 = i === tracks.length - 1 ? H : y + h + gap / 2;
          s('rect', { class: 'spark-diagram__lane', x: 0, y: y0, width: W, height: y1 - y0 }, g);
          const words = String(lanes[i]).split(/\s+/), lines = []; let cur = '';
          words.forEach(w => { if ((cur + ' ' + w).trim().length > 13 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
          lines.push(cur);
          const t = s('text', { class: 'spark-diagram__lane-label', x: 14, y: (y0 + y1) / 2 - (lines.length - 1) * 8 }, g);
          lines.forEach((ln, k) => { const sp = s('tspan', { x: 14, dy: k ? 16 : 0 }, t); sp.textContent = ln; });
          y += h + gap;
        });
        s('line', { class: 'spark-diagram__lane-sep', x1: pl - 14, x2: pl - 14, y1: 0, y2: H }, g);
      }
      ed.length = 0;
      let lanesUsed = 0;
      edges.forEach((e, i) => {
        const a = rc.get(e.a), b = rc.get(e.b);
        let [sa, sb] = sides[i];
        let p1 = port(a, sa, off[i][0]), p2 = port(b, sb, off[i][1]), hz = /[rl]/.test(sa);
        let d;
        if (route === 'straight') d = 'M' + f(p1) + 'L' + f(p2);
        else if (route === 'curve') {
          const k = Math.max(30, dist(p1, p2) / 2), n1 = NORM[sa], n2 = NORM[sb];
          d = `M${f(p1)}C${f([p1[0] + n1[0] * k, p1[1] + n1[1] * k])} ${f([p2[0] + n2[0] * k, p2[1] + n2[1] * k])} ${f(p2)}`;
        } else {
          let P = elbow(p1, p2, hz);
          if (away[i] || blocked(P, e.a, e.b)) {
            // detour round the outside of every node the straight route would cross: right of them (vertical flow) or below (horizontal)
            const lo = hz ? Math.min(a.l, b.l) : Math.min(a.t, b.t), hi = hz ? Math.max(a.r, b.r) : Math.max(a.b, b.b);
            const span = [...rc.values()].filter(q => (hz ? q.r > lo && q.l < hi : q.b > lo && q.t < hi));
            const far = Math.max(...span.map(q => (hz ? q.b : q.r))), near = Math.min(...span.map(q => (hz ? q.t : q.l))), room = hz ? H : W, lane = 16 + 9 * lanesUsed++;
            const after = far + lane <= room - 2 || near - lane < 2, out = after ? far + lane : near - lane;
            sa = sb = hz ? (after ? 'b' : 't') : (after ? 'r' : 'l');
            p1 = port(a, sa, 0); p2 = port(b, sb, 0);
            P = hz ? [p1, [p1[0], out], [p2[0], out], p2] : [p1, [out, p1[1]], [out, p2[1]], p2];
          }
          d = P.length === 2 ? 'M' + f(p1) + 'L' + f(p2) : rounded(P);
        }
        const g = s('g', { class: 'spark-diagram__edge', 'data-i': i }, svg);
        if (tone[i]) g.style.setProperty('--c', tone[i]);
        s('path', { class: 'spark-diagram__hit', d }, g);
        const er = e.label.split('..');
        const isER = er.length === 2 && CARD.test(er[0]) && CARD.test(er[1]);
        const line = s('path', { class: 'spark-diagram__line', d }, g);
        if (e.op === '~>') line.setAttribute('stroke-dasharray', '6 5');
        if (e.op === '=>') line.setAttribute('stroke-width', 3.4);
        if (!isER) { line.setAttribute('marker-end', `url(#${mid})`); if (e.op === '<>') line.setAttribute('marker-start', `url(#${mid})`); }
        else [[p1, sa, er[0]], [p2, sb, er[1]]].forEach(([p, sd, tk]) => {
          const n = NORM[sd], pp = [-n[1], n[0]], at = (u, v = 0) => [p[0] + n[0] * u + pp[0] * v, p[1] + n[1] * u + pp[1] * v];
          const t = tk.toLowerCase(), many = /[nm*]/.test(t), zero = t[0] === '0';
          let m = '';
          if (many) m += `M${f(at(11, 0))}L${f(at(0, 6))}M${f(at(11, 0))}L${f(at(0, -6))}M${f(at(11, 0))}L${f(at(0, 0))}`;
          else m += `M${f(at(8, 6))}L${f(at(8, -6))}`;
          if (t === '1') m += `M${f(at(12, 6))}L${f(at(12, -6))}`;
          s('path', { class: 'spark-diagram__er', d: m }, g);
          if (zero) { const c = at(many ? 17 : 15); s('circle', { class: 'spark-diagram__er spark-diagram__er--o', cx: c[0], cy: c[1], r: 4 }, g); }
        });
        let len = 0;
        try { len = line.getTotalLength(); } catch (x) { /* detached */ }
        if (e.label && !isER && len) {
          const m = line.getPointAtLength(len / 2), w = e.label.length * 6.4 + 14;
          const lx = Math.max(m.x - w / 2 + 8, Math.min(W - w / 2, m.x)); // kept inside the diagram, but never off its line
          const lb = s('g', { class: 'spark-diagram__lbl' }, g);
          s('rect', { x: lx - w / 2, y: m.y - 9, width: w, height: 18, rx: 9 }, lb);
          s('text', { x: lx, y: m.y }, lb).textContent = e.label;
        }
        if (o.flow && motionOK() && len) {
          const c = s('circle', { class: 'spark-diagram__dot', r: 3 }, g);
          const am = s('animateMotion', { dur: Math.max(1.6, len / 80) + 's', repeatCount: 'indefinite', begin: -(i * 0.7) + 's', path: d }, c);
          am.setAttribute('rotate', '0');
        }
        ed.push({ g, i });
      });
      apply();
    };
    const lay = rafThrottle(draw);
    draw();

    /* ---------- interaction */
    const nodeOf = t => { const n = t.closest && t.closest('.spark-diagram__node'); return n && el.contains(n) ? n : null; };
    const select = n => el.dispatchEvent(new CustomEvent('spark:select', { bubbles: true, detail: { id: n.id, label: nameOf(n), index: [...nodes].indexOf(n) } }));
    const offs = [
      on(el, 'pointerover', e => {
        const n = nodeOf(e.target);
        if (n) return focusNode(n);
        const g = e.target.closest && e.target.closest('.spark-diagram__edge');
        if (g) { const i = +g.dataset.i, x = edges[i]; hl = { n: new Set([byId.get(x.a), byId.get(x.b)]), e: new Set([i]) }; apply(); } else clear();
      }),
      on(el, 'pointerleave', clear),
      on(el, 'focusin', e => { const n = nodeOf(e.target); n ? focusNode(n) : clear(); }),
      on(el, 'focusout', clear),
      on(el, 'click', e => { const n = nodeOf(e.target); if (n) select(n); }),
      on(el, 'keydown', e => {
        const n = nodeOf(e.target);
        if (n && n === e.target && (e.key === 'Enter' || e.key === ' ') && !n.matches('a,button')) { e.preventDefault(); select(n); }
      }),
      on(window, 'resize', lay),
    ];
    // SMIL flow dots keep running off-screen: pause them while the diagram is out of view
    offs.push(onVisible(el, v => { try { v ? svg.unpauseAnimations() : svg.pauseAnimations(); } catch (_) {} }));
    let ro;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(lay); ro.observe(el); nodes.forEach(n => ro.observe(n)); }

    return () => {
      lay.cancel(); ro && ro.disconnect(); offs.forEach(x => x());
      svg.remove(); sr.remove();
      attrs.forEach(([n, k]) => n.removeAttribute(k));
      undo.reverse().forEach(([n, k, v]) => (k === 'tabindex' ? n.removeAttribute('tabindex') : put(n, k, v)));
      added.forEach(([n, c]) => n.classList.remove(c));
      nodes.forEach(n => n.classList.remove('is-hl'));
      el.classList.remove('is-focus', 'spark-diagram--wide');
      el.style.isolation = iso0;
      if (restore) el.style.position = '';
    };
  },
};
