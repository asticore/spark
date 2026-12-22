/* transition — page/link transitions. Put the class on <html> or <body>.
   <html class="spark-transition" data-spark-style="slide-up" data-spark-duration="400">
   Styles: fade · slide-up · curtain · zoom. Same-origin link clicks play an exit animation, then navigate; the next page
   plays the enter animation. Browsers with cross-document View Transitions use them natively (via an injected
   `@view-transition` rule), others get a JS curtain. Skipped: target=_blank, modifier keys, #hash-only, download,
   [data-spark-no-transition]. data-spark-prefetch (default on) adds <link rel=prefetch> when an internal link is hovered/focused. */
import { on, motionOK } from '../core.js';

const KEY = 'spark-tr';
const css = (s, d) => `@view-transition{navigation:auto}::view-transition-group(root){animation-duration:${d}ms}` + ({
  'slide-up': `::view-transition-new(root){animation:spark-tr-up ${d}ms cubic-bezier(.22,1,.36,1)}@keyframes spark-tr-up{from{transform:translateY(8%);opacity:0}}`,
  zoom: `::view-transition-new(root){animation:spark-tr-zoom ${d}ms cubic-bezier(.22,1,.36,1)}@keyframes spark-tr-zoom{from{transform:scale(.94);opacity:0}}`,
}[s] || '');

/* Native mode: the @view-transition rule must exist before the new page's first render to affect it, so inject it
   as early as possible: at module evaluation when the page root already carries .spark-transition, else on init. */
let early = null;
const inject = (s, d) => {
  if (early) return early;
  early = document.createElement('style');
  early.setAttribute('data-spark-transition', '');
  early.textContent = css(s, d);
  (document.head || document.documentElement).appendChild(early);
  return early;
};
const nativeOK = typeof CSSViewTransitionRule !== 'undefined';
if (typeof document !== 'undefined' && nativeOK) {
  const r = document.documentElement, rootEl = r.classList.contains('spark-transition') ? r : document.body && document.body.classList.contains('spark-transition') ? document.body : null;
  const num = parseFloat(rootEl && rootEl.getAttribute('data-spark-duration'));
  if (rootEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) inject(rootEl.getAttribute('data-spark-style') || 'fade', num > 0 ? num : 400);
}

export default {
  name: 'transition',
  selector: '.spark-transition',
  defaults: { style: 'fade', duration: 400, prefetch: true },
  init(el, o) {
    if (!motionOK()) return;
    const native = nativeOK;
    const offs = [];
    let curtain = null, style = null;
    const ss = { get: () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
                 set: v => { try { v ? sessionStorage.setItem(KEY, 1) : sessionStorage.removeItem(KEY); } catch (e) {} } };
    if (native) {
      style = inject(o.style, o.duration);
      if (style.textContent !== css(o.style, o.duration)) style.textContent = css(o.style, o.duration);
    } else {
      curtain = document.createElement('div');
      curtain.className = 'spark-transition__curtain';
      curtain.setAttribute('aria-hidden', 'true');
      curtain.setAttribute('data-spark-style', o.style);
      curtain.style.setProperty('--spark-tr-dur', o.duration + 'ms');
      document.body.appendChild(curtain);
      // enter: we arrived through one of our own exits, so start covered and reveal the page
      if (ss.get()) {
        ss.set(0);
        curtain.classList.add('is-cover', 'is-instant');
        curtain.offsetWidth; // flush so the removal below transitions
        curtain.classList.remove('is-cover', 'is-instant');
        curtain.classList.add('is-leave');
      }
      // back/forward cache restores the exited state: clear it
      offs.push(on(window, 'pageshow', e => { if (e.persisted) curtain.classList.remove('is-cover'); }));
    }
    const link = e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.closest('[data-spark-no-transition]') || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
      let u;
      try { u = new URL(a.href, location.href); } catch (err) { return null; }
      if (!/^https?:$/.test(u.protocol) || u.origin !== location.origin) return null;
      if (u.pathname === location.pathname && u.search === location.search) return null; // same page / #hash
      return u;
    };
    if (curtain) offs.push(on(document, 'click', e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const u = link(e);
      if (!u) return;
      e.preventDefault();
      ss.set(1);
      curtain.classList.remove('is-leave');
      curtain.classList.add('is-cover');
      setTimeout(() => { location.href = u.href; }, o.duration);
      setTimeout(() => curtain.classList.remove('is-cover'), o.duration + 4000); // navigation cancelled (beforeunload prompt): don't leave the page covered
    }));
    if (o.prefetch) {
      const done = new Set(), links = [];
      const pre = e => {
        const u = link(e);
        if (!u || done.has(u.href)) return;
        done.add(u.href);
        const l = document.createElement('link');
        l.rel = 'prefetch'; l.href = u.href; l.setAttribute('data-spark-prefetch-link', '');
        document.head.appendChild(l); links.push(l);
      };
      offs.push(on(document, 'pointerover', pre, { passive: true }), on(document, 'focusin', pre), () => links.forEach(l => l.remove()));
    }
    return () => { offs.forEach(f => f()); curtain && curtain.remove(); style && style.remove(); early = null; };
  },
};
