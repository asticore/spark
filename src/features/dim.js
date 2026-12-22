/* dim — hover/focus one child of a list or grid and the siblings dim; optional floating image preview.
   <ul class="spark-dim"><li data-spark-image="a.jpg">Project</li>…</ul>   data-spark-opacity=".35" data-spark-blur="2" data-spark-items=".row" data-spark-preview="false"
   The hovered child gets .is-hovered. Keyboard focus-within works; touch never dims. */
import { on, finePointer, motionOK } from '../core.js';

const posRef = new WeakMap();
export default {
  name: 'dim',
  selector: '.spark-dim',
  defaults: { opacity: .35, blur: 0, preview: true, items: '' },
  init(el, o) {
    const kids = () => o.items ? [...el.querySelectorAll(o.items)] : [...el.children].filter(c => !c.classList.contains('spark-dim__preview'));
    const s = el.style, saved = [s.getPropertyValue('--spark-dim-opacity'), s.getPropertyValue('--spark-dim-blur')];
    if (!el.style.getPropertyValue('--spark-dim-opacity')) s.setProperty('--spark-dim-opacity', o.opacity);
    if (o.blur) s.setProperty('--spark-dim-blur', o.blur + 'px');
    el.classList.add('spark-dim-on');
    const fine = finePointer();
    let cur = null, pv = null, restorePos = false, ptr = 0, shown = '';
    if (o.preview && fine && motionOK()) {
      if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; restorePos = true; }
      pv = document.createElement('div');
      pv.className = 'spark-dim__preview';
      pv.setAttribute('aria-hidden', 'true');
      el.append(pv);
    }
    const itemOf = t => { const k = kids(); let n = t instanceof Element ? t : null; while (n && n.parentElement !== el && !k.includes(n)) n = n.parentElement; return n && k.includes(n) ? n : null; };
    // fade via WAAPI so the children's own `transition`s are never overridden
    const dur = parseFloat(getComputedStyle(el).getPropertyValue('--spark-duration')) * (/ms\s*$/.test(getComputedStyle(el).getPropertyValue('--spark-duration')) ? 1 : 1000) || 300;
    const anims = [];
    const fade = change => {
      if (!motionOK() || !el.animate) return change();
      const k = kids(), from = k.map(n => { const c = getComputedStyle(n); return [c.opacity, c.filter]; });
      change();
      k.forEach((n, i) => {
        const c = getComputedStyle(n);
        if (c.opacity === from[i][0] && c.filter === from[i][1]) return;
        try { anims.push(n.animate([{ opacity: from[i][0], filter: from[i][1] }, { opacity: c.opacity, filter: c.filter }], { duration: dur, easing: 'ease' })); } catch (_) {}
      });
      if (anims.length > 64) anims.splice(0, anims.length - 64);
    };
    const set = it => {
      if (it === cur) return;
      fade(() => {
        if (cur) cur.classList.remove('is-hovered');
        cur = it;
        el.classList.toggle('spark-dim-active', !!it);
        if (it) it.classList.add('is-hovered');
      });
      if (pv) {
        const src = it && it.dataset.sparkImage;
        pv.classList.toggle('is-on', !!src && ptr);
        if (src && shown !== src) { shown = src; pv.style.backgroundImage = 'url("' + src.replace(/["\\]/g, '') + '")'; }
      }
    };
    const move = e => {
      if (e.pointerType === 'touch') return;
      ptr = 1;
      set(itemOf(e.target));
      if (pv && cur && cur.dataset.sparkImage) {
        const r = el.getBoundingClientRect();
        pv.style.translate = (e.clientX - r.left) + 'px ' + (e.clientY - r.top) + 'px';
        pv.classList.add('is-on');
      }
    };
    const offs = [
      on(el, 'pointermove', move),
      on(el, 'pointerover', move),
      on(el, 'pointerleave', e => { if (e.pointerType === 'touch') return; ptr = 0; pv && pv.classList.remove('is-on'); set(el.contains(document.activeElement) && document.activeElement.matches(':focus-visible') ? itemOf(document.activeElement) : null); }),
      on(el, 'focusin', e => { try { if (e.target.matches(':focus-visible')) { ptr = 0; pv && pv.classList.remove('is-on'); set(itemOf(e.target)); } } catch (_) {} }),
      on(el, 'focusout', e => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) { if (!el.matches(':hover')) set(null); } }),
    ];
    return () => {
      offs.forEach(f => f());
      anims.forEach(a => { try { a.cancel(); } catch (_) {} });
      if (cur) cur.classList.remove('is-hovered');
      el.classList.remove('spark-dim-on', 'spark-dim-active');
      saved[0] ? s.setProperty('--spark-dim-opacity', saved[0]) : s.removeProperty('--spark-dim-opacity');
      saved[1] ? s.setProperty('--spark-dim-blur', saved[1]) : s.removeProperty('--spark-dim-blur');
      pv && pv.remove();
      if (restorePos) el.style.position = '';
    };
  },
};
