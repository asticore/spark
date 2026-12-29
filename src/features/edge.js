/* edge: content melts into a blur at the edge instead of being cut off.
   <div class="spark-edge"><div style="max-height:240px;overflow:auto">…</div></div>
   Around something that scrolls, each edge clears once you reach that end, so nothing stays hidden. */
import { on } from '../core.js';
import { onResize, relative } from './_dom.js';

export default {
  name: 'edge',
  selector: '.spark-edge',
  defaults: { side: 'end', axis: 'y', size: 64, blur: 8 },
  init(el, o) {
    const unpin = relative(el), x = o.axis === 'x', box = el.firstElementChild;
    const parts = (o.side === 'both' ? ['start', 'end'] : [o.side === 'start' ? 'start' : 'end']).map(side => {
      const s = document.createElement('span');
      s.className = `spark-edge__blur spark-edge__blur--${o.axis === 'x' ? 'x' : 'y'}-${side}`;
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = `--spark-edge:${o.size}px;--spark-edge-blur:${o.blur}px`;
      el.append(s);
      return [side, s];
    });
    const scrolls = box && /auto|scroll/.test(getComputedStyle(box)[x ? 'overflowX' : 'overflowY']);
    const offs = [unpin];
    if (scrolls) {
      const check = () => {
        const at = Math.abs(x ? box.scrollLeft : box.scrollTop), left = x ? box.scrollWidth - box.clientWidth - at : box.scrollHeight - box.clientHeight - at;
        parts.forEach(([side, s]) => s.classList.toggle('is-clear', (side === 'start' ? at : left) < 2));
      };
      offs.push(on(box, 'scroll', check, { passive: true }), onResize(check, box, ...box.children));
      check();
    }
    return () => { offs.forEach(f => f()); parts.forEach(p => p[1].remove()); };
  },
};
