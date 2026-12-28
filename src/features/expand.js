/* expand: a picture or video that grows from a small rounded frame to its full width as you scroll to it.
   <div class="spark-expand"><img src="wide.jpg" alt="…"></div> */
import { onScroll, motionOK } from '../core.js';

export default {
  name: 'expand',
  selector: '.spark-expand',
  defaults: { inset: 18, radius: 28, zoom: 1.2, start: 0.95, end: 0.25 },
  init(el, o) {
    if (!motionOK()) return;
    const s = el.style, kid = el.firstElementChild, saved = [s.clipPath, kid && kid.style.scale];
    const side = Math.min(45, Math.max(0, o.inset)), span = (o.start - o.end) || 1;
    const stop = onScroll((y, vh) => {
      const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (o.start - r.top / vh) / span)), q = 1 - p * p * (3 - 2 * p);
      return () => {
        s.clipPath = q ? `inset(${(q * side * .7).toFixed(2)}% ${(q * side).toFixed(2)}% round ${(q * o.radius).toFixed(1)}px)` : saved[0];
        s.setProperty('--spark-p', p.toFixed(3));
        if (kid) kid.style.scale = q ? (1 + (o.zoom - 1) * q).toFixed(3) : saved[1];
      };
    });
    return () => { stop(); s.clipPath = saved[0]; s.removeProperty('--spark-p'); if (kid) kid.style.scale = saved[1]; };
  },
};
