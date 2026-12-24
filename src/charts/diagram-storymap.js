/* diagram-storymap — user story map: activities > tasks > stories, sliced into release lanes.
   Nested list (readable without JS) …
   <ul class="spark-diagram-storymap" data-spark-releases="MVP|v1.1|Later">
     <li data-spark-tone="primary">Browse<ul><li>Search<ul><li data-spark-release="MVP">Keyword search</li></ul></li></ul></li></ul>
   … or JSON: data-spark-data='{"releases":[…],"activities":[{"name":"Browse","tasks":[{"name":"Search","stories":[{"name":"Filters","release":"v1.1"}]}]}]}'
   Scrolls sideways on small screens; the release names stay pinned on the left. */

const own = li => [...li.childNodes].filter(n => !(n.nodeType === 1 && /^[UO]L$/.test(n.tagName))).map(n => n.textContent).join('').trim();
const kids = li => [...li.children].filter(c => /^[UO]L$/.test(c.tagName)).flatMap(u => [...u.children].filter(x => x.tagName === 'LI'));
const toneVar = t => (t ? `var(--sh-${t}, ${t})` : '');

import { phrase } from '../core.js';
export default {
  name: 'diagram-storymap',
  selector: '.spark-diagram-storymap',
  lazy: true,
  defaults: { releases: [], data: '', title: '' },
  init(el, o) {
    const list = el.matches('ul,ol') ? el : el.querySelector(':scope > ul, :scope > ol');
    let acts = [], rel = o.releases.slice();
    try {
      const j = el.querySelector(':scope > script[type="application/json"]');
      const raw = o.data || (j && j.textContent);
      if (raw) {
        const m = JSON.parse(raw) || {};
        if (!rel.length && Array.isArray(m.releases)) rel = m.releases.map(String);
        acts = (Array.isArray(m.activities) ? m.activities : []).map(a => ({ name: String(a.name ?? ''), tone: a.tone || '', tasks: (Array.isArray(a.tasks) ? a.tasks : []).map(t => ({ name: String(t.name ?? ''), stories: (Array.isArray(t.stories) ? t.stories : []).map(x => (typeof x === 'object' && x ? { name: String(x.name ?? ''), r: x.release } : { name: String(x) })) })) }));
      }
    } catch (err) { console.warn('[spark] storymap data', err); }
    if (!acts.length && list) {
      acts = [...list.children].filter(c => c.tagName === 'LI').map(a => ({ name: own(a), tone: a.getAttribute('data-spark-tone') || '', tasks: kids(a).map(t => ({ name: own(t), stories: kids(t).map(x => ({ name: own(x), r: x.getAttribute('data-spark-release') })) })) }));
    }
    if (!acts.length) return;
    if (!rel.length) acts.forEach(a => a.tasks.forEach(t => t.stories.forEach(x => { if (x.r != null && !rel.includes(String(x.r))) rel.push(String(x.r)); })));
    if (!rel.length) rel = [phrase('Stories')];
    const ri = r => Math.max(0, rel.indexOf(String(r)));

    const grid = document.createElement('div');
    grid.className = 'spark-storymap__grid';
    grid.setAttribute('role', 'group');
    const label = o.title || el.getAttribute('aria-label');
    if (label) grid.setAttribute('aria-label', label);
    const add = (cls, text, row, col, span, tone) => {
      const n = document.createElement('div');
      n.className = cls;
      if (text != null) n.textContent = text;
      n.style.gridArea = `${row} / ${col} / span 1 / span ${span || 1}`;
      if (tone) n.style.setProperty('--spark-tone', toneVar(tone));
      grid.appendChild(n);
      return n;
    };
    let col = 2;
    acts.forEach(a => {
      const ts = a.tasks.length ? a.tasks : [{ name: '', stories: [] }];
      add('spark-storymap__act', a.name, 1, col, ts.length, a.tone);
      ts.forEach(t => {
        add('spark-storymap__task', t.name, 2, col, 1, a.tone);
        const row = rel.map((_, r) => add('spark-storymap__cell', null, 3 + r, col, 1, a.tone));
        t.stories.forEach(x => { const c = document.createElement('div'); c.className = 'spark-storymap__story'; c.textContent = x.name; row[ri(x.r)].appendChild(c); });
        col++;
      });
    });
    rel.forEach((r, i) => add('spark-storymap__rel', r, 3 + i, 1));
    grid.style.gridTemplateColumns = `minmax(5.5rem, max-content) repeat(${col - 2}, minmax(9.5rem, 1fr))`;
    const wasHidden = list === el ? el.hidden : null;
    if (list) { list.hidden = true; list.after(grid); } else el.appendChild(grid);
    el.classList.add('spark-storymap-on');
    return () => {
      grid.remove();
      el.classList.remove('spark-storymap-on');
      if (list) list.hidden = list === el ? wasHidden : false;
    };
  },
};
