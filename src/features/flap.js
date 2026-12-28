/* flap: departure-board letters that flip through to each phrase.
   <h2 class="spark-flap" data-spark-words="Now open|Book today">Now open</h2>
   Screen readers get plain text; reduced motion shows the first phrase without flipping. */
import { onLoop, onVisible, motionOK } from '../core.js';

const ABC = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export default {
  name: 'flap',
  selector: '.spark-flap',
  defaults: { words: [], pause: 3500, speed: 90, flips: 12, loop: true, upper: true },
  init(el, o) {
    const saved = el.innerHTML, W = o.words.length ? o.words : [el.textContent.trim().replace(/\s+/g, ' ')];
    if (!W[0]) return;
    const show = W.map(w => [...(o.upper ? w.toUpperCase() : w)]), n = Math.max(...show.map(w => w.length));
    const sr = document.createElement('span'), board = document.createElement('span');
    sr.className = 'spark-flap__sr'; sr.textContent = W[0];
    board.className = 'spark-flap__board'; board.setAttribute('aria-hidden', 'true');
    // four halves per letter: next top, old bottom, and the two sides of the falling flap
    const cells = Array.from({ length: n }, () => {
      const c = document.createElement('span');
      c.className = 'spark-flap__c';
      c.innerHTML = '<i></i><i></i><i></i><i></i>';
      board.append(c);
      return { k: [...c.children], ch: ' ' };
    });
    el.textContent = '';
    el.append(sr, board);
    const put = (h, ch) => { h.dataset.c = ch; };
    const still = (c, ch) => { c.ch = ch; c.k.forEach(h => put(h, ch)); };
    const half = o.speed / 2, timers = new Set(), anims = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const play = (h, frames, delay) => { const a = h.animate(frames, { duration: half, delay, fill: 'both' }); anims.add(a); return a; };
    const flip = (c, ch) => {
      const [top, low, a, b] = c.k, old = c.ch;
      c.ch = ch;
      put(top, ch); put(low, old); put(a, old); put(b, ch);
      const fall = play(a, { transform: ['rotateX(0deg)', 'rotateX(-90deg)'] }, 0), land = play(b, { transform: ['rotateX(90deg)', 'rotateX(0deg)'] }, half);
      // drop finished animations, so letters at rest sit on whole pixels instead of on layers of their own
      land.onfinish = () => { put(low, ch); put(a, ch); [fall, land].forEach(x => { x.cancel(); anims.delete(x); }); };
    };
    const run = i => {
      sr.textContent = W[i];
      cells.forEach((c, x) => {
        const goal = show[i][x] || ' ';
        if (c.ch === goal) return;
        // walk through the alphabet, but at most `flips` letters, and to signs that are not in it in one go
        const g = ABC.indexOf(goal.toUpperCase()), from = ABC.indexOf(c.ch.toUpperCase());
        const steps = g < 0 ? 1 : Math.max(1, Math.min(o.flips, (g - from + ABC.length) % ABC.length));
        for (let s = 1; s <= steps; s++) later(() => flip(c, s === steps ? goal : ABC[(g - steps + s + ABC.length) % ABC.length]), x * 35 + (s - 1) * o.speed);
      });
    };
    const clear = () => { timers.forEach(clearTimeout); timers.clear(); anims.forEach(a => a.cancel()); anims.clear(); };
    let i = 0, stop = () => {}, wait = 0;
    if (!motionOK()) cells.forEach((c, x) => still(c, show[0][x] || ' '));
    else {
      cells.forEach(c => still(c, ' '));
      let seen = false;
      const first = () => { if (!seen) { seen = true; run(0); } };
      const next = () => {
        wait = 0;
        if (!o.loop && i === W.length - 1) return;
        i = (i + 1) % W.length;
        anims.clear();
        run(i); queue();
      };
      const queue = () => { clearTimeout(wait); wait = setTimeout(next, o.pause + o.flips * o.speed + n * 35); };
      // the first phrase flips in even while the page is paused; only the changes after it are repeating movement
      const s1 = onVisible(el, v => { if (v) first(); }), s2 = W.length > 1 ? onLoop(el, v => { clearTimeout(wait); wait = 0; if (v) queue(); }) : () => {};
      const print = () => { first(); clear(); cells.forEach((c, x) => still(c, show[i][x] || ' ')); };
      document.addEventListener('spark:print', print);
      stop = () => { s1(); s2(); document.removeEventListener('spark:print', print); };
    }
    return () => { stop(); clearTimeout(wait); clear(); el.innerHTML = saved; };
  },
};
