/* preloader: a loading screen that lifts away once the page has loaded.
   <div class="spark-preloader"><img src="logo.svg" alt="Acme"></div>   (first thing in <body>)
   Without JavaScript it stays hidden. With reduced motion it is skipped. Fires `spark:done` when the page is uncovered. */
import { on, motionOK, phrase } from '../core.js';

export default {
  name: 'preloader',
  selector: '.spark-preloader',
  defaults: { type: 'curtain', min: 600, max: 8000, count: false, once: false },
  init(el, o) {
    const done = () => el.dispatchEvent(new CustomEvent('spark:done', { bubbles: true }));
    const key = 'spark-preloader:' + location.pathname;
    let seen = false;
    if (o.once) try { seen = !!sessionStorage.getItem(key); sessionStorage.setItem(key, '1'); } catch (e) { /* storage blocked */ }
    if (seen || !motionOK()) { done(); return; }
    const num = o.count ? document.createElement('span') : null;
    el.classList.add('spark-preloader--on', `spark-preloader--${o.type === 'fade' ? 'fade' : 'curtain'}`);
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', phrase('Loading'));
    if (num) { num.className = 'spark-preloader__count'; num.setAttribute('aria-hidden', 'true'); num.textContent = '0%'; el.append(num); }
    const start = performance.now();
    let loaded = document.readyState === 'complete', shown = 0, raf = 0, leaving = 0;
    const leave = () => {
      cancelAnimationFrame(raf);
      if (num) num.textContent = '100%';
      el.classList.add('is-leaving');
      leaving = setTimeout(() => { el.classList.add('is-gone'); done(); }, 700);
    };
    const tick = now => {
      const t = now - start, over = (loaded && t >= o.min) || t >= o.max;
      // creeps toward 90% while waiting, then finishes
      shown += ((over ? 100 : 90 * Math.min(1, t / Math.max(o.min * 2, 1))) - shown) * .2;
      if (num) num.textContent = Math.round(shown) + '%';
      if (over && (!num || shown > 99)) return leave();
      raf = requestAnimationFrame(tick);
    };
    const off = on(window, 'load', () => { loaded = true; });
    // a page in a background tab gets no frames: never leave it covered
    const safety = setTimeout(() => { if (!leaving) leave(); }, o.max + 500);
    raf = requestAnimationFrame(tick);
    return () => {
      off(); cancelAnimationFrame(raf); clearTimeout(leaving); clearTimeout(safety);
      if (num) num.remove();
      el.classList.remove('spark-preloader--on', 'spark-preloader--fade', 'spark-preloader--curtain', 'is-leaving', 'is-gone');
      el.removeAttribute('role'); el.removeAttribute('aria-label');
    };
  },
};
