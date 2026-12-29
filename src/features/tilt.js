/* tilt — 3D tilt toward the pointer.
   <div class="card spark-tilt" data-spark-glare data-spark-max="12">…</div> */
import { on, onVisible, rafThrottle, motionOK, finePointer } from '../core.js';
import { relative } from './_dom.js';

export default {
  name: 'tilt',
  selector: '.spark-tilt',
  defaults: { max: 10, perspective: 900, scale: 1.02, glare: false, reset: true, gyro: false, foil: false },
  init(el, o) {
    let foil = null;
    if (o.foil) { // stays on touch screens and with reduced motion, as a still sheen
      foil = document.createElement('span');
      foil.className = 'spark-tilt__foil';
      foil.setAttribute('aria-hidden', 'true');
      el.classList.add('spark-tilt--foil');
      el.prepend(foil);
    }
    const unfoil = () => { if (foil) { foil.remove(); el.classList.remove('spark-tilt--foil'); } };
    const fine = finePointer(), gy = o.gyro && !fine && 'DeviceOrientationEvent' in window;
    const unpin = relative(el);
    if (!(fine || gy) || !motionOK()) return () => { unfoil(); unpin(); };
    el.style.setProperty('--spark-persp', o.perspective + 'px');
    el.style.setProperty('--spark-tscale', o.scale);
    let g = null;
    if (o.glare) {
      g = document.createElement('span');
      g.className = 'spark-tilt__glare';
      g.setAttribute('aria-hidden', 'true');
      el.appendChild(g);
    }
    let rect = null, settle = 0;
    const enter = () => {
      clearTimeout(settle);
      rect = el.getBoundingClientRect(); // measured before any transform is applied, so no jitter
      el.style.willChange = 'transform';
      el.classList.add('is-tilt-active');
    };
    const move = rafThrottle(e => {
      if (!rect) enter();
      const r = rect;
      const x = (e.clientX - r.left) / (r.width || 1), y = (e.clientY - r.top) / (r.height || 1);
      el.style.setProperty('--spark-ry', ((x - .5) * 2 * o.max).toFixed(2) + 'deg');
      el.style.setProperty('--spark-rx', ((.5 - y) * 2 * o.max).toFixed(2) + 'deg');
      el.classList.add('is-tilting');
      [g, foil].forEach(l => { if (l) { l.style.setProperty('--spark-gx', x * 100 + '%'); l.style.setProperty('--spark-gy', y * 100 + '%'); } });
    });
    const reset = () => {
      move.cancel();
      el.classList.remove('is-tilting');
      rect = null;
      if (o.reset) {
        el.style.removeProperty('--spark-rx'); el.style.removeProperty('--spark-ry');
        clearTimeout(settle);
        settle = setTimeout(() => { el.classList.remove('is-tilt-active'); el.style.willChange = ''; }, 300);
      }
    };
    const offs = fine ? [on(el, 'pointerenter', enter), on(el, 'pointermove', move), on(el, 'pointerleave', reset)] : [];
    // gyro (touch): same vars from device tilt. Never prompts; on iOS events only flow once the page itself got permission.
    // The listener only exists while the element is on screen, and writes are coalesced to one per frame.
    if (gy) {
      const k = v => Math.max(-1, Math.min(1, (v || 0) / 40));
      const tiltTo = rafThrottle(e => {
        // screen.orientation.angle: rotate the device axes into screen axes (landscape swaps / negates beta + gamma)
        const ang = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) % 360;
        let b = e.beta, gm = e.gamma;
        if (ang === 90 || ang === -270) [b, gm] = [-gm, b];
        else if (ang === 270 || ang === -90) [b, gm] = [gm, -b];
        else if (ang === 180 || ang === -180) [b, gm] = [-b, -gm];
        el.classList.add('is-tilt-active', 'is-tilting');
        if (foil) foil.style.setProperty('--spark-gx', 50 + k(gm) * 50 + '%');
        el.style.setProperty('--spark-ry', (k(gm) * o.max).toFixed(2) + 'deg');
        el.style.setProperty('--spark-rx', (-k((b || 0) - (ang % 180 ? 0 : 45)) * o.max).toFixed(2) + 'deg');
      });
      let off = null;
      offs.push(onVisible(el, v => {
        if (v && !off) off = on(window, 'deviceorientation', e => { if (e.beta != null) tiltTo(e); }, { passive: true });
        else if (!v && off) { off(); off = null; tiltTo.cancel(); }
      }), () => { off && off(); off = null; tiltTo.cancel(); });
    }
    return () => {
      offs.forEach(f => f()); move.cancel();
      ['--spark-rx', '--spark-ry', '--spark-persp', '--spark-tscale'].forEach(v => el.style.removeProperty(v));
      clearTimeout(settle); el.style.willChange = '';
      el.classList.remove('is-tilting', 'is-tilt-active');
      unpin(); unfoil();
      g && g.remove();
    };
  },
};
