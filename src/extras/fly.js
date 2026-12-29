/* fly: a copy of the picture flies into the cart (or any target).
   <button class="btn spark-fly" data-spark-to="#cart" data-spark-from="#shoe">Add to cart</button>
   Fires `spark:done` when it lands. With reduced motion nothing flies; the event still fires. */
import { on, motionOK, themeColor } from '../core.js';

const find = s => { try { return s ? document.querySelector(s) : null; } catch (e) { return null; } };

export default {
  name: 'fly',
  selector: '.spark-fly',
  defaults: { to: '', from: '', duration: 800 },
  init(el, o) {
    const flying = new Set();
    const off = on(el, 'click', () => {
      const to = find(o.to), from = find(o.from) || el;
      if (!to) return;
      const land = () => {
        to.animate && motionOK() && to.animate({ scale: [1, 1.3, .9, 1] }, 400);
        el.dispatchEvent(new CustomEvent('spark:done', { bubbles: true }));
      };
      if (!motionOK() || !el.animate) return land();
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const pic = from.matches('img') ? from : from.querySelector('img');
      const ghost = document.createElement(pic ? 'img' : 'span');
      if (pic) { ghost.src = pic.currentSrc || pic.src; ghost.alt = ''; } else ghost.style.background = themeColor(el);
      const w = pic ? Math.min(a.width, 160) : 16, h = pic ? w * (a.height / (a.width || 1)) : 16;
      ghost.className = 'spark-fly__ghost'; ghost.setAttribute('aria-hidden', 'true');
      ghost.style.cssText += `;left:${a.left + (a.width - w) / 2}px;top:${a.top + (a.height - h) / 2}px;width:${w}px;height:${h}px`;
      document.body.append(ghost);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const lift = Math.min(160, Math.abs(dx) * .3 + 60);
      const run = ghost.animate([
        { translate: '0 0', scale: 1, opacity: 1 },
        { translate: `${dx * .5}px ${Math.min(0, dy) - lift}px`, scale: .7, opacity: 1, offset: .45 },
        { translate: `${dx}px ${dy}px`, scale: .15, opacity: .4 },
      ], { duration: o.duration, easing: 'ease-in-out' });
      flying.add(ghost);
      run.onfinish = () => { flying.delete(ghost); ghost.remove(); land(); };
    });
    return () => { off(); flying.forEach(g => g.remove()); flying.clear(); };
  },
};
