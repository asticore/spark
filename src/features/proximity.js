/* proximity — letters (or icons) react to how close the pointer is.
   <h2 class="spark-proximity" data-spark-weight="800" data-spark-scale="1.3">Hover the letters</h2>
   <div class="spark-proximity cluster" data-spark-mode="items"><span data-spark-item>…</span>…</div>   (icon dock)
   Each piece interpolates by distance within `radius` px: scale, font weight (variable fonts), lift, color. */
import { on, onVisible, motionOK, finePointer } from '../core.js';

const subs = new Set();
let docOff = null;
const subscribe = fn => {
  subs.add(fn);
  if (!docOff) docOff = on(document, 'pointermove', e => subs.forEach(f => f(e)), { passive: true });
  return () => { subs.delete(fn); if (!subs.size && docOff) { docOff(); docOff = null; } };
};

// split into grapheme clusters when the browser can, so emoji / combining marks stay whole
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const chars = w => (seg ? [...seg.segment(w)].map(s => s.segment) : [...w]);

export default {
  name: 'proximity',
  selector: '.spark-proximity',
  defaults: { radius: 120, scale: 1.4, weight: 0, lift: 0, color: '', mode: 'letters' },
  init(el, o) {
    if (!finePointer() || !motionOK()) return;
    let saved = null, pieces;
    if (o.mode === 'items') pieces = [...el.querySelectorAll('[data-spark-item]')];
    else {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length > 300 || el.querySelector('a,button,input,select,textarea,img,svg,video')) return; // flattening would destroy interactive/embedded content
      saved = el.innerHTML;
      const sr = document.createElement('span');
      sr.className = 'spark-proximity__sr'; sr.textContent = text;
      const vis = document.createElement('span');
      vis.className = 'spark-proximity__pieces'; vis.setAttribute('aria-hidden', 'true');
      text.split(' ').forEach((w, k) => {
        if (k) vis.append(' ');
        const wrap = document.createElement('span');
        wrap.className = 'spark-proximity__w';
        chars(w).forEach(c => { const s = document.createElement('span'); s.className = 'spark-proximity__c'; s.textContent = c; wrap.append(s); });
        vis.append(wrap);
      });
      el.textContent = '';
      el.append(sr, vis);
      pieces = [...vis.querySelectorAll('.spark-proximity__c')];
    }
    if (!pieces.length) return;
    const rad = Math.max(1, o.radius);
    const base = parseFloat(getComputedStyle(el).fontWeight) || 400;
    const keep = pieces.map(p => ({ t: p.style.translate, s: p.style.scale, w: p.style.fontWeight }));
    if (o.color) { el.style.setProperty('--spark-pcolor', o.color); el.classList.add('has-pcolor'); }
    el.classList.add('is-proximity');
    let px = 0, py = 0, raf = 0, dirty = false, unsub = null;
    const paint = (p, t) => {
      p.style.scale = t ? (1 + (o.scale - 1) * t).toFixed(3) : '';
      p.style.translate = t && o.lift ? '0 ' + (-o.lift * t).toFixed(2) + 'px' : '';
      if (o.weight) p.style.fontWeight = t ? Math.round(base + (o.weight - base) * t) : '';
      if (o.color) p.style.setProperty('--spark-p', t.toFixed(3));
    };
    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const near = px > r.left - rad && px < r.right + rad && py > r.top - rad && py < r.bottom + rad;
      if (!near && !dirty) return;
      dirty = near;
      const rects = pieces.map(p => p.getBoundingClientRect()); // all reads, then writes
      pieces.forEach((p, i) => {
        const b = rects[i];
        const d = near ? Math.hypot(px - (b.left + b.width / 2), py - (b.top + b.height / 2)) : rad;
        const t = Math.max(0, 1 - d / rad);
        paint(p, t * t * (3 - 2 * t));
      });
    };
    const move = e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(frame); };
    const stopVis = onVisible(el, v => {
      if (v && !unsub) unsub = subscribe(move);
      else if (!v && unsub) { unsub(); unsub = null; px = py = -1e5; dirty = true; frame(); }
    });
    return () => {
      stopVis(); unsub && unsub(); cancelAnimationFrame(raf);
      if (saved !== null) el.innerHTML = saved;
      else pieces.forEach((p, i) => { p.style.translate = keep[i].t; p.style.scale = keep[i].s; p.style.fontWeight = keep[i].w; p.style.removeProperty('--spark-p'); });
      el.style.removeProperty('--spark-pcolor');
      el.classList.remove('has-pcolor', 'is-proximity');
    };
  },
};
