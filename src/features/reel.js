/* reel — HTML scene sequencer (showreel / product-launch film).
   <div class="spark-reel" data-spark-loop>
     <section class="spark-reel__scene" data-spark-duration="3000" data-spark-transition="slide">…</section> …
   Plays scenes in order, one visible at a time; entering a scene re-runs Spark features inside it.
   Controls, clickable progress segments, ←/→/Space, pauses offscreen. Emits spark:scene {index}. */
import Spark, { onVisible, motionOK, on, cssVar, phrase } from '../core.js';

const snap = (n, attrs) => { const o = attrs.map(a => [a, n.getAttribute(a)]); return () => o.forEach(([a, v]) => v == null ? n.removeAttribute(a) : n.setAttribute(a, v)); };
const TYPES = ['fade', 'slide', 'wipe', 'zoom', 'cut'], TCLS = ['is-enter', 'is-leave', ...TYPES.map(t => 't-' + t)];
const ms = v => { const n = parseFloat(v); return /ms\s*$/.test(v) || !/s\s*$/.test(v) ? n || 600 : n * 1000; };

export default {
  name: 'reel',
  selector: '.spark-reel',
  defaults: { autoplay: true, loop: false, controls: true, duration: 3000, transition: 'fade' },
  init(el, o) {
    const scenes = [...el.children].filter(c => c.matches('.spark-reel__scene,[data-spark-scene]'));
    const n = scenes.length;
    if (!n) return;
    const calm = !motionOK();
    const undo = [snap(el, ['role', 'aria-roledescription', 'aria-label', 'tabindex'])];
    let restorePos = false;
    if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; restorePos = true; }
    el.classList.add('is-reel');
    if (calm) el.classList.add('is-manual');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-roledescription', phrase('scene sequence'));
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', phrase('Scenes'));
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    const dur = s => Math.max(200, parseFloat(s.dataset.sparkDuration) || o.duration);
    scenes.forEach((s, i) => {
      undo.push(snap(s, ['role', 'aria-roledescription', 'aria-label', 'aria-hidden', 'inert']));
      s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', phrase('scene'));
      s.setAttribute('aria-label', phrase('{0} of {1}', i + 1, n));
      s.setAttribute('aria-hidden', 'true'); s.inert = true;
    });
    const live = document.createElement('span');
    live.className = 'spark-reel__live'; live.setAttribute('aria-live', 'polite');
    el.appendChild(live);
    let bar, btn; const segs = [];
    if (o.controls) {
      bar = document.createElement('div'); bar.className = 'spark-reel__controls';
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'spark-reel__play';
      bar.appendChild(btn);
      scenes.forEach((s, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'spark-reel__seg';
        b.setAttribute('aria-label', phrase('Go to scene {0} of {1}', i + 1, n));
        b.style.setProperty('--spark-d', dur(s) + 'ms');
        b.innerHTML = '<span class="spark-reel__fill"></span>';
        b.onclick = () => go(i, true);
        segs.push(b); bar.appendChild(b);
      });
      el.appendChild(bar);
    }
    let idx = -1, want = o.autoplay && !calm, vis = false, tab = !document.hidden, timer = 0, t0 = 0, left = 0, leaving = null, leaveT = 0;
    const running = () => want && vis && tab;
    const halt = () => { if (timer) { clearTimeout(timer); timer = 0; left -= performance.now() - t0; } };
    const sync = () => {
      halt();
      const r = running();
      el.classList.toggle('is-paused', !r);
      if (btn) {
        btn.setAttribute('aria-label', phrase(want ? 'Pause' : 'Play'));
        btn.classList.toggle('is-on', want);
      }
      if (r) { t0 = performance.now(); timer = setTimeout(() => { timer = 0; step(); }, Math.max(0, left)); }
    };
    const step = () => {
      if (idx + 1 < n || o.loop) go((idx + 1) % n);
      else { want = false; left = 0; sync(); }
    };
    function go(i, manual) {
      i = ((i % n) + n) % n;
      if (i === idx) return;
      const dir = i > idx ? 1 : -1, s = scenes[i], prev = scenes[idx];
      const want_ = s.dataset.sparkTransition || o.transition;
      const type = calm ? 'cut' : TYPES.includes(want_) ? want_ : 'fade';
      el.style.setProperty('--spark-dir', dir);
      clearTimeout(leaveT);
      scenes.forEach(x => { if (x !== scenes[idx]) x.classList.remove(...TCLS); }); // no stale t-* / is-leave classes on any scene
      if (leaving) leaving = null;
      if (prev) {
        prev.classList.remove('is-active', ...TCLS); prev.inert = true; prev.setAttribute('aria-hidden', 'true');
        if (type !== 'cut') {
          prev.classList.add('is-leave', 't-' + type); leaving = prev;
          leaveT = setTimeout(() => { prev.classList.remove('is-leave', 't-' + type); leaving = null; }, ms(cssVar(el, '--spark-reel-t', '600ms')) + 50);
        }
      }
      idx = i;
      s.classList.remove(...TCLS); s.classList.add('is-active', 't-' + type);
      if (prev && type !== 'cut') s.classList.add('is-enter');
      s.inert = false; s.removeAttribute('aria-hidden');
      el.classList.remove('is-first'); if (i === 0) el.classList.add('is-first');
      segs.forEach((b, k) => {
        b.classList.toggle('is-current', k === i); b.classList.toggle('is-done', k < i);
        if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        if (k === i) { const f = b.firstChild; f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; }
      });
      halt(); left = dur(s);
      Spark.refresh(s);
      if (manual || !running()) live.textContent = phrase('Scene {0} of {1}', i + 1, n);
      el.dispatchEvent(new CustomEvent('spark:scene', { detail: { index: i }, bubbles: true }));
      sync();
    }
    const toggle = () => { if (!want && idx === n - 1 && !o.loop) { want = true; idx = -1; go(0); return; } want = !want; sync(); };
    const offs = [
      on(el, 'keydown', e => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const k = e.key;
        if (k === 'ArrowRight') go(idx + 1, true);
        else if (k === 'ArrowLeft') go(idx - 1, true);
        else if (k === ' ' && !e.target.closest('button')) toggle();
        else return;
        e.preventDefault();
      }),
      on(document, 'visibilitychange', () => { tab = !document.hidden; sync(); }),
    ];
    btn && (btn.onclick = toggle);
    const stop = onVisible(el, v => { vis = v; sync(); });
    go(0);
    return () => {
      stop(); offs.forEach(f => f()); halt(); clearTimeout(leaveT);
      bar && bar.remove(); live.remove();
      scenes.forEach(s => s.classList.remove('is-active', ...TCLS));
      undo.reverse().forEach(f => f());
      el.classList.remove('is-reel', 'is-manual', 'is-paused', 'is-first');
      el.style.removeProperty('--spark-dir');
      if (restorePos) el.style.position = '';
    };
  },
};
