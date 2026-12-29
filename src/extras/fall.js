/* fall: tags drop into their box and pile up.
   <div class="spark-fall"><span class="badge">Design</span><span class="badge">Code</span>…</div>
   The tags are ordinary text in the page, so they stay readable without JavaScript and with reduced motion. */
import { onVisible, motionOK } from '../core.js';
import { onResize } from '../features/_dom.js';

export default {
  name: 'fall',
  selector: '.spark-fall',
  defaults: { height: 220, gap: 4, tilt: 6 },
  init(el, o) {
    if (!motionOK()) return;
    const kids = [...el.children];
    if (!kids.length) return;
    const saved = [el, ...kids].map(k => k.getAttribute('style'));
    const seed = kids.map(() => Math.random());
    el.classList.add('spark-fall--on');
    let width = 0, dropped = false, anims = [];
    // each tag lands on whatever is already under it
    const lay = () => {
      const W = el.clientWidth;
      if (!W || W === width) return;
      width = W;
      const floor = new Array(Math.ceil(W)).fill(0);
      const spots = kids.map((k, i) => {
        const w = Math.min(k.offsetWidth, W), h = k.offsetHeight;
        let best = null;
        for (let t = 0; t < 12; t++) {
          const x = Math.floor(((seed[i] + t * .618) % 1) * Math.max(0, W - w));
          let y = 0;
          for (let c = x; c < x + w; c++) if (floor[c] > y) y = floor[c];
          if (!best || y < best.y) best = { x, y };
        }
        for (let c = best.x; c < best.x + w; c++) floor[c] = best.y + h + o.gap;
        return { ...best, h };
      });
      const H = Math.max(o.height, ...floor);
      el.style.height = H + 'px';
      kids.forEach((k, i) => {
        const s = spots[i];
        Object.assign(k.style, { position: 'absolute', margin: '0', left: s.x + 'px', top: H - s.y - s.h + 'px', rotate: ((seed[i] - .5) * o.tilt).toFixed(1) + 'deg' });
      });
    };
    const drop = () => {
      if (dropped) return;
      dropped = true;
      el.classList.add('is-dropped');
      anims = kids.map((k, i) => k.animate(
        [{ translate: `0 -${k.offsetTop + k.offsetHeight + 20}px`, easing: 'cubic-bezier(.5,0,1,.6)' }, { translate: '0 0', offset: .75, easing: 'ease-out' }, { translate: '0 -8px', offset: .87, easing: 'ease-in' }, { translate: '0 0' }],
        { duration: 900, delay: i * 90, fill: 'backwards' }));
    };
    const offs = [onResize(lay, el)];
    lay();
    const stop = onVisible(el, v => { if (v) { drop(); stop && stop(); } }, '0px 0px -15% 0px');
    offs.push(stop);
    return () => {
      offs.forEach(f => f && f()); anims.forEach(a => a.cancel());
      el.classList.remove('spark-fall--on', 'is-dropped');
      [el, ...kids].forEach((k, i) => (saved[i] === null ? k.removeAttribute('style') : k.setAttribute('style', saved[i])));
    };
  },
};
