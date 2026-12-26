/* tour — a guided tour that points at parts of the page, one step at a time.
   <ol class="spark-tour" data-spark-start="#show-me" data-spark-title="Getting started">
     <li data-spark-target="#search"><strong>Search</strong><p>Find anything on this page.</p></li>
     <li data-spark-target="#new">…</li>
   </ol>
   The list is hidden while Spark runs; without JavaScript it is a plain list of tips. A step without a target is shown in the middle. */
import { on, onScroll, motionOK, phrase } from '../core.js';

let uid = 0, running = null; // one tour at a time
const make = (tag, cls, attrs, text) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
const find = q => { try { return q ? document.querySelector(q) : null; } catch (e) { return null; } };
const visible = n => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: k => { try { localStorage.setItem(k, '1'); } catch (e) { /* private mode */ } } };

export default {
  name: 'tour',
  selector: '.spark-tour',
  defaults: { start: '', auto: false, once: '', title: '', padding: 8, next: 'Next', back: 'Back', done: 'Done' },
  init(el, o) {
    const id = 'spark-tour' + ++uid, was = el.hidden, offs = [], key = 'spark-tour:' + o.once;
    el.hidden = true;
    let end = null, timer = 0;

    const start = () => {
      if (running) running(false);
      // steps whose target is missing or hidden (a menu that isn't there on phones) are left out
      const steps = [...el.children].filter(li => { const q = li.getAttribute('data-spark-target'); return !q || visible(find(q)); });
      if (!steps.length) { console.warn('[spark] tour: no step has a visible target'); return; }
      const d = make('dialog', 'spark-tour__dialog', { 'aria-label': o.title || el.getAttribute('aria-label') || phrase('Guided tour') });
      const spot = make('div', 'spark-tour__spot', { 'aria-hidden': 'true' }), card = make('div', 'spark-tour__card'), body = make('div', 'spark-tour__body', { id, 'aria-live': 'polite' }), foot = make('div', 'spark-tour__foot');
      const count = make('span', 'spark-tour__count'), back = make('button', 'btn btn-sm btn-ghost spark-tour__btn', { type: 'button' }, phrase(o.back)), next = make('button', 'btn btn-sm spark-tour__btn spark-tour__btn--next', { type: 'button', 'aria-describedby': id }), skip = make('button', 'spark-tour__x', { type: 'button', 'aria-label': phrase('End the tour') }, '×');
      foot.append(count, back, next); card.append(skip, body, foot); d.append(spot, card);
      document.body.append(d);
      const opener = document.activeElement;
      let i = 0, target = null, stop = null, closed = false;

      const place = () => {
        const vw = document.documentElement.clientWidth, vh = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, p = o.padding, m = 12;
        const r = target && target.getBoundingClientRect(), cs = target && getComputedStyle(target);
        return () => {
          if (!r) { // no target: middle of the screen
            Object.assign(spot.style, { left: vw / 2 + 'px', top: vh / 2 + 'px', width: 0, height: 0, borderRadius: 0 });
            Object.assign(card.style, { left: (vw - cw) / 2 + 'px', top: Math.max(m, (vh - ch) / 2) + 'px' });
            return;
          }
          const L = Math.max(4, r.left - p), T = Math.max(4, r.top - p), R = Math.min(vw - 4, r.right + p), B = Math.min(vh - 4, r.bottom + p);
          Object.assign(spot.style, { left: L + 'px', top: T + 'px', width: Math.max(0, R - L) + 'px', height: Math.max(0, B - T) + 'px', borderRadius: (parseFloat(cs.borderTopLeftRadius) || 4) + p / 2 + 'px' });
          const mid = (a, b, size, full) => Math.max(m, Math.min(full - size - m, (a + b - size) / 2));
          const spots = [
            [vh - B - m >= ch + m, mid(L, R, cw, vw), B + m], [T - m >= ch + m, mid(L, R, cw, vw), T - m - ch],
            [vw - R - m >= cw + m, R + m, mid(T, B, ch, vh)], [L - m >= cw + m, L - m - cw, mid(T, B, ch, vh)],
          ];
          const [, x, y] = spots.find(q => q[0]) || [0, mid(L, R, cw, vw), vh - ch - m]; // target fills the screen: at the bottom, over it
          card.style.left = x + 'px'; card.style.top = y + 'px';
        };
      };
      const go = (k, first) => {
        i = k;
        const li = steps[i];
        target = find(li.getAttribute('data-spark-target'));
        body.replaceChildren(...[...li.childNodes].map(n => n.cloneNode(true)));
        body.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        count.textContent = phrase('{0} of {1}', i + 1, steps.length);
        back.hidden = !i;
        next.textContent = phrase(i === steps.length - 1 ? o.done : o.next);
        if (target) {
          const r = target.getBoundingClientRect(), room = 40;
          if (r.top < room || r.bottom > innerHeight - card.offsetHeight - room) target.scrollIntoView({ block: r.height > innerHeight * .6 ? 'start' : 'center', inline: 'nearest', behavior: motionOK() && !first ? 'smooth' : 'instant' });
        }
        place()();
        el.dispatchEvent(new CustomEvent('spark:step', { bubbles: true, detail: { index: i, target } }));
      };
      const finish = done => {
        if (closed) return;
        closed = true; running = end = null;
        stop(); ro.disconnect(); offD.forEach(f => f());
        if (d.open) d.close();
        d.remove();
        [root.overflow, root.scrollbarGutter] = kept;
        if (opener && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
        if (o.once) store.set(key);
        el.dispatchEvent(new CustomEvent('spark:end', { bubbles: true, detail: { done, index: i } }));
      };
      const step = k => { if (k < 0) return; if (k >= steps.length) finish(true); else go(k); };
      const offD = [
        on(next, 'click', () => step(i + 1)),
        on(back, 'click', () => { step(i - 1); if (!i) next.focus(); }), // the Back button is gone on the first step
        on(skip, 'click', () => finish(false)),
        on(d, 'cancel', e => { e.preventDefault(); finish(false); }), // Esc
        on(d, 'close', () => finish(false)),
        on(d, 'keydown', e => {
          const rtl = getComputedStyle(d).direction === 'rtl', k = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
          if (!k || (k > 0 && i === steps.length - 1)) return; // the last step is ended on purpose, not by one arrow too many
          e.preventDefault(); step(i + k); if (!i) next.focus();
        }),
      ];
      const ro = new ResizeObserver(() => place()());
      const root = document.documentElement.style, kept = [root.overflow, root.scrollbarGutter];
      root.overflow = 'visible'; root.scrollbarGutter = 'auto'; // Shine locks the page behind a dialog, which would move the targets sideways
      running = end = finish;
      d.showModal();
      go(0, true);
      next.focus({ preventScroll: true });
      stop = onScroll(place);
      ro.observe(card); ro.observe(document.body);
    };

    if (o.start) offs.push(on(document, 'click', e => { let b = null; try { b = e.target.closest(o.start); } catch (err) { /* not a selector */ } if (b) { e.preventDefault(); start(); } }));
    offs.push(on(el, 'spark:start', start));
    if (o.auto && !(o.once && store.get(key))) timer = setTimeout(start, 400);

    return () => { clearTimeout(timer); if (end) end(false); offs.forEach(f => f()); el.hidden = was; };
  },
};
