/* glide: one highlight that slides between the items of a menu, tab bar or list.
   <nav class="tabs tabs-pills spark-glide"><a href="#" aria-current="page">Home</a><a href="#">Pricing</a></nav>
   It follows the pointer and keyboard focus, and rests on the current item (aria-current, aria-selected, aria-pressed, .active). */
import { on } from '../core.js';
import { onResize, relative } from './_dom.js';

const NOW = '[aria-current]:not([aria-current="false"]),[aria-selected="true"],[aria-pressed="true"],.active,.is-active';

export default {
  name: 'glide',
  selector: '.spark-glide',
  defaults: { items: 'a,button,[role="tab"]', type: 'pill', hover: true },
  init(el, o) {
    const unpin = relative(el);
    const pill = document.createElement(el.matches('ul,ol') ? 'li' : 'span');
    pill.className = 'spark-glide__pill' + (o.type === 'line' ? ' spark-glide__pill--line' : '');
    pill.setAttribute('aria-hidden', 'true');
    el.classList.add('spark-glide--on');
    el.prepend(pill);
    const items = () => [...el.querySelectorAll(o.items)];
    const find = n => { const t = n && n.closest && n.closest(o.items); return t && el.contains(t) ? t : null; };
    let at = null, first = true;
    const go = t => {
      at = t;
      pill.classList.toggle('is-shown', !!t);
      if (!t) { first = true; return; }
      const r = t.getBoundingClientRect(), b = el.getBoundingClientRect();
      if (!r.width) return; // hidden for now: placed when its size changes
      if (first) pill.style.transition = 'none'; // appear in place, slide from then on
      pill.style.width = r.width + 'px'; pill.style.height = r.height + 'px';
      pill.style.translate = `${r.left - b.left - el.clientLeft + el.scrollLeft}px ${r.top - b.top - el.clientTop + el.scrollTop}px`;
      if (first) { void pill.offsetWidth; pill.style.transition = ''; first = false; }
    };
    const home = () => go(items().find(x => x.matches(NOW)) || null);
    const place = () => (at && at.isConnected && !first ? go(at) : home());
    const offs = [onResize(place, el, ...items()), unpin];
    if (o.hover) offs.push(
      on(el, 'pointerover', e => { const t = e.pointerType !== 'touch' && find(e.target); if (t) go(t); }),
      on(el, 'pointerleave', home),
      on(el, 'focusin', e => { const t = find(e.target); if (t && t.matches(':focus-visible')) go(t); }),
      on(el, 'focusout', e => { if (!el.contains(e.relatedTarget)) home(); }),
    );
    const mo = new MutationObserver(home); // another item became current
    mo.observe(el, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'aria-pressed', 'class'] });
    home();
    return () => { mo.disconnect(); offs.forEach(f => f()); pill.remove(); el.classList.remove('spark-glide--on'); };
  },
};
