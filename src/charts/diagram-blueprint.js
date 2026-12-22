/* diagram-blueprint — service blueprint: lanes × steps with labelled lines of interaction / visibility.
   Cards are your own elements, placed by data-spark-lane + data-spark-step; edges draw elbow connectors.
   <div class="spark-diagram-blueprint" data-spark-steps="Find|Book|Arrive" data-spark-edges="a>b|b>c|b~>d">
     <div id="a" data-spark-lane="Customer actions" data-spark-step="1">Searches</div>
     <div id="b" data-spark-lane="Frontstage" data-spark-step="2">Takes booking</div> …</div>
   Lanes default to Evidence, Customer actions, Frontstage, Backstage, Support with the three classic lines. */
import { s } from './_lib.js';
import { rafThrottle } from '../core.js';

const LANES = ['Evidence', 'Customer actions', 'Frontstage', 'Backstage', 'Support'];
const LINES = ['1:Line of interaction', '2:Line of visibility', '3:Line of internal interaction'];
const OP = /^([\w-]+)\s*(~?>)\s*([\w-]+)$/;
let uid = 0;

export default {
  name: 'diagram-blueprint',
  selector: '.spark-diagram-blueprint',
  lazy: true,
  defaults: { lanes: [], steps: [], lines: [], edges: '', title: '' },
  init(el, o) {
    const cards = [...el.querySelectorAll(':scope > [data-spark-lane]')];
    if (!cards.length) return;
    const custom = o.lanes.length > 0;
    const lanes = custom ? o.lanes : LANES;
    const lines = (o.lines.length || custom ? o.lines : LINES).map(l => { const m = String(l).match(/^(\d+)\s*:\s*(.*)$/); return m && [+m[1], m[2]]; }).filter(Boolean);
    const laneOf = c => { const v = c.getAttribute('data-spark-lane').trim(), i = lanes.findIndex(n => n.toLowerCase() === v.toLowerCase()); return i >= 0 ? i : Math.min(lanes.length, Math.max(1, parseInt(v, 10) || 1)) - 1; };
    const raw = c => (c.getAttribute('data-spark-step') || '1').trim();
    let steps = o.steps.slice();
    if (!steps.length) { const n = Math.max(1, ...cards.map(c => parseInt(raw(c), 10) || 1)); steps = Array.from({ length: Math.min(n, 60) }, (_, i) => String(i + 1)); }
    const stepOf = c => { const v = raw(c), i = steps.findIndex(n => n.toLowerCase() === v.toLowerCase()); return i >= 0 ? i : Math.min(steps.length, Math.max(1, parseInt(v, 10) || 1)) - 1; };
    const pos = cards.map(c => [laneOf(c), stepOf(c)]);
    // sub-rows per lane = most cards sharing one cell
    const used = new Map(), sub = cards.map((_, i) => { const k = pos[i].join(); const n = used.get(k) || 0; used.set(k, n + 1); return n; });
    const rows = lanes.map((_, l) => Math.max(1, ...cards.map((_c, i) => (pos[i][0] === l ? sub[i] + 1 : 0))));
    const r0 = []; rows.reduce((a, n, l) => { r0[l] = a; return a + n; }, 2);

    const made = [];
    const mk = (cls, text, area) => {
      const n = document.createElement('div');
      n.className = cls; n.style.gridArea = area;
      if (text != null) n.textContent = text;
      el.appendChild(n); made.push(n);
      return n;
    };
    const S = steps.length;
    steps.forEach((t, i) => mk('spark-bp__step', t, `1 / ${i + 2}`));
    lanes.forEach((t, l) => {
      mk('spark-bp__band' + (l % 2 ? ' is-alt' : ''), null, `${r0[l]} / 1 / span ${rows[l]} / -1`);
      mk('spark-bp__lane', t, `${r0[l]} / 1 / span ${rows[l]} / 2`);
    });
    lines.forEach(([after, text]) => {
      if (after < 1 || after >= lanes.length) return;
      const r = mk('spark-bp__rule', null, `${r0[after]} / 1 / span 1 / -1`);
      r.setAttribute('aria-hidden', 'true');
      r.appendChild(document.createElement('span')).textContent = text;
    });
    const saved = cards.map(c => c.style.gridArea);
    cards.forEach((c, i) => { c.classList.add('spark-bp__card'); c.style.gridArea = `${r0[pos[i][0]] + sub[i]} / ${pos[i][1] + 2}`; });
    el.style.setProperty('--spark-bp-cols', S);
    const label = o.title || el.getAttribute('aria-label');
    const wasRole = el.getAttribute('role'), wasLabel = el.getAttribute('aria-label');
    if (!wasRole) el.setAttribute('role', 'group');
    if (label) el.setAttribute('aria-label', label);
    const pos0 = getComputedStyle(el).position === 'static' ? (el.style.position || '') : null;
    if (pos0 !== null) el.style.position = 'relative';
    el.classList.add('spark-blueprint-on');

    /* connectors */
    const byId = new Map(cards.filter(c => c.id).map(c => [c.id, c]));
    const E = String(o.edges).split('|').map(p => p.trim().match(OP)).filter(m => m && byId.has(m[1]) && byId.has(m[3]) && m[1] !== m[3]);
    const mid = 'spark-bp' + ++uid;
    let svg = null, sr = null;
    if (E.length) {
      svg = s('svg', { class: 'spark-bp__links', 'aria-hidden': 'true', focusable: 'false' });
      const mrk = s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('defs', {}, svg));
      s('path', { d: 'M0,1 L10,5 L0,9 z', fill: 'currentColor' }, mrk);
      const paths = E.map(m => s('path', { class: 'spark-bp__edge', fill: 'none', 'marker-end': `url(#${mid})`, 'stroke-dasharray': m[2] === '~>' ? '5 4' : null }, svg));
      el.prepend(svg);
      sr = document.createElement('ul'); sr.className = 'spark-bp__sr';
      E.forEach(m => { const li = document.createElement('li'); li.textContent = `${byId.get(m[1]).textContent.trim()} → ${byId.get(m[3]).textContent.trim()}`; sr.appendChild(li); });
      el.appendChild(sr);
      var draw = () => {
        const W = el.scrollWidth, H = el.scrollHeight;
        svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        const R = n => ({ l: n.offsetLeft, t: n.offsetTop, r: n.offsetLeft + n.offsetWidth, b: n.offsetTop + n.offsetHeight });
        E.forEach((m, i) => {
          const a = R(byId.get(m[1])), b = R(byId.get(m[3])), ay = (a.t + a.b) / 2, by = (b.t + b.b) / 2, ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2;
          let d;
          if (Math.abs(ax - bx) < 6) d = b.t >= a.b ? `M${ax},${a.b}V${b.t}` : `M${ax},${a.t}V${b.b}`;
          else if (b.l >= a.r) { const x = a.r + 12; d = Math.abs(ay - by) < 2 ? `M${a.r},${ay}H${b.l}` : `M${a.r},${ay}H${x}V${by}H${b.l}`; }
          else if (b.r <= a.l) { const x = a.l - 12; d = Math.abs(ay - by) < 2 ? `M${a.l},${ay}H${b.r}` : `M${a.l},${ay}H${x}V${by}H${b.r}`; }
          else d = `M${ax},${a.b}V${b.t}`;
          paths[i].setAttribute('d', d);
        });
      };
      var rs = rafThrottle(draw);
      draw();
    }
    const ro = svg && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(rs) : null;
    ro && ro.observe(el);
    return () => {
      ro && ro.disconnect(); rs && rs.cancel();
      made.forEach(n => n.remove());
      svg && svg.remove(); sr && sr.remove();
      cards.forEach((c, i) => { c.style.gridArea = saved[i]; c.classList.remove('spark-bp__card'); });
      el.style.removeProperty('--spark-bp-cols');
      if (pos0 !== null) el.style.position = pos0;
      if (!wasRole) el.removeAttribute('role');
      if (wasLabel == null) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', wasLabel);
      el.classList.remove('spark-blueprint-on');
    };
  },
};
