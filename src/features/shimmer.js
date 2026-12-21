/* shimmer — reveal real content once it is ready; skeleton shimmer until then.
   <div class="spark-shimmer" data-spark-until="#photo" style="min-height:8rem"><img id="photo" src="…"></div>
   <div class="spark-shimmer" data-spark-for="2000">…content…</div>   (until + for: whichever comes first)
   Pure-CSS skeletons need no JS: .spark-shimmer, .spark-shimmer-text, .spark-shimmer-btn, .spark-skeleton-line|circle|rect */
import { on, motionOK } from '../core.js';

export default {
  name: 'shimmer',
  selector: '.spark-shimmer[data-spark-until],.spark-shimmer[data-spark-for]',
  defaults: { until: '', for: 0 },
  init(el, o) {
    const offs = [];
    let timer = 0, done = false;
    const prevBusy = el.getAttribute('aria-busy');
    el.classList.add('is-loading');
    el.setAttribute('aria-busy', 'true');
    const ready = () => {
      if (done) return;
      done = true;
      clearTimeout(timer); offs.forEach(f => f()); offs.length = 0;
      el.classList.remove('is-loading');
      el.classList.add('is-ready');
      if (motionOK()) {
        el.classList.add('is-fading');
        const end = () => el.classList.remove('is-fading');
        offs.push(on(el, 'animationend', end, { once: true }));
      }
      el.setAttribute('aria-busy', 'false');
    };
    const targets = o.until ? [...document.querySelectorAll(o.until)] : [];
    const MEDIA = { IMG: t => t.complete, VIDEO: t => t.readyState >= 2, AUDIO: t => t.readyState >= 2 };
    // plain elements have no load signal: only wait for ones that announce spark:ready (spark-* classes)
    const isDone = t => (MEDIA[t.tagName] ? MEDIA[t.tagName](t) : !t.matches('[class*="spark-"],[data-spark-lazy]') || t.readyState === 4 || t.readyState === 'complete');
    const pending = targets.filter(t => !isDone(t));
    if (o.until && !pending.length && targets.length) ready();
    else {
      let left = pending.length;
      pending.forEach(t => {
        let hit = false; // each target counts once, however many of its events fire
        ['load', 'error', 'loadeddata', 'spark:ready'].forEach(ev => offs.push(on(t, ev, () => { if (!hit) { hit = true; if (--left <= 0) ready(); } }, { once: true })));
      });
      // never leave content hidden forever: `for`, else 10 s when waiting on targets, else next tick
      timer = setTimeout(ready, o.for > 0 ? o.for : pending.length ? 10000 : 0);
    }
    return () => {
      done = true; clearTimeout(timer); offs.forEach(f => f());
      el.classList.remove('is-loading', 'is-ready', 'is-fading');
      if (prevBusy === null) el.removeAttribute('aria-busy'); else el.setAttribute('aria-busy', prevBusy);
    };
  },
};
