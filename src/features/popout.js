/* popout — "poster breaking its frame": a cut-out that overflows the card and gains depth.
   <div class="spark-popout rounded-xl" data-spark-depth="24">
     <div class="spark-popout__bg" style="background-image:url(sky.jpg)"></div>
     <img class="spark-popout__fg" src="hero-cutout.png" alt="…">
   </div>
   Pointer (fine pointers) and/or scroll shift the layers at different depths. */
import { on, onScroll, motionOK, finePointer } from '../core.js';

export default {
  name: 'popout',
  selector: '.spark-popout',
  defaults: { depth: 20, tilt: 8, mode: 'both' },
  init(el, o) {
    let restorePos = false;
    if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; restorePos = true; }
    const undoPos = () => { if (restorePos) el.style.position = ''; };
    const bg = el.querySelector(':scope > .spark-popout__bg');
    if (!bg || !motionOK()) return undoPos;
    const ptr = finePointer() && o.mode !== 'scroll', scr = o.mode !== 'pointer';
    if (!ptr && !scr) return undoPos;
    const clip = document.createElement('div');
    clip.className = 'spark-popout__clip';
    const mark = document.createComment('spark-popout');
    bg.replaceWith(mark); clip.appendChild(bg); mark.replaceWith(clip);
    el.style.setProperty('--spark-depth', o.depth + 'px');
    el.style.setProperty('--spark-tilt', o.tilt + 'deg');
    el.classList.add('is-popout');
    const offs = [];
    // Pointer tilt is eased in JS (no `transition` on the host, so Shine card transitions stay intact);
    // the host only gets a transform while .is-tilting (hovered or settling).
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const write = () => { el.style.setProperty('--spark-px', cx.toFixed(3)); el.style.setProperty('--spark-py', cy.toFixed(3)); };
    const tick = () => {
      cx += (tx - cx) * .2; cy += (ty - cy) * .2;
      const done = Math.abs(tx - cx) < .002 && Math.abs(ty - cy) < .002;
      if (done) { cx = tx; cy = ty; }
      write();
      if (done) { raf = 0; if (!tx && !ty) { el.classList.remove('is-tilting'); el.style.removeProperty('--spark-px'); el.style.removeProperty('--spark-py'); } }
      else raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    if (ptr) {
      const move = e => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        tx = Math.max(-1, Math.min(1, (e.clientX - rect.left) / rect.width * 2 - 1)); ty = Math.max(-1, Math.min(1, (e.clientY - rect.top) / rect.height * 2 - 1));
        el.classList.add('is-tilting'); kick();
      };
      const leave = () => { tx = ty = 0; kick(); };
      offs.push(on(el, 'pointermove', move), on(el, 'pointerleave', leave), () => { cancelAnimationFrame(raf); raf = 0; });
    }
    const stopScroll = scr ? onScroll((y, vh) => {
      const r = el.getBoundingClientRect();
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      return () => el.style.setProperty('--spark-sy', p.toFixed(3));
    }) : null;
    return () => {
      offs.forEach(f => f()); stopScroll && stopScroll();
      ['--spark-depth', '--spark-tilt', '--spark-px', '--spark-py', '--spark-sy'].forEach(v => el.style.removeProperty(v));
      el.classList.remove('is-popout', 'is-tilting');
      clip.replaceWith(bg);
      undoPos();
    };
  },
};
