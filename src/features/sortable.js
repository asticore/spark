/* sortable — drag-to-reorder lists (pointer, touch long-press, keyboard) with FLIP animation.
   <ul class="spark-sortable" data-spark-group="tasks">
     <li><span data-spark-handle>⋮⋮</span> Write docs</li> <li>Ship it</li></ul>
   Connected lists share data-spark-group. Keyboard: focus an item, Space/Enter picks it up, arrows move,
   Space/Enter drops (so does moving focus away), Esc cancels. Fires spark:sort { item, from, to, oldIndex, newIndex } on the target list. */
import { motionOK, on, phrase } from '../core.js';

const reg = new WeakMap();   // list el -> api
const groups = new Map();    // group -> Set(api)
let kb = null;               // keyboard pick-up (one at a time)
let live = null, liveN = 0;  // shared aria-live region
const say = t => { if (live) live.textContent = t; };
const NOPICK = 'a,button,input,select,textarea,label,summary,[contenteditable]';

const flip = (its, fn) => {
  const first = new Map(its.map(i => [i, i.getBoundingClientRect()]));
  fn();
  if (!motionOK()) return;
  first.forEach((a, i) => {
    const b = i.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if ((dx || dy) && i.animate) i.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease' });
  });
};
const put = (L, item, idx) => {
  const its = L.items().filter(x => x !== item), ref = its[idx];
  if (ref) L.el.insertBefore(item, ref); else if (its.length) its[its.length - 1].after(item); else L.el.appendChild(item);
};
const emit = (item, from, to, oldIndex, newIndex) => {
  if (from === to && oldIndex === newIndex) return;
  to.el.dispatchEvent(new CustomEvent('spark:sort', { bubbles: true, detail: { item, from: from.el, to: to.el, oldIndex, newIndex } }));
};

