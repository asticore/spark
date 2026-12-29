/* scratch: rub off a foil layer to see what is under it. A button does the same without dragging.
   <div class="spark-scratch"><strong>SPARK15</strong></div>
   Fires `spark:done` when it is open. The content is in the page all along, so don't use it to keep a secret. */
import { on, phrase, motionOK } from '../core.js';
import { onResize, relative } from './_dom.js';

export default {
  name: 'scratch',
  selector: '.spark-scratch',
  lazy: true,
  defaults: { label: 'Scratch here', reveal: 0.45, brush: 38, colors: ['#94a3b8', '#e2e8f0', '#94a3b8', '#cbd5e1'], button: true },
  init(el, o) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    const unpin = relative(el);
    cv.className = 'spark-scratch__foil'; cv.setAttribute('aria-hidden', 'true');
    el.classList.add('spark-scratch--on');
    el.append(cv);
    const btn = o.button ? document.createElement('button') : null;
    if (btn) { btn.type = 'button'; btn.className = 'spark-scratch__btn'; btn.textContent = phrase('Reveal'); el.append(btn); }
    let w = 0, h = 0, last = null, open = false;
    const cover = () => {
      if (open || (cv.clientWidth === w && cv.clientHeight === h) || !cv.clientWidth) return;
      w = cv.clientWidth; h = cv.clientHeight;
      const d = Math.min(2, devicePixelRatio || 1);
      cv.width = w * d; cv.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
      const f = g.createLinearGradient(0, 0, w, h), C = o.colors.length ? o.colors : ['#94a3b8'];
      C.forEach((c, i) => { try { f.addColorStop(C.length > 1 ? i / (C.length - 1) : 0, c); } catch (e) { /* not a color */ } });
      g.fillStyle = f; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1e293b'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `600 ${Math.max(13, Math.min(20, w / 14))}px ${getComputedStyle(el).fontFamily}`;
      g.fillText(phrase(o.label), w / 2, btn ? Math.max(14, (h - btn.offsetHeight - 8) / 2) : h / 2, w - 16);
      g.globalCompositeOperation = 'destination-out'; g.lineWidth = o.brush; g.lineCap = g.lineJoin = 'round';
    };
    const finish = () => {
      if (open) return;
      open = true; last = null;
      const had = btn && document.activeElement === btn;
      el.classList.add('is-open');
      if (btn) btn.hidden = true;
      if (had) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
      el.dispatchEvent(new CustomEvent('spark:done', { bubbles: true }));
    };
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (h / r.height)]; };
    const line = p => { g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; };
    const offs = [
      onResize(cover, el),
      on(cv, 'pointerdown', e => { if (open || e.button) return; last = at(e); line([last[0] + .1, last[1]]); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } }),
      on(cv, 'pointermove', e => { if (last) line(at(e)); }),
      ...['pointerup', 'pointercancel'].map(t => on(cv, t, () => {
        if (!last) return;
        last = null;
        const a = g.getImageData(0, 0, cv.width, cv.height).data, step = 4 * 37;
        let off = 0, n = 0;
        for (let i = 3; i < a.length; i += step, n++) if (a[i] < 60) off++;
        if (off / n >= o.reveal) finish();
      })),
    ];
    if (btn) offs.push(on(btn, 'click', finish));
    if (!motionOK()) cv.style.transition = 'none';
    cover();
    return () => { offs.forEach(f => f()); cv.remove(); if (btn) btn.remove(); if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex'); el.classList.remove('spark-scratch--on', 'is-open'); unpin(); };
  },
};
