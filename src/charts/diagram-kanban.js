/* diagram-kanban — kanban board from plain HTML; drag cards between / within columns.
   <div class="spark-diagram-kanban">
     <section data-spark-col="To do" data-spark-limit="3"><article>Write docs</article><article>Fix bug</article></section>
     <section data-spark-col="Doing">…</section></div>
   Mouse / touch (long-press) drag, or keyboard: focus a card, Space picks up, ←→ change column, ↑↓ reorder,
   Space drops (so does moving focus away), Esc cancels. WIP limit blocks drops into a full column. Fires spark:move { card, from, to, index, fromIndex }. */
import { motionOK, on, phrase } from '../core.js';

const NOPICK = 'a,button,input,select,textarea,label,summary,[contenteditable]';

export default {
  name: 'diagram-kanban',
  selector: '.spark-diagram-kanban',
  defaults: { delay: 200, animate: true, title: '' },
  init(el, o) {
    const undo = [];
    const attr = (n, k, v) => { undo.push([n, k, n.getAttribute(k)]); n.setAttribute(k, v); };
    const cols = [...el.querySelectorAll(':scope > [data-spark-col]')].map(c => ({
      el: c, title: c.getAttribute('data-spark-col') || '', limit: Math.max(0, parseInt(c.getAttribute('data-spark-limit'), 10) || 0),
    }));
    if (!cols.length) return;
    const colOf = n => cols.find(c => c.el === n);
    const live = document.createElement('div');
    live.className = 'spark-kanban__live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
    el.appendChild(live);
    const say = t => { live.textContent = t; };
    el.classList.add('spark-kanban-on');
    if (o.title) attr(el, 'aria-label', o.title);
    const isCard = c => !c.classList.contains('spark-kanban__head') && !c.classList.contains('spark-kanban__ph') && !/^H[1-6]$/.test(c.tagName);
    const cards = c => [...c.el.children].filter(isCard);
    cols.forEach(c => {
      attr(c.el, 'role', 'group'); attr(c.el, 'aria-label', c.title);
      c.head = c.el.querySelector(':scope > .spark-kanban__head, :scope > h1,:scope > h2,:scope > h3,:scope > h4');
      if (!c.head) { c.head = document.createElement('div'); c.head.className = 'spark-kanban__head'; const h = document.createElement('h3'); h.textContent = c.title; c.head.appendChild(h); c.el.prepend(c.head); undo.push([c.head, 0]); }
      c.count = document.createElement('span'); c.count.className = 'spark-kanban__count';
      c.head.appendChild(c.count); undo.push([c.count, 0]);
    });
    const added = new Set();
    const prep = () => cols.forEach(c => {
      cards(c).forEach(k => { k.classList.add('spark-kanban__card'); if (!k.hasAttribute('tabindex')) { k.tabIndex = 0; added.add(k); } });
      const n = cards(c).length;
      const tx = String(c.limit ? `${n}/${c.limit}` : n);
      if (c.count.textContent !== tx) c.count.textContent = tx;
      c.el.classList.toggle('is-over', !!c.limit && n > c.limit);
    });
    prep();
    const mo = new MutationObserver(prep);
    cols.forEach(c => mo.observe(c.el, { childList: true }));

    const full = (c, k) => c.limit && k.parentNode !== c.el && cards(c).length >= c.limit;
    const flip = fn => {
      const first = new Map(cols.flatMap(c => cards(c)).map(i => [i, i.getBoundingClientRect()]));
      fn();
      if (!o.animate || !motionOK()) return;
      first.forEach((a, i) => {
        const b = i.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if ((dx || dy) && i.animate) i.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease' });
      });
    };
    const put = (c, k, idx) => {
      const its = cards(c).filter(x => x !== k), ref = its[idx];
      if (ref) c.el.insertBefore(k, ref); else if (its.length) its[its.length - 1].after(k); else c.el.appendChild(k);
    };
    const emit = (card, from, to, fromIndex) => {
      const index = cards(to).indexOf(card);
      if (from === to && fromIndex === index) return;
      el.dispatchEvent(new CustomEvent('spark:move', { bubbles: true, detail: { card, from: from.el, to: to.el, index, fromIndex } }));
    };
    const mark = k => cols.forEach(c => { c.el.classList.toggle('is-full', !!k && !!full(c, k)); if (!k) c.el.classList.remove('is-target'); });

    /* ---------------------------------------------------------- pointer */
    let d = null, kb = null, offDoc = [];
    function place(x, y) {
      const hit = document.elementFromPoint(x, y), t = hit && colOf(hit.closest('[data-spark-col]'));
      cols.forEach(c => c.el.classList.toggle('is-target', c === t && !full(c, d.card)));
      if (!t || full(t, d.card)) return;
      const its = cards(t).filter(i => i !== d.card);
      const ref = its.find(i => { const r = i.getBoundingClientRect(); return y < r.top + r.height / 2; });
      const sk = (n, f) => (n === d.card ? n[f] : n), last = its[its.length - 1];
      if (d.ph.parentNode === t.el && (ref ? sk(d.ph.nextElementSibling, 'nextElementSibling') === ref : !last || sk(d.ph.previousElementSibling, 'previousElementSibling') === last)) return;
      flip(() => (ref ? t.el.insertBefore(d.ph, ref) : last ? last.after(d.ph) : t.el.appendChild(d.ph)));
    }
    function start() {
      const k = d.card, r = k.getBoundingClientRect();
      d.started = true; d.from = colOf(k.parentNode); d.fromIndex = cards(d.from).indexOf(k); d.css = k.style.cssText;
      d.gx = d.x - r.left; d.gy = d.y - r.top;
      const ph = d.ph = document.createElement('div');
      ph.className = 'spark-kanban__ph'; ph.setAttribute('aria-hidden', 'true'); ph.style.height = r.height + 'px';
      k.before(ph);
      k.classList.add('is-dragging');
      k.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:9999`;
      mark(k); say(phrase('Dragging {0}', k.textContent.trim().slice(0, 40)));
    }
    function end(commit) {
      clearTimeout(d.timer);
      offDoc.forEach(f => f()); offDoc = [];
      const x = d, k = x.card;
      d = null;
      if (!x.started) return;
      const r = k.getBoundingClientRect(), to = colOf(x.ph.parentNode) || x.from;
      k.classList.remove('is-dragging');
      k.style.cssText = x.css;
      mark(null);
      if (!commit) return x.ph.remove();
      x.ph.replaceWith(k);
      if (o.animate && motionOK() && k.animate) { const b = k.getBoundingClientRect(); k.animate([{ transform: `translate(${r.left - b.left}px,${r.top - b.top}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); }
      emit(k, x.from, to, x.fromIndex);
      say(phrase('Dropped in {0}, position {1}', to.title, cards(to).indexOf(k) + 1));
    }
    const track = () => {
      const mv = e => {
        if (!d || e.pointerId !== d.id) return;
        d.x = e.clientX; d.y = e.clientY;
        const dist = Math.hypot(d.x - d.x0, d.y - d.y0);
        if (!d.started) {
          if (d.touch) { if (dist > 8) end(false); return; }
          if (dist > 4) start(); else return;
        }
        d.card.style.left = d.x - d.gx + 'px'; d.card.style.top = d.y - d.gy + 'px';
        const b = el.getBoundingClientRect();
        if (d.x < b.left + 40) el.scrollLeft -= 14; else if (d.x > b.right - 40) el.scrollLeft += 14;
        if (d.y < 40) scrollBy(0, -14); else if (d.y > innerHeight - 40) scrollBy(0, 14);
        place(d.x, d.y);
      };
      const up = e => { if (d && e.pointerId === d.id) end(e.type === 'pointerup'); };
      offDoc.push(on(document, 'pointermove', mv), on(document, 'pointerup', up), on(document, 'pointercancel', up),
        on(document, 'selectstart', e => e.preventDefault()),
        on(document, 'contextmenu', e => { if (d && d.touch) e.preventDefault(); }),
        on(document, 'keydown', e => { if (e.key === 'Escape') end(false); }));
    };
    const cardOf = n => { const k = n && n.closest('.spark-kanban__card'); return k && el.contains(k) && colOf(k.parentNode) ? k : null; };
    /** End a keyboard pick-up: drop where it is, or cancel back to where it was. */
    const release = cancel => {
      const { card: k, from, fromIndex } = kb, to = colOf(k.parentNode);
      kb = null; mark(null);
      k.classList.remove('is-picked'); k.removeAttribute('aria-pressed');
      if (!to) return; // the page took it off the board
      if (cancel) { flip(() => put(from, k, fromIndex)); say(phrase('Cancelled')); k.focus(); return; }
      emit(k, from, to, fromIndex); say(phrase('Dropped in {0}, position {1}', to.title, cards(to).indexOf(k) + 1));
    };
    const offs = [
      // always on: Safari ignores a touchmove listener added while the finger is already down
      on(el, 'touchmove', e => { if (d && d.started) e.preventDefault(); }, { passive: false }),
      on(el, 'pointerdown', e => {
        const k = cardOf(e.target);
        if (kb) release();
        if (!k || d || (e.button > 0 && e.pointerType === 'mouse')) return;
        const own = e.target.closest(NOPICK);
        if (own && k.contains(own)) return;
        d = { card: k, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
        if (d.touch) d.timer = setTimeout(() => d && start(), o.delay);
        track();
      }),
      // activeElement is still the card when only the window lost focus: keep it picked up then
      on(el, 'focusout', e => { if (kb && e.target === kb.card && !kb.moving && document.activeElement !== kb.card) release(); }),
      on(el, 'dragstart', e => { if (cardOf(e.target)) e.preventDefault(); }),
      /* --------------------------------------------------------- keyboard */
      on(el, 'keydown', e => {
        const k = e.target;
        if (kb && !kb.card.isConnected) { kb = null; mark(null); } // removed by the page while picked up
        if (e.altKey || e.ctrlKey || e.metaKey || !k.classList || !k.classList.contains('spark-kanban__card') || !colOf(k.parentNode)) return;
        const key = e.key;
        if (!kb) {
          if (key !== ' ' && key !== 'Enter') return;
          kb = { card: k, from: colOf(k.parentNode), fromIndex: cards(colOf(k.parentNode)).indexOf(k) };
          k.classList.add('is-picked'); k.setAttribute('aria-pressed', 'true'); mark(k);
          say(phrase('Picked up card in {0}. Arrows move, Space drops, Escape cancels.', kb.from.title));
        } else if (kb.card !== k) return;
        else if (key === ' ' || key === 'Enter' || key === 'Escape') release(key === 'Escape');
        else {
          const c = colOf(k.parentNode), i = cards(c).indexOf(k), n = cards(c).length;
          kb.moving = true; // moving the node blurs it for a moment
          if (key === 'ArrowUp' || key === 'ArrowDown') {
            const j = i + (key === 'ArrowUp' ? -1 : 1);
            if (j >= 0 && j < n) flip(() => put(c, k, j));
          } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
            const t = cols[cols.indexOf(c) + (key === 'ArrowLeft' ? -1 : 1)];
            if (t && full(t, k)) say(phrase('{0} is full (limit {1})', t.title, t.limit));
            else if (t) flip(() => put(t, k, i));
          } else { kb.moving = false; return; }
          k.focus(); kb.moving = false;
          const cc = colOf(k.parentNode);
          if (cc !== c || key.startsWith('ArrowU') || key.startsWith('ArrowD')) say(phrase('{0}, position {1} of {2}', cc.title, cards(cc).indexOf(k) + 1, cards(cc).length));
        }
        e.preventDefault();
      }),
    ];
    return () => {
      if (d) end(false);
      if (kb) { kb.card.classList.remove('is-picked'); kb.card.removeAttribute('aria-pressed'); put(kb.from, kb.card, kb.fromIndex); kb = null; mark(null); }
      offs.forEach(f => f());
      mo.disconnect();
      live.remove();
      undo.reverse().forEach(([n, k, v]) => { if (k === 0) n.remove(); else if (v == null) n.removeAttribute(k); else n.setAttribute(k, v); });
      cols.forEach(c => { c.el.classList.remove('is-over', 'is-full', 'is-target'); cards(c).forEach(k => k.classList.remove('spark-kanban__card')); });
      added.forEach(k => k.removeAttribute('tabindex'));
      el.classList.remove('spark-kanban-on');
    };
  },
};
