/* bgshift: the background color changes as each section scrolls into the middle of the screen.
   <div class="spark-bgshift"><section data-spark-bg="#fef3c7">…</section><section data-spark-bg="#0f172a" data-spark-color="#fff">…</section></div>
   Without JavaScript each section keeps the page's own background. */
import { onScroll } from '../core.js';

export default {
  name: 'bgshift',
  selector: '.spark-bgshift',
  defaults: { at: 0.5, duration: 600 },
  init(el, o) {
    const parts = [...el.querySelectorAll('[data-spark-bg]')];
    if (!parts.length) return;
    const s = el.style, saved = el.getAttribute('style');
    el.classList.add('spark-bgshift--on');
    s.setProperty('--spark-bgshift-duration', o.duration + 'ms');
    let now = null;
    const stop = onScroll((y, vh) => {
      let cur = parts[0];
      for (const p of parts) if (p.getBoundingClientRect().top <= vh * o.at) cur = p;
      return () => {
        if (cur === now) return;
        now = cur;
        parts.forEach(p => p.classList.toggle('is-active', p === cur));
        s.backgroundColor = cur.getAttribute('data-spark-bg');
        s.color = cur.getAttribute('data-spark-color') || '';
      };
    });
    return () => {
      stop(); el.classList.remove('spark-bgshift--on'); parts.forEach(p => p.classList.remove('is-active'));
      if (saved === null) el.removeAttribute('style'); else el.setAttribute('style', saved);
    };
  },
};
