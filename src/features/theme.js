/* theme: a light/dark switch. The new theme spreads out from the button.
   <button class="btn spark-theme"></button>   an empty button gets a sun or moon and a label
   Sets data-theme on <html> (Shine's themes) and remembers the choice. To avoid a flash of the other theme while a page
   loads, put this in <head>: <script>try{var t=localStorage.getItem('spark-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script> */
import { on, motionOK, phrase } from '../core.js';

const KEY = 'spark-theme', SVG = '<svg class="spark-theme__icon" viewBox="0 0 24 24" aria-hidden="true">';
const store = v => { try { return v ? localStorage.setItem(KEY, v) : localStorage.getItem(KEY); } catch (e) { return null; } };
let busy = false;

export default {
  name: 'theme',
  selector: '.spark-theme',
  defaults: { attr: 'data-theme', remember: true, duration: 600 },
  init(el, o) {
    const root = document.documentElement, os = matchMedia('(prefers-color-scheme: dark)');
    const dark = () => { const t = root.getAttribute(o.attr); return t === 'dark' || (t === 'auto' && os.matches); };
    const own = !el.textContent.trim() && !el.firstElementChild, was = ['aria-pressed', 'aria-label'].map(a => [a, el.getAttribute(a)]);
    const saved = o.remember && store();
    if (saved === 'dark' || saved === 'light') root.setAttribute(o.attr, saved);
    if (own) el.innerHTML = `${SVG}<path class="spark-theme__sun" d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/><path class="spark-theme__moon" d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/></svg>`;
    const show = () => {
      el.setAttribute('aria-pressed', String(dark()));
      if (own && was[1][1] === null) el.setAttribute('aria-label', phrase('Dark theme'));
      el.classList.toggle('is-dark', dark());
    };
    const flip = () => {
      const t = dark() ? 'light' : 'dark';
      root.setAttribute(o.attr, t);
      if (o.remember) store(t);
      document.dispatchEvent(new CustomEvent('spark:theme', { detail: { theme: t } }));
    };
    const mo = new MutationObserver(show); // also follows other switches on the page
    mo.observe(root, { attributes: true, attributeFilter: [o.attr] });
    const offs = [
      on(os, 'change', show),
      on(el, 'click', () => {
        if (busy) return;
        if (!document.startViewTransition || !motionOK()) return flip();
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        busy = true;
        root.classList.add('spark-theme-on');
        const vt = document.startViewTransition(flip), end = () => { busy = false; root.classList.remove('spark-theme-on'); };
        vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: o.duration, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }), () => {});
        vt.finished.then(end, end);
      }),
    ];
    show();
    return () => {
      mo.disconnect(); offs.forEach(f => f());
      if (own) el.textContent = '';
      el.classList.remove('is-dark');
      was.forEach(([a, v]) => (v === null ? el.removeAttribute(a) : el.setAttribute(a, v)));
    };
  },
};
