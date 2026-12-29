/* menu: a full-screen menu that opens out from its button.
   <button class="btn" data-spark-open="nav">Menu</button>
   <dialog class="spark-menu" id="nav"><a href="/">Home</a><a href="#pricing">Pricing</a><button data-spark-close>Close</button></dialog>
   It is a native modal dialog, so focus stays inside and Escape closes it. Following a link closes it too. */
import { on, motionOK, phrase } from '../core.js';

export default {
  name: 'menu',
  selector: 'dialog.spark-menu',
  defaults: { type: 'circle', duration: 500 },
  init(el, o) {
    if (!el.showModal) return;
    const own = el.querySelector('[data-spark-close]') ? null : document.createElement('button');
    if (own) { own.type = 'button'; own.className = 'spark-menu__close'; own.setAttribute('data-spark-close', ''); own.setAttribute('aria-label', phrase('Close')); own.textContent = '×'; el.append(own); }
    const kind = o.type === 'slide' ? 'slide' : 'circle', kids = [...el.children];
    el.classList.add('spark-menu--on', 'spark-menu--' + kind);
    el.style.setProperty('--spark-menu-duration', o.duration + 'ms');
    kids.forEach((k, i) => k.style.setProperty('--spark-i', i));
    let opener = null, timer = 0;
    const open = by => {
      if (el.open) return;
      opener = by;
      const r = by.getBoundingClientRect();
      el.style.setProperty('--spark-x', r.left + r.width / 2 + 'px');
      el.style.setProperty('--spark-y', r.top + r.height / 2 + 'px');
      el.showModal();
      void el.offsetWidth;
      el.classList.add('is-open');
    };
    const close = () => {
      if (!el.open) return;
      el.classList.remove('is-open');
      clearTimeout(timer);
      if (motionOK()) timer = setTimeout(() => el.close(), o.duration); else el.close();
    };
    const offs = [
      on(document, 'click', e => {
        const t = e.target.closest && e.target.closest('[data-spark-open]');
        if (t && el.id && t.getAttribute('data-spark-open') === el.id) { e.preventDefault(); open(t); }
      }),
      on(el, 'click', e => {
        if (e.target.closest('[data-spark-close]')) return close();
        // a link: close at once, so the page underneath can scroll to it
        if (e.target.closest('a[href]')) { clearTimeout(timer); el.classList.remove('is-open'); el.close(); }
      }),
      on(el, 'cancel', e => { e.preventDefault(); close(); }),
      on(el, 'close', () => { el.classList.remove('is-open'); if (opener && opener.focus) opener.focus(); opener = null; }),
    ];
    return () => {
      clearTimeout(timer); offs.forEach(f => f()); if (el.open) el.close();
      if (own) own.remove();
      el.classList.remove('spark-menu--on', 'spark-menu--' + kind, 'is-open');
      ['--spark-menu-duration', '--spark-x', '--spark-y'].forEach(p => el.style.removeProperty(p));
      kids.forEach(k => k.style.removeProperty('--spark-i'));
    };
  },
};
