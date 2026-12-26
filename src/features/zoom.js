/* zoom — hover magnifier lens for images (fine pointer only).
   <div class="spark-zoom"><img src="a.jpg" data-spark-full="a-large.jpg" alt="…"></div>
   shape: circle | square | inner (the whole image zooms in place and follows the pointer). */
import { on, finePointer } from '../core.js';
import { relative } from './_dom.js';

export default {
  name: 'zoom',
  selector: '.spark-zoom',
  defaults: { scale: 2.5, size: 160, shape: 'circle' },
  init(el, o) {
    const img = el.querySelector('img');
    if (!img || !finePointer()) return;
    const unpin = relative(el);
    const inner = o.shape === 'inner';
    const lens = document.createElement('div');
    lens.className = 'spark-zoom__lens';
    lens.setAttribute('aria-hidden', 'true');
    lens.dataset.shape = o.shape;
    if (!inner) lens.style.width = lens.style.height = o.size + 'px';
    else lens.style.borderRadius = getComputedStyle(img).borderRadius;
    el.appendChild(lens);
    el.classList.add('spark-zoom-on');
    let loaded = false;
    const move = e => {
      const ir = img.getBoundingClientRect(), er = el.getBoundingClientRect();
      const x = e.clientX - ir.left, y = e.clientY - ir.top;
      if (x < 0 || y < 0 || x > ir.width || y > ir.height) return lens.classList.remove('is-on');
      const lw = inner ? ir.width : o.size, lh = inner ? ir.height : o.size;
      lens.style.left = ir.left - er.left + (inner ? 0 : x - lw / 2) + 'px';
      lens.style.top = ir.top - er.top + (inner ? 0 : y - lh / 2) + 'px';
      if (inner) { lens.style.width = lw + 'px'; lens.style.height = lh + 'px'; }
      lens.style.backgroundSize = ir.width * o.scale + 'px ' + ir.height * o.scale + 'px';
      lens.style.backgroundPosition = lw / 2 - x * o.scale + 'px ' + (lh / 2 - y * o.scale) + 'px';
      lens.classList.add('is-on');
    };
    const offs = [
      on(el, 'pointerenter', e => {
        if (e.pointerType === 'touch') return;
        if (!loaded) {
          loaded = true;
          const u = img.dataset.sparkFull || el.dataset.sparkFull || img.currentSrc || img.src;
          lens.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")';
        }
        move(e);
      }),
      on(el, 'pointermove', e => e.pointerType !== 'touch' && move(e)),
      on(el, 'pointerleave', () => lens.classList.remove('is-on')),
    ];
    return () => {
      offs.forEach(f => f());
      lens.remove();
      el.classList.remove('spark-zoom-on');
      unpin();
    };
  },
};
