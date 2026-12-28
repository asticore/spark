/* marquee — infinite scrolling ticker.
   <div class="spark-marquee" data-spark-speed="60"><span>One</span><span>Two</span>…</div> */
import { onLoop, onScroll, motionOK } from '../core.js';
import { onResize } from './_dom.js';

export default {
  name: 'marquee',
  selector: '.spark-marquee',
  defaults: { speed: 60, direction: '', pause: true, gap: 32, boost: 0 },
  init(el, o) {
    const kids = [...el.childNodes];
    el.style.setProperty('--spark-gap', o.gap + 'px');
    if (!motionOK()) { el.classList.add('spark-marquee--static'); return () => { el.classList.remove('spark-marquee--static'); el.style.removeProperty('--spark-gap'); }; }
    const track = document.createElement('div');
    const g = document.createElement('div');
    track.className = 'spark-marquee__track';
    g.className = 'spark-marquee__group';
    kids.forEach(k => g.appendChild(k));
    track.appendChild(g);
    el.appendChild(track);
    const rtl = getComputedStyle(el).direction === 'rtl';
    if (rtl) g.dir = 'rtl'; // the track is laid out left to right (see the css), its content keeps its direction
    el.classList.add('spark-marquee--on');
    el.classList.toggle('spark-marquee--pause', o.pause);
    if ((o.direction || (rtl ? 'right' : 'left')) === 'right') track.style.animationDirection = 'reverse';
    let n = 0;
    const build = () => {
      const w = g.offsetWidth;
      if (!w) return;
      const k = Math.max(2, Math.ceil((el.clientWidth * 2) / w));
      if (k !== n) {
        while (track.children.length > 1) track.lastChild.remove();
        for (let i = 1; i < k; i++) {
          const c = g.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          c.setAttribute('data-spark-skip', '');
          c.setAttribute('inert', '');
          [c, ...c.querySelectorAll('[data-spark-ready],[data-spark-lazy]')].forEach(x => { x.removeAttribute('data-spark-ready'); x.removeAttribute('data-spark-lazy'); });
          c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
          track.appendChild(c);
        }
        n = k;
      }
      track.style.setProperty('--spark-shift', `-${100 / k}%`);
      track.style.animationDuration = Math.max(1, w / Math.max(1, o.speed)) + 's';
    };
    build();
    const stopSize = onResize(build, el, g);
    // boost: scrolling the page pushes the strip faster and leans it, then it settles again
    let on = false, id = 0, push = 0, y0 = scrollY;
    const settle = () => {
      push *= .9;
      const still = Math.abs(push) < .3 || !on, a = track.getAnimations ? track.getAnimations()[0] : null;
      if (still) push = 0;
      if (a) a.playbackRate = 1 + Math.min(8, Math.abs(push) * o.boost * .12);
      track.style.setProperty('--spark-lean', (-Math.max(-12, Math.min(12, push * o.boost * .3))).toFixed(2) + 'deg');
      id = still ? 0 : requestAnimationFrame(settle);
    };
    const stopBoost = o.boost > 0 ? onScroll(y => { const d = y - y0; y0 = y; if (on && d) { push += (d - push) * .3; if (!id) id = requestAnimationFrame(settle); } }) : () => {};
    const stop = onLoop(el, v => { on = v; el.classList.toggle('is-paused', !v); });
    return () => {
      stopSize(); stop(); stopBoost(); cancelAnimationFrame(id);
      kids.forEach(k => el.insertBefore(k, track));
      track.remove();
      el.classList.remove('spark-marquee--on', 'spark-marquee--pause', 'is-paused');
      el.style.removeProperty('--spark-gap');
    };
  },
};
