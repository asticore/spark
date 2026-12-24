/* toast — notification toasts that nudge in. Uses Shine .toast + .btn-close, adds motion only.
   <div class="spark-toast" data-spark-show="3000" data-spark-position="bottom-right" data-spark-duration="5000" hidden>New message</div>
   Trigger:  <button data-spark-toast="#id">   Ad-hoc (works once the toast feature is loaded; with the auto-loader run Spark.load('toast') if the page has no template):
   document.dispatchEvent(new CustomEvent('spark:toast', { detail: { text, tone, duration, position } })) */
import { on, phrase } from '../core.js';

const POS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const stacks = new Map(); // position -> container
let users = 0;

const stackFor = pos => {
  pos = POS.includes(pos) ? pos : 'bottom-right';
  let s = stacks.get(pos);
  if (!s) {
    s = document.createElement('div');
    s.className = 'spark-toast__stack'; s.dataset.pos = pos; s.setAttribute('data-spark-skip', '');
    s.setAttribute('popover', 'manual');
    document.body.append(s);
    try { s.showPopover(); } catch (e) { s.removeAttribute('popover'); }
    stacks.set(pos, s);
  }
  return s;
};

function show(fill, o) {
  const stack = stackFor(o.position);
  const t = document.createElement('div');
  t.className = 'toast spark-toast__item' + (/^[\w-]+$/.test(o.tone || '') ? ' tone-' + o.tone : '');
  t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
  const body = document.createElement('div');
  body.className = 'spark-toast__body';
  fill(body);
  const x = document.createElement('button');
  x.type = 'button'; x.className = 'btn-close'; x.setAttribute('aria-label', phrase('Close'));
  t.append(body, x);
  stack.append(t);

  let left = o.duration, t0 = 0, timer = 0, paused = false, closed = false;
  const run = () => { if (o.duration > 0 && !paused && !closed) { t0 = Date.now(); timer = setTimeout(close, Math.max(left, 300)); } };
  const pause = () => { if (paused) return; paused = true; clearTimeout(timer); if (t0) left -= Date.now() - t0; };
  const resume = () => { if (!paused) return; paused = false; run(); };
  function close() {
    if (closed) return;
    closed = true; clearTimeout(timer);
    t.classList.add('is-out');
    const done = () => { t.remove(); if (!stack.children.length && stacks.get(o.position) === stack) { stack.remove(); stacks.delete(o.position); } };
    t.addEventListener('animationend', done, { once: true });
    setTimeout(done, 450);
  }
  x.addEventListener('click', close);
  t.addEventListener('pointerenter', pause); t.addEventListener('pointerleave', resume);
  t.addEventListener('focusin', pause);
  t.addEventListener('focusout', e => { if (!t.contains(e.relatedTarget)) resume(); });
  t.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  run();
  return close;
}

// Ad-hoc toasts: the listener lives as long as this module is loaded, so no .spark-toast template is needed
// (with the auto-loader, call Spark.load('toast') once if the page has no template).
if (typeof document !== 'undefined') {
  on(document, 'spark:toast', e => {
    const d = e.detail || {};
    const dur = d.duration == null ? NaN : +d.duration;
    show(b => { b.textContent = d.text == null ? '' : String(d.text); }, {
      position: d.position || 'bottom-right', tone: d.tone || '', duration: Number.isFinite(dur) ? dur : 5000,
    });
  });
}

export default {
  name: 'toast',
  selector: '.spark-toast',
  defaults: { show: -1, position: 'bottom-right', duration: 5000, tone: '' },
  init(el, o) {
    const closers = new Set(), timers = new Set();
    const id = el.id;
    const fire = () => {
      const c = show(b => { for (const n of el.childNodes) b.append(n.cloneNode(true)); }, o);
      closers.add(c);
    };
    if (el.hasAttribute('data-spark-show')) { const t = setTimeout(fire, Math.max(0, o.show)); timers.add(t); }
    users++;
    const offClick = id ? on(document, 'click', e => {
      const a = e.target.closest && e.target.closest('[data-spark-toast]');
      if (a && a.dataset.sparkToast === '#' + id) fire();
    }) : () => {};
    return () => {
      timers.forEach(clearTimeout); offClick();
      closers.forEach(c => c());
      if (!--users) { stacks.forEach(s => s.remove()); stacks.clear(); }
    };
  },
};
