/* linked: words and the matching part of a chart light each other up.
   <div class="spark-linked">
     <p>Most visits come from <span data-spark-link="Search">search</span>.</p>
     <div class="spark-chart-bar" data-spark-labels="Search|Email" data-spark-data="92,74"></div>
   </div>
   data-spark-link names a chart label or series, or any element with the same data-spark-key. */
import { on } from '../core.js';
import { setAttr } from './_dom.js';

export default {
  name: 'linked',
  selector: '.spark-linked',
  defaults: { target: '' },
  init(el, o) {
    let more = [];
    if (o.target) try { more = [...document.querySelectorAll(o.target)]; } catch (e) { /* bad selector */ }
    const all = sel => [el, ...more].flatMap(r => [...(r !== el && r.matches(sel) ? [r] : []), ...r.querySelectorAll(sel)]);
    const words = () => all('[data-spark-link]'), undo = [];
    let pinned = null, now = null;
    words().forEach(w => {
      if (w.matches('a[href],button,[tabindex]')) return;
      undo.push(setAttr(w, 'tabindex', '0'), setAttr(w, 'role', 'button'), setAttr(w, 'aria-pressed', 'false'));
    });
    const set = (k, from) => {
      if (k === now) return;
      now = k;
      el.classList.toggle('is-linking', k !== null);
      words().forEach(w => w.classList.toggle('is-linked', w.dataset.sparkLink === k));
      all('[data-spark-key]').forEach(x => x.classList.toggle('is-linked', x.dataset.sparkKey === k));
      all('.spark-chart').forEach(c => c !== from && c.dispatchEvent(new CustomEvent('spark:highlight', { detail: k })));
    };
    const pin = k => {
      pinned = k;
      words().forEach(w => w.getAttribute('aria-pressed') && w.setAttribute('aria-pressed', String(w.dataset.sparkLink === k)));
      set(k);
    };
    const key = e => { const t = e.target.closest && e.target.closest('[data-spark-link],[data-spark-key]'); return t ? t.dataset.sparkLink ?? t.dataset.sparkKey : null; };
    const offs = [el, ...more].flatMap(r => [
      on(r, 'pointerover', e => e.pointerType !== 'touch' && set(key(e) ?? pinned)),
      on(r, 'pointerleave', () => set(pinned)),
      on(r, 'focusin', e => { const k = key(e); if (k !== null) set(k); }),
      on(r, 'focusout', () => set(pinned)),
      on(r, 'click', e => { const w = e.target.closest('[data-spark-link]'); if (w) pin(pinned === w.dataset.sparkLink ? null : w.dataset.sparkLink); }),
      on(r, 'keydown', e => {
        if (e.key === 'Escape' && now !== null) pin(null);
        else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-spark-link]:not(a,button)')) { e.preventDefault(); e.target.click(); }
      }),
      on(r, 'spark:hover', e => { // from a chart: light the words for its label or series
        const d = e.detail, has = v => words().some(w => w.dataset.sparkLink === v);
        set(d ? (has(d.label) ? d.label : has(d.series) ? d.series : pinned) : pinned, d && e.target);
      }),
    ]);
    return () => { set(null); offs.forEach(f => f()); undo.forEach(f => f()); };
  },
};
