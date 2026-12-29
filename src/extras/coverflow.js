/* coverflow: a carousel where the middle card faces you and the others turn away, in 3D.
   <div class="spark-coverflow"><img src="a.jpg" alt="…">…</div>
   It is an ordinary scrolling row: swipe, scroll, use the arrow keys or click a side card. */
import { on, rafThrottle, motionOK, phrase } from '../core.js';
import { onResize, setAttr } from '../features/_dom.js';

export default {
  name: 'coverflow',
  selector: '.spark-coverflow',
  defaults: { angle: 45, scale: 0.8, start: 0 },
  init(el, o) {
    const kids = [...el.children];
    if (!kids.length) return;
    const undo = [setAttr(el, 'tabindex', el.getAttribute('tabindex') || '0'), setAttr(el, 'role', el.getAttribute('role') || 'group'), setAttr(el, 'aria-roledescription', phrase('carousel'))];
    const flat = !motionOK(), saved = kids.map(k => k.getAttribute('style'));
    el.classList.add('spark-coverflow--on');
    const mid = k => k.offsetLeft + k.offsetWidth / 2;
    let at = 0;
    const paint = () => {
      const c = el.scrollLeft + el.clientWidth / 2;
      let best = 1e9;
      kids.forEach((k, i) => {
        const d = (mid(k) - c) / (k.offsetWidth || 1), t = Math.max(-1, Math.min(1, d));
        if (Math.abs(d) < best) { best = Math.abs(d); at = i; }
        if (flat) return;
        k.style.transform = `perspective(800px) rotateY(${(-t * o.angle).toFixed(1)}deg) scale(${(1 - Math.abs(t) * (1 - o.scale)).toFixed(3)})`;
        k.style.zIndex = 100 - Math.round(Math.abs(d) * 10);
      });
      kids.forEach((k, i) => k.classList.toggle('is-active', i === at));
    };
    const go = (i, smooth = !flat) => {
      const k = kids[Math.max(0, Math.min(kids.length - 1, i))];
      el.scrollTo({ left: mid(k) - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'instant' });
    };
    const later = rafThrottle(paint);
    let first = true;
    const offs = [
      on(el, 'scroll', later, { passive: true }),
      onResize(() => { if (first && el.clientWidth) { first = false; go((o.start || Math.ceil(kids.length / 2)) - 1, false); } paint(); }, el),
      on(el, 'keydown', e => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step || e.target !== el) return;
        e.preventDefault();
        go(at + (getComputedStyle(el).direction === 'rtl' ? -step : step));
      }),
      on(el, 'click', e => {
        const i = kids.findIndex(k => k.contains(e.target));
        if (i >= 0 && i !== at) { e.preventDefault(); go(i); }
      }, true),
    ];
    return () => {
      later.cancel(); offs.forEach(f => f()); undo.forEach(f => f());
      el.classList.remove('spark-coverflow--on');
      kids.forEach((k, i) => { k.classList.remove('is-active'); if (saved[i] === null) k.removeAttribute('style'); else k.setAttribute('style', saved[i]); });
    };
  },
};
