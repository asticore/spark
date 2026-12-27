/* pause: a button that stops and restarts all repeating movement on the page (WCAG 2.2.2).
   <button class="btn spark-pause"></button>   an empty button gets an icon and a label
   The choice is kept while the browser tab is open. From JS: Spark.pause() and Spark.pause(false). */
import { on, pause, phrase, motionOK } from '../core.js';

const KEY = 'spark-paused';
const store = v => { try { if (v === undefined) return sessionStorage.getItem(KEY); v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch (e) { /* storage is blocked */ } };

export default {
  name: 'pause',
  selector: '.spark-pause',
  defaults: { remember: true },
  init(el, o) {
    if (!motionOK()) { const was = el.hidden; el.hidden = true; return () => { el.hidden = was; }; } // nothing moves
    const isPaused = () => document.documentElement.hasAttribute('data-spark-paused');
    const saved = el.innerHTML, own = !el.textContent.trim() && !el.firstElementChild, pressed = el.getAttribute('aria-pressed');
    const icon = document.createElement('span'), label = document.createElement('span');
    icon.className = 'spark-pause__icon'; icon.setAttribute('aria-hidden', 'true');
    if (own) { el.textContent = ''; el.append(icon, label); }
    const show = () => {
      const p = isPaused();
      el.classList.toggle('is-paused', p);
      if (own) label.textContent = p ? phrase('Play animations') : phrase('Pause animations');
      else el.setAttribute('aria-pressed', String(p));
    };
    const offs = [
      on(document, 'spark:pause', show),
      on(el, 'click', () => { const p = !isPaused(); pause(p); if (o.remember) store(p); }),
    ];
    if (o.remember && store()) pause(true);
    show();
    return () => {
      offs.forEach(f => f());
      el.classList.remove('is-paused');
      if (own) el.innerHTML = saved;
      else if (pressed === null) el.removeAttribute('aria-pressed'); else el.setAttribute('aria-pressed', pressed);
    };
  },
};