export default {
  name: 'sortable',
  selector: '.spark-sortable',
  defaults: { group: '', items: '', delay: 200, animate: true },
  init(el, o) {
    const items = () => [...el.children].filter(c => !c.classList.contains('spark-sortable__ph') && (!o.items || c.matches(o.items)));
    const me = { el, items, o };
    reg.set(el, me);
    if (o.group) { if (!groups.has(o.group)) groups.set(o.group, new Set()); groups.get(o.group).add(me); }
    if (!live) { live = document.createElement('div'); live.className = 'spark-sortable__live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live); }
    liveN++;
    el.classList.add('spark-sortable-on');
    const tabbed = new Set();
    const prep = () => items().forEach(i => {
      i.classList.add('spark-sortable__item');
      if (!i.hasAttribute('tabindex')) { i.tabIndex = 0; tabbed.add(i); }
    });
    prep();
    const mo = new MutationObserver(prep);
    mo.observe(el, { childList: true });
    const peers = () => (o.group && groups.get(o.group) ? [...groups.get(o.group)] : [me]).sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1));
    const name = L => L.el.getAttribute('aria-label') || phrase('list {0}', peers().indexOf(L) + 1);
    const dropped = (it, from, to, i) => { const n = to.items().indexOf(it); emit(it, from, to, i, n); say(phrase('Dropped at position {0} in {1}', n + 1, name(to))); };
    const lists = () => [...new Set(peers().flatMap(L => L.items()))];

    /* ---------------------------------------------------------- pointer */
    let d = null, offDoc = [];
    const itemOf = n => { while (n && n.parentNode !== el) n = n.parentNode; return n; };
    const listAt = (x, y) => {
      const n = document.elementFromPoint(x, y);
      for (let l = n && n.closest('.spark-sortable'); l; l = l.parentElement && l.parentElement.closest('.spark-sortable')) {
        const L = reg.get(l);
        if (L && peers().includes(L)) return L;
      }
      return reg.get(d.ph.parentNode);
    };
    const after = (r, x, y, col) => (col ? y < r.top + r.height / 2 : y < r.top || (y < r.bottom && x < r.left + r.width / 2));
    function place(x, y) {
      const L = listAt(x, y), its = L.items().filter(i => i !== d.item), rs = its.map(i => i.getBoundingClientRect());
      const col = rs.every(r => Math.abs(r.left - rs[0].left) < 2);
      const k = rs.findIndex(r => after(r, x, y, col));
      const ref = k < 0 ? null : its[k];
      const sk = (n, f) => (n === d.item ? n[f] : n), last = its[its.length - 1];
      const same = d.ph.parentNode === L.el && (ref ? sk(d.ph.nextElementSibling, 'nextElementSibling') === ref : !last || sk(d.ph.previousElementSibling, 'previousElementSibling') === last);
      if (same) return;
      const run = () => (ref ? L.el.insertBefore(d.ph, ref) : its.length ? its[its.length - 1].after(d.ph) : L.el.appendChild(d.ph));
      o.animate ? flip(lists().filter(i => i !== d.item), run) : run();
    }
    function start() {
      const it = d.item, r = it.getBoundingClientRect(), cs = getComputedStyle(it);
      d.started = true; d.from = me; d.oldIndex = items().indexOf(it); d.css = it.style.cssText;
      d.gx = d.x - r.left; d.gy = d.y - r.top;
      const ph = d.ph = document.createElement(it.tagName);
      ph.className = 'spark-sortable__ph'; ph.setAttribute('aria-hidden', 'true');
      ph.style.cssText = `width:${r.width}px;height:${r.height}px;margin:${cs.margin};flex:none`;
      it.before(ph);
      it.classList.add('is-dragging');
      it.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:9999`;
      say(phrase('Dragging'));
    }
    function end(commit) {
      clearTimeout(d.timer);
      offDoc.forEach(f => f()); offDoc = [];
      const x = d, it = x.item;
      d = null;
      if (!x.started) return;
      const r = it.getBoundingClientRect(), to = reg.get(x.ph.parentNode) || x.from;
      it.classList.remove('is-dragging');
      it.style.cssText = x.css;
      if (commit) { x.ph.replaceWith(it); movedFrom(it, r); dropped(it, x.from, to, x.oldIndex); }
      else x.ph.remove();
    }
    const movedFrom = (it, r) => {
      if (!motionOK() || !o.animate || !it.animate) return;
      const b = it.getBoundingClientRect();
      it.animate([{ transform: `translate(${r.left - b.left}px,${r.top - b.top}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
    };
    const track = (e) => {
      const keep = ev => ev.preventDefault();
      const mv = ev => {
        if (!d || ev.pointerId !== d.id) return;
        d.x = ev.clientX; d.y = ev.clientY;
        const dist = Math.hypot(d.x - d.x0, d.y - d.y0);
        if (!d.started) {
          if (d.touch) { if (dist > 8) end(false); return; }
          if (dist > 4) start(); else return;
        }
        d.item.style.left = d.x - d.gx + 'px'; d.item.style.top = d.y - d.gy + 'px';
        if (d.y < 40) scrollBy(0, -14); else if (d.y > innerHeight - 40) scrollBy(0, 14);
        place(d.x, d.y);
      };
      const up = ev => { if (d && ev.pointerId === d.id) end(ev.type === 'pointerup'); };
      offDoc.push(on(document, 'pointermove', mv), on(document, 'pointerup', up), on(document, 'pointercancel', up),
        on(document, 'selectstart', keep), on(document, 'contextmenu', ev => { if (d && d.touch) ev.preventDefault(); }),
        on(document, 'keydown', ev => { if (ev.key === 'Escape') end(false); }));
    };
    /** End a keyboard pick-up: drop where it is, or cancel back to where it was. */
    const release = cancel => {
      const { item: it, from, oldIndex } = kb, L = reg.get(it.parentNode);
      kb = null;
      it.classList.remove('is-picked'); it.removeAttribute('aria-pressed');
      if (!L) return; // the page took it out of the list
      if (cancel) { flip(lists(), () => put(from, it, oldIndex)); say(phrase('Cancelled')); it.focus(); return; }
      dropped(it, from, L, oldIndex);
    };
    const offs = [
      on(el, 'pointerdown', e => {
        if (kb) release();
        if (d || (e.button > 0 && e.pointerType === 'mouse')) return;
        const it = itemOf(e.target);
        if (!it || !items().includes(it)) return;
        const h = it.querySelector('[data-spark-handle]');
        if (h ? !e.target.closest('[data-spark-handle]') : e.target.closest(NOPICK)) return;
        d = { item: it, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
        if (d.touch) d.timer = setTimeout(() => d && start(), o.delay);
        track();
      }),
      // activeElement is still the item when only the window lost focus: keep it picked up then
      on(el, 'focusout', e => { if (kb && e.target === kb.item && !kb.moving && document.activeElement !== kb.item) release(); }),
      // always on: Safari ignores a touchmove listener added while the finger is already down
      on(el, 'touchmove', e => { if (d && d.started) e.preventDefault(); }, { passive: false }),
      on(el, 'dragstart', e => { if (itemOf(e.target)) e.preventDefault(); }),
      /* ---------------------------------------------------------- keyboard */
      on(el, 'keydown', e => {
        const it = e.target;
        if (kb && !kb.item.isConnected) kb = null; // removed by the page while picked up
        if (e.altKey || e.ctrlKey || e.metaKey || it.parentNode !== el || !items().includes(it)) return;
        const k = e.key;
        if (!kb) {
          if (k !== ' ' && k !== 'Enter') return;
          kb = { item: it, from: me, oldIndex: items().indexOf(it) };
          it.classList.add('is-picked'); it.setAttribute('aria-pressed', 'true');
          say(phrase('Picked up item {0} of {1} in {2}. Arrow keys move, Space drops, Escape cancels.', kb.oldIndex + 1, items().length, name(me)));
        } else if (kb.item !== it) return;
        else if (k === ' ' || k === 'Enter' || k === 'Escape') release(k === 'Escape');
        else {
          const dl = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : k === 'ArrowDown' || k === 'ArrowRight' ? 1 : 0;
          if (!dl) return;
          const L = reg.get(it.parentNode), its = L.items(), i = its.indexOf(it), j = i + dl, ps = peers(), pj = ps.indexOf(L) + dl;
          kb.moving = true; // moving the node blurs it for a moment
          if (j >= 0 && j < its.length) flip(lists(), () => put(L, it, j));
          else if (ps[pj]) flip(lists(), () => put(ps[pj], it, dl > 0 ? 0 : 1e9));
          const N = reg.get(it.parentNode);
          it.focus(); kb.moving = false;
          say(phrase('Position {0} of {1} in {2}', N.items().indexOf(it) + 1, N.items().length, name(N)));
        }
        e.preventDefault();
      }),
    ];
    return () => {
      if (d) end(false);
      if (kb && el.contains(kb.item)) { kb.item.classList.remove('is-picked'); kb.item.removeAttribute('aria-pressed'); put(kb.from, kb.item, kb.oldIndex); kb = null; }
      offs.forEach(f => f());
      mo.disconnect();
      items().forEach(i => i.classList.remove('spark-sortable__item'));
      tabbed.forEach(i => i.removeAttribute('tabindex'));
      el.classList.remove('spark-sortable-on');
      el.querySelectorAll('.spark-sortable__ph').forEach(n => n.remove());
      reg.delete(el);
      if (o.group && groups.has(o.group)) { groups.get(o.group).delete(me); if (!groups.get(o.group).size) groups.delete(o.group); }
      if (!--liveN && live) { live.remove(); live = null; }
    };
  },
};
