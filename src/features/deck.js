/* deck: a pile of cards you flick through. Swipe or click the top card, or use the arrow keys.
   <div class="spark-deck"><div class="card">One</div><div class="card">Two</div><div class="card">Three</div></div> */
import { on, motionOK, phrase } from '../core.js';
import { setAttr } from './_dom.js';

export default {
  name: 'deck',
  selector: '.spark-deck',
  defaults: { show: 3, rotate: 2, offset: 9, click: true },
  init(el, o) {
    const all = [...el.children], n = all.length;
    if (n < 2) return;
    const live = document.createElement('span');
    live.className = 'spark-deck__live'; live.setAttribute('aria-live', 'polite');
    const undo = [setAttr(el, 'role', el.getAttribute('role') || 'group'), setAttr(el, 'tabindex', el.getAttribute('tabindex') || '0'), setAttr(el, 'aria-roledescription', phrase('card pile'))];
    el.classList.add('spark-deck--on');
    el.style.setProperty('--spark-deck-pad', Math.min(o.show, n) * o.offset + 'px');
    el.append(live);
    let order = all.slice(), drag = null, swallow = false, anim = null;
    const lay = () => order.forEach((c, i) => {
      const d = Math.min(i, o.show - 1), s = c.style;
      s.zIndex = n - i; s.translate = `0 ${d * o.offset}px`; s.rotate = (d % 2 ? 1 : -1) * d * o.rotate + 'deg'; s.scale = 1 - d * .04; s.opacity = i < o.show ? 1 : 0;
      c.inert = i > 0;
    });
    const go = (dir, back) => {
      if (anim) anim.finish();
      const c = back ? order[n - 1] : order[0], from = [c.style.translate, c.style.rotate], out = `${dir * 115}% 12px`;
      const had = c.contains(document.activeElement);
      back ? order.unshift(order.pop()) : order.push(order.shift());
      const i = all.indexOf(order[0]);
      live.textContent = phrase('{0} of {1}', i + 1, n);
      const done = () => { anim = null; c.style.transition = ''; lay(); if (had) el.focus({ preventScroll: true }); };
      el.dispatchEvent(new CustomEvent('spark:step', { bubbles: true, detail: { index: i } }));
      if (!motionOK()) return done();
      if (back) { done(); anim = c.animate({ translate: [out, '0 0'], rotate: [dir * 12 + 'deg', '0deg'] }, { duration: 300, easing: 'ease-out' }); anim.onfinish = () => { anim = null; }; return; }
      anim = c.animate({ translate: [from[0], out], rotate: [from[1], dir * 12 + 'deg'], opacity: [1, 0] }, { duration: 260, easing: 'ease-in' });
      anim.onfinish = done;
    };
    const offs = [
      on(el, 'keydown', e => {
        if (e.target !== el || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1, true); else return;
        e.preventDefault();
      }),
      on(el, 'pointerdown', e => { swallow = false; if (!e.button && order[0].contains(e.target) && !e.target.closest('input,textarea,select')) drag = { x: e.clientX, id: e.pointerId, on: false }; }),
      on(el, 'pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = e.clientX - drag.x, s = order[0].style;
        if (!drag.on) { if (Math.abs(d) < 6) return; if (anim) anim.finish(); drag.on = true; el.classList.add('is-dragging'); try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } }
        order[0].style.transition = 'none'; s.translate = d + 'px 0'; s.rotate = d / 20 + 'deg';
      }),
      ...['pointerup', 'pointercancel'].map(t => on(el, t, e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = e.clientX - drag.x, was = drag.on;
        drag = null; el.classList.remove('is-dragging');
        if (!was) return;
        swallow = true; order[0].style.transition = '';
        if (t === 'pointerup' && Math.abs(d) > Math.min(80, el.clientWidth / 4)) go(Math.sign(d)); else lay();
      })),
      on(el, 'dragstart', e => e.preventDefault()),
      on(el, 'click', e => {
        if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); return; }
        if (o.click && order[0].contains(e.target) && !e.target.closest('a,button,input,textarea,select,label,summary,video,audio')) go(1);
      }, true),
    ];
    lay();
    return () => {
      if (anim) anim.cancel();
      offs.forEach(f => f()); undo.forEach(f => f()); live.remove();
      el.classList.remove('spark-deck--on', 'is-dragging'); el.style.removeProperty('--spark-deck-pad');
      all.forEach(c => { c.inert = false; ['z-index', 'translate', 'rotate', 'scale', 'opacity', 'transition'].forEach(p => c.style.removeProperty(p)); });
    };
  },
};
