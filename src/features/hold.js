/* hold: a button that must be held until it fills, for actions that are hard to undo.
   <button class="btn tone-danger spark-hold" data-spark-done="Deleted">Hold to delete</button>
   The button's normal click (or form submit) only happens after the hold; `spark:done` fires too.
   Works with a pointer, Space and Enter. Screen readers and voice control, which can't hold, press twice instead. */
import { on, phrase } from '../core.js';
import { relative, setAttr } from './_dom.js';

export default {
  name: 'hold',
  selector: '.spark-hold',
  defaults: { duration: 1200, done: '' },
  init(el, o) {
    const unpin = relative(el), fill = document.createElement('span'), live = document.createElement('span');
    fill.className = 'spark-hold__fill'; fill.setAttribute('aria-hidden', 'true');
    live.className = 'spark-hold__live'; live.setAttribute('aria-live', 'polite');
    el.classList.add('spark-hold--on');
    el.prepend(fill); el.after(live);
    const undo = setAttr(el, 'aria-description', phrase('Hold to confirm'));
    let timer = 0, back = 0, armed = 0, pass = false, pressed = false, kids = null;
    fill.style.setProperty('--spark-hold', o.duration + 'ms');
    const cancel = () => { clearTimeout(timer); timer = 0; el.classList.remove('is-holding'); };
    const restore = () => { clearTimeout(back); el.classList.remove('is-done'); live.textContent = ''; if (kids) { el.replaceChildren(...kids); kids = null; } };
    const finish = through => {
      cancel(); clearTimeout(armed); armed = 0;
      restore();
      el.classList.add('is-done');
      if (o.done) { kids = [...el.childNodes]; el.replaceChildren(fill, o.done); live.textContent = o.done; }
      back = setTimeout(restore, 1800);
      if (!through) { pass = true; try { el.click(); } finally { pass = false; } }
      el.dispatchEvent(new CustomEvent('spark:done', { bubbles: true }));
    };
    const start = () => {
      if (timer || el.disabled || el.classList.contains('is-done')) return;
      void fill.offsetWidth;
      el.classList.add('is-holding');
      timer = setTimeout(() => finish(), o.duration);
    };
    const offs = [
      on(el, 'pointerdown', e => { pressed = true; if (!e.button) start(); }),
      on(el, 'keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } }),
      on(el, 'keyup', e => { if (e.key === ' ') e.preventDefault(); cancel(); }),
      ...['pointerup', 'pointerleave', 'pointercancel', 'blur'].map(t => on(el, t, cancel)),
      on(el, 'contextmenu', e => { if (timer) e.preventDefault(); }),
      on(el, 'click', e => {
        if (pass) return;
        if (armed && !pressed && !el.classList.contains('is-done')) return finish(true); // second press without a pointer (assistive technology): let this click through
        e.preventDefault(); e.stopImmediatePropagation();
        const byPointer = pressed; pressed = false;
        if (byPointer || el.classList.contains('is-done')) return; // a short press does nothing
        live.textContent = phrase('Press again to confirm');
        armed = setTimeout(() => { armed = 0; live.textContent = ''; }, 5000);
      }, true),
    ];
    return () => { cancel(); restore(); clearTimeout(armed); offs.forEach(f => f()); undo(); unpin(); fill.remove(); live.remove(); el.classList.remove('spark-hold--on'); };
  },
};
