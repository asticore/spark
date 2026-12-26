/* diagram-wardley — Wardley map: value chain (y) against evolution (x), links, inertia and planned movement.
   <div class="spark-diagram-wardley" data-spark-height="420"><script type="application/json">
     {"components":[{"name":"Customer","evolution":.7,"visibility":.95},{"name":"Cup of tea","evolution":.6,"visibility":.75,"to":.9}],
      "links":[{"from":"Customer","to":"Cup of tea"}]}</script></div>
   Hover or focus a component to highlight what it connects to. `to` draws a movement arrow; `inertia` a bar. */
import { s } from './_lib.js';
import { motionOK, rafThrottle, phrase } from '../core.js';

const EDGE4 = [0, .17, .4, .7, 1];
const fitText = (t, w, ch) => { // "Product (+ rental)" -> "Product" -> "Prod…"
  const max = Math.floor(w / ch), a = t.length > max ? t.replace(/\s*\(.*$/, '') : t;
  return a.length > max ? a.slice(0, Math.max(1, max - 1)) + '…' : a;
};
const c01 = v => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0; };

export default {
  name: 'diagram-wardley',
  selector: '.spark-diagram-wardley',
  lazy: true,
  defaults: { data: '', stages: ['Genesis', 'Custom', 'Product', 'Commodity'], height: 420, animate: true, title: '', xLabel: 'Evolution', yLabel: 'Value chain' },
  init(el, o) {
    let model = {};
    try {
      const j = el.querySelector(':scope > script[type="application/json"]');
      model = JSON.parse(o.data || (j && j.textContent) || '{}') || {};
    } catch (err) { console.warn('[spark] wardley data', err); }
    const comps = (Array.isArray(model.components) ? model.components : []).filter(c => c && c.name != null).map(c => ({
      name: String(c.name), e: c01(c.evolution), v: c01(c.visibility), inertia: !!c.inertia, to: c.to == null && c.move == null ? null : c01(c.to ?? c.move), tone: typeof c.tone === 'string' ? c.tone : '',
    }));
    const byName = new Map(comps.map((c, i) => [c.name, i]));
    const links = (Array.isArray(model.links) ? model.links : []).map(l => l && [byName.get(String(l.from)), byName.get(String(l.to))]).filter(l => l && l[0] != null && l[1] != null && l[0] !== l[1]);
    if (!comps.length) return;
    const stages = o.stages.length ? o.stages.map(x => phrase(x)) : EDGE4.slice(1).map(() => '');
    const bounds = stages.length === 4 ? EDGE4 : stages.map((_, i) => i / stages.length).concat(1);
    const deps = comps.map((_, i) => links.filter(l => l[0] === i).map(l => comps[l[1]].name));
    const uid = 'spark-wm' + Math.random().toString(36).slice(2, 7);
    const H = Math.max(200, o.height | 0 || 420);
    let svg, W = 0, timer = 0;
    el.classList.add('spark-wardley-on');

    function draw(first) {
      W = Math.max(280, el.clientWidth);
      if (svg) svg.remove();
      svg = s('svg', { class: 'spark-wardley__svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': o.title || el.getAttribute('aria-label') || phrase('Wardley map'), focusable: 'false' });
      el.appendChild(svg);
      const pl = 44, pr = 14, pt = 12, pb = 34, iw = W - pl - pr, ih = H - pt - pb;
      const X = e => pl + e * iw, Y = v => pt + (1 - v) * ih;
      const defs = s('defs', {}, svg);
      const mk = s('marker', { id: uid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      s('path', { d: 'M0,1 L10,5 L0,9 z', fill: 'currentColor' }, mk);
      const mv = mk.cloneNode(true);
      mv.id = uid + 'm'; mv.setAttribute('class', 'spark-wardley__tip'); defs.appendChild(mv);
      const ax = s('g', { class: 'spark-wardley__axis', 'aria-hidden': 'true' }, svg);
      s('path', { d: `M${pl},${pt}V${pt + ih}H${pl + iw}`, class: 'spark-wardley__line', fill: 'none', 'marker-start': `url(#${uid})`, 'marker-end': `url(#${uid})` }, ax);
      stages.forEach((name, i) => {
        if (i) s('line', { x1: X(bounds[i]), x2: X(bounds[i]), y1: pt, y2: pt + ih, class: 'spark-wardley__stage' }, ax);
        s('text', { x: X((bounds[i] + bounds[i + 1]) / 2), y: pt + ih + 16, 'text-anchor': 'middle', style: W < 420 ? 'font-size:10px' : null }, ax).textContent = fitText(name, (bounds[i + 1] - bounds[i]) * iw, W < 420 ? 5.2 : 6.2);
      });
      s('text', { x: pl + iw, y: H - 4, 'text-anchor': 'end', class: 'spark-wardley__title' }, ax).textContent = phrase(o.xLabel) + ' →';
      const yt = s('text', { x: 12, y: pt + ih / 2, 'text-anchor': 'middle', transform: `rotate(-90 12 ${pt + ih / 2})`, class: 'spark-wardley__title' }, ax);
      yt.textContent = phrase(o.yLabel);
      s('text', { x: pl - 6, y: pt + 10, 'text-anchor': 'end' }, ax).textContent = phrase('Visible');
      s('text', { x: pl - 6, y: pt + ih, 'text-anchor': 'end' }, ax).textContent = phrase('Hidden');

      const lg = s('g', { class: 'spark-wardley__links', 'aria-hidden': 'true' }, svg);
      const lk = links.map(([a, b]) => s('line', { x1: X(comps[a].e), y1: Y(comps[a].v), x2: X(comps[b].e), y2: Y(comps[b].v), class: 'spark-wardley__link' }, lg));
      comps.forEach((c, i) => {
        if (c.to == null || c.to === c.e) return;
        const dir = Math.sign(c.to - c.e), x1 = X(c.e) + 9 * dir, x2 = X(c.to);
        if (Math.abs(x2 - X(c.e)) < 14) return;
        s('circle', { cx: x2, cy: Y(c.v), r: 6, class: 'spark-wardley__ghost' }, lg);
        s('line', { x1, y1: Y(c.v), x2: x2 - 8 * dir, y2: Y(c.v), class: 'spark-wardley__move', 'marker-end': `url(#${uid}m)` }, lg);
      });
      const nodes = comps.map((c, i) => {
        const g = s('g', { class: 'spark-wardley__node', tabindex: 0, role: 'img', style: `--i:${i}`,
          'aria-label': phrase('{0}: evolution {1}%, visibility {2}%', c.name, Math.round(c.e * 100), Math.round(c.v * 100)) + (deps[i].length ? ', ' + phrase('depends on {0}', deps[i].join(', ')) : '') + (c.to != null ? ', ' + phrase('planned to evolve to {0}%', Math.round(c.to * 100)) : '') }, svg);
        if (c.tone) g.style.setProperty('--spark-tone', `var(--sh-${c.tone}, ${c.tone})`);
        const x = X(c.e), y = Y(c.v), right = c.e > .8;
        s('circle', { cx: x, cy: y, r: 6, class: 'spark-wardley__dot' }, g);
        if (c.inertia) s('rect', { x: x + 10, y: y - 9, width: 3, height: 18, class: 'spark-wardley__inertia' }, g);
        const moves = c.to != null && c.to !== c.e; // the movement arrow runs beside the dot: put the name above it
        const under = right && y + 22 < pt + ih; // links arrive from the left: keep the name out of their way
        const t = s('text', under && !moves ? { x: x + 6, y: y + 20, 'text-anchor': 'end' } : moves ? { x, y: y - 13, 'text-anchor': right ? 'end' : 'middle' } : { x: right ? x - 11 : x + (c.inertia ? 18 : 11), y: y + 4, 'text-anchor': right ? 'end' : 'start' }, g);
        t.textContent = c.name;
        return g;
      });
      const hot = i => {
        const rel = new Set(i == null ? [] : [i]);
        links.forEach(([a, b], k) => { const on_ = i != null && (a === i || b === i); lk[k].classList.toggle('is-hot', on_); if (on_) { rel.add(a); rel.add(b); } });
        svg.classList.toggle('has-hot', i != null);
        nodes.forEach((g, k) => g.classList.toggle('is-hot', rel.has(k)));
      };
      const idx = e => nodes.indexOf(e.target.closest && e.target.closest('.spark-wardley__node'));
      svg.addEventListener('pointerover', e => { const i = idx(e); hot(i < 0 ? null : i); });
      svg.addEventListener('pointerleave', () => hot(null));
      svg.addEventListener('focusin', e => { const i = idx(e); if (i >= 0) hot(i); });
      svg.addEventListener('focusout', () => hot(null));
      if (first && o.animate && motionOK()) {
        el.classList.add('is-anim');
        timer = setTimeout(() => el.classList.remove('is-anim'), 900 + comps.length * 40);
      }
    }
    draw(true);
    let lastW = el.clientWidth;
    const rs = rafThrottle(() => { const w = el.clientWidth; if (Math.abs(w - lastW) > 1) { lastW = w; draw(false); } });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(rs) : null;
    ro && ro.observe(el);
    return () => {
      clearTimeout(timer); rs.cancel(); ro && ro.disconnect();
      svg && svg.remove();
      el.classList.remove('spark-wardley-on', 'is-anim');
    };
  },
};
