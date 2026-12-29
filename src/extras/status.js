/* status: a button that shows loading, then a tick or a cross.
   <button class="btn tone-primary spark-status">Save</button>
   A click starts loading. Say how it went with
   el.dispatchEvent(new CustomEvent('spark:status', { detail: 'success' })) // or 'error', 'idle', 'loading'
   or set data-spark-duration to finish by itself (for demos). */
import { on, phrase } from '../core.js';
import { relative } from '../features/_dom.js';

const NS = 'http://www.w3.org/2000/svg';

export default {
  name: 'status',
  selector: '.spark-status',
  defaults: { duration: 0, reset: 2000 },
  init(el, o) {
    const unpin = relative(el), icon = document.createElementNS(NS, 'svg'), live = document.createElement('span');
    icon.setAttribute('class', 'spark-status__icon'); icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<circle class="spark-status__spin" cx="12" cy="12" r="9"/><path class="spark-status__ok" pathLength="1" d="M5 13l4 4L19 7"/><path class="spark-status__no" pathLength="1" d="M7 7l10 10M17 7L7 17"/>';
    live.className = 'spark-status__live'; live.setAttribute('aria-live', 'polite');
    el.classList.add('spark-status--on');
    el.append(icon); el.after(live);
    let state = 'idle', timer = 0;
    const set = s => {
      if (!['idle', 'loading', 'success', 'error'].includes(s)) return;
      clearTimeout(timer);
      state = s;
      ['loading', 'success', 'error'].forEach(n => el.classList.toggle('is-' + n, n === s));
      if (s === 'loading') el.setAttribute('aria-busy', 'true'); else el.removeAttribute('aria-busy');
      live.textContent = s === 'loading' ? phrase('Loading') : s === 'success' ? phrase('Done') : s === 'error' ? phrase('Failed') : '';
      if (s === 'loading' && o.duration > 0) timer = setTimeout(() => set('success'), o.duration);
      else if ((s === 'success' || s === 'error') && o.reset > 0) timer = setTimeout(() => set('idle'), o.reset);
    };
    const offs = [
      on(el, 'spark:status', e => set(e.detail)),
      on(el, 'click', e => {
        if (state === 'loading') { e.preventDefault(); e.stopImmediatePropagation(); return; }
        // wait a moment, so a form that fails its own checks does not start spinning
        if (el.form && el.type === 'submit' && !el.form.noValidate && !el.form.checkValidity()) return;
        set('loading');
      }),
    ];
    return () => { set('idle'); offs.forEach(f => f()); icon.remove(); live.remove(); el.classList.remove('spark-status--on'); unpin(); };
  },
};
