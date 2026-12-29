/* aurora: soft bands of color drifting behind a section.
   <section class="spark-aurora" data-spark-colors="#22d3ee|#818cf8|#34d399">…</section>
   Stops off screen and with the page's pause button; still with reduced motion. */
import { onLoop, motionOK } from '../core.js';
import { relative } from '../features/_dom.js';

export default {
  name: 'aurora',
  selector: '.spark-aurora',
  defaults: { colors: ['#22d3ee', '#818cf8', '#34d399'], opacity: 0.45, speed: 1 },
  init(el, o) {
    const unpin = relative(el), layer = document.createElement('span'), C = o.colors.length ? o.colors : ['#818cf8'];
    layer.className = 'spark-aurora__layer'; layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) { const b = document.createElement('i'); b.style.setProperty('--spark-c', C[i % C.length]); layer.append(b); }
    layer.style.opacity = o.opacity;
    layer.style.setProperty('--spark-aurora-speed', o.speed > 0 ? o.speed : 1);
    el.classList.add('spark-aurora--on');
    el.prepend(layer);
    const stop = motionOK() ? onLoop(el, v => layer.classList.toggle('is-playing', v)) : () => {};
    return () => { stop(); layer.remove(); el.classList.remove('spark-aurora--on'); unpin(); };
  },
};
