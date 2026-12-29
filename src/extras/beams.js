/* beams: thin beams of light falling behind a section.
   <section class="spark-beams" data-spark-count="7">…</section>
   Stops off screen and with the page's pause button; still with reduced motion. */
import { onLoop, motionOK } from '../core.js';
import { relative } from '../features/_dom.js';

export default {
  name: 'beams',
  selector: '.spark-beams',
  defaults: { count: 7, color: '', speed: 1 },
  init(el, o) {
    const unpin = relative(el), layer = document.createElement('span'), n = Math.min(30, Math.max(1, o.count | 0));
    layer.className = 'spark-beams__layer'; layer.setAttribute('aria-hidden', 'true');
    if (o.color) layer.style.setProperty('--spark-beams', o.color);
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'), jit = (i * 47) % 17 / 17; // spread evenly, timed unevenly
      b.style.cssText = `left:${((i + .2 + jit * .6) * 100 / n).toFixed(2)}%;animation-duration:${((4 + jit * 4) / (o.speed > 0 ? o.speed : 1)).toFixed(2)}s;animation-delay:-${(jit * 8 + i * .7).toFixed(2)}s`;
      layer.append(b);
    }
    el.classList.add('spark-beams--on');
    el.prepend(layer);
    const stop = motionOK() ? onLoop(el, v => layer.classList.toggle('is-playing', v)) : () => {};
    return () => { stop(); layer.remove(); el.classList.remove('spark-beams--on'); unpin(); };
  },
};
