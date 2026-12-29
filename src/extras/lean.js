/* lean: content leans with the speed of your scrolling and straightens when you stop.
   <div class="spark-lean"><img src="a.jpg" alt="…"></div>. Off with reduced motion. */
import { onScroll, onVisible, motionOK } from '../core.js';

export default {
  name: 'lean',
  selector: '.spark-lean',
  defaults: { max: 8, strength: 0.15 },
  init(el, o) {
    if (!motionOK()) return;
    const s = el.style, saved = s.transform;
    let last = null, want = 0, cur = 0, raf = 0, seen = false;
    const frame = () => {
      raf = 0;
      cur += (want - cur) * .15; want *= .85;
      const still = Math.abs(cur) < .05 && Math.abs(want) < .05;
      s.transform = still ? saved : `skewY(${cur.toFixed(2)}deg)`;
      if (!still) raf = requestAnimationFrame(frame);
    };
    const stopScroll = onScroll(y => () => {
      if (last !== null && seen) want = Math.max(-o.max, Math.min(o.max, (y - last) * o.strength));
      last = y;
      if (seen && !raf && want) raf = requestAnimationFrame(frame);
    });
    const stopSeen = onVisible(el, v => { seen = v; });
    return () => { stopScroll(); stopSeen(); cancelAnimationFrame(raf); s.transform = saved; };
  },
};
