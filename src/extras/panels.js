/* panels: a row of pictures where the one you point at, tap or tab to grows wide.
   <div class="spark-panels"><figure><img src="a.jpg" alt="…"><figcaption>Coast</figcaption></figure>…</div>
   On narrow screens the panels stack and all stay open. */
import { on } from '../core.js';
import { setAttr } from '../features/_dom.js';

export default {
  name: 'panels',
  selector: '.spark-panels',
  defaults: { start: 1 },
  init(el, o) {
    const kids = [...el.children];
    const undo = kids.map(k => (k.matches('a,button,[tabindex]') || k.querySelector('a,button') ? null : setAttr(k, 'tabindex', '0')));
    const pick = k => kids.forEach(c => c.classList.toggle('is-active', c === k));
    const from = t => kids.find(k => k.contains(t));
    el.classList.add('spark-panels--on');
    pick(kids[Math.min(kids.length, Math.max(1, o.start | 0)) - 1]);
    const go = e => { const k = from(e.target); if (k) pick(k); };
    const offs = [on(el, 'pointerover', e => { if (e.pointerType !== 'touch') go(e); }), on(el, 'focusin', go), on(el, 'click', e => {
      const k = from(e.target);
      if (!k) return;
      // first tap on a closed panel only opens it
      if (!k.classList.contains('is-active')) e.preventDefault();
      pick(k);
    }, true)];
    return () => { offs.forEach(f => f()); undo.forEach(f => f && f()); el.classList.remove('spark-panels--on'); kids.forEach(k => k.classList.remove('is-active')); };
  },
};
