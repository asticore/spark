/* beam — animated SVG connector beams between elements (integration diagrams).
   <div class="spark-beam" data-spark-links="#a>#hub|#b>#hub|#hub>#c">…nodes…</div>
   Selectors are scoped to the container. Options: curvature, speed (s), width, color, reverse. */
import { onVisible, motionOK, on, rafThrottle } from '../core.js';
import { relative, onResize } from './_dom.js';

const NS = 'http://www.w3.org/2000/svg';
const mk = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); p && p.appendChild(n); return n; };
let uid = 0;

export default {
  name: 'beam',
  selector: '.spark-beam',
  defaults: { links: '', curvature: 40, speed: 3, width: 2, color: '', reverse: false },
  init(el, o) {
    const q = s => { try { return el.querySelector(s); } catch (e) { return null; } };
    const L = o.links.split('|').map(s => s.split('>').map(x => x.trim())).filter(l => l.length === 2 && l[0] && l[1])
      .map(([a, b]) => [q(a), q(b)]).filter(l => l[0] && l[1]);
    if (!L.length) return;
    const unpin = relative(el);
    const motion = motionOK(), id = 'spark-beam-' + ++uid;
    const svg = mk('svg', { class: 'spark-beam__svg', 'aria-hidden': 'true' });
    svg.style.setProperty('--spark-beam-s', o.speed + 's');
    const parts = L.map((l, i) => {
      const g = mk('linearGradient', { id: id + i, gradientUnits: 'userSpaceOnUse' }, svg);
      const stops = o.color ? [o.color, o.color] : ['var(--sh-primary,#6366f1)', 'var(--sh-accent,#ec4899)'];
      stops.forEach((c, k) => mk('stop', { offset: k, style: 'stop-color:' + c }, g));
      const at = { class: 'spark-beam__path', stroke: `url(#${id + i})`, 'stroke-width': o.width, pathLength: 100 };
      const base = mk('path', { ...at, opacity: motion ? .18 : .6 }, svg);
      const run = motion && mk('path', { ...at, class: 'spark-beam__path spark-beam__run' + (o.reverse ? ' spark-beam__rev' : ''), 'stroke-dasharray': '25 200' }, svg);
      if (run) run.style.animationDelay = -(i * o.speed / 3) + 's';
      return { g, base, run };
    });
    el.appendChild(svg);

    const layout = () => {
      const r = el.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      L.forEach(([a, b], i) => {
        const pt = n => { const t = n.getBoundingClientRect(), w = t.width / 2, h = t.height / 2; return [t.left - r.left + w, t.top - r.top + h, w, h, n]; };
        const A = pt(a), B = pt(b), p = parts[i], qx = (A[0] + B[0]) / 2, qy = (A[1] + B[1]) / 2 - o.curvature;
        // start and end at the node's edge, not under its label
        const edge = ([x, y, w, h, n]) => {
          const dx = qx - x, dy = qy - y, u = Math.abs(dx / w), v = Math.abs(dy / h);
          const round = Math.abs(w - h) < 1 && parseFloat(getComputedStyle(n).borderTopLeftRadius) >= Math.min(50, w);
          const k = Math.max(1, round ? Math.hypot(u, v) : Math.max(u, v)) || 1;
          return [x + dx / k, y + dy / k];
        };
        const [ax, ay] = edge(A), [bx, by] = edge(B);
        const d = `M${ax},${ay} Q${qx},${qy} ${bx},${by}`;
        p.base.setAttribute('d', d); p.run && p.run.setAttribute('d', d);
        [['x1', ax], ['y1', ay], ['x2', bx], ['y2', by]].forEach(([k, v]) => p.g.setAttribute(k, v));
      });
    };
    const lay = rafThrottle(layout);
    layout();
    const offs = [on(window, 'resize', lay), onResize(lay, el, ...L.flat()), onVisible(el, v => svg.classList.toggle('is-paused', !v))];
    return () => { lay.cancel(); offs.forEach(f => f()); svg.remove(); unpin(); };
  },
};
