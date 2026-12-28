/* ring: text set around a circle, turning slowly. What is inside the element sits in the middle.
   <div class="spark-ring" data-spark-text="Scroll to explore · ">↓</div> */
import { onLoop, motionOK } from '../core.js';

export default {
  name: 'ring',
  selector: '.spark-ring',
  defaults: { text: '', size: 160, speed: 24, reverse: false, pause: true },
  init(el, o) {
    if (!o.text.trim()) return;
    const sr = document.createElement('span'), ring = document.createElement('span');
    sr.className = 'spark-ring__sr'; sr.textContent = o.text.replace(/[\s·•*|–—-]+$/, '');
    ring.className = 'spark-ring__text'; ring.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--spark-ring', o.size + 'px');
    ring.style.animationDuration = Math.max(1, o.speed) + 's';
    if (o.reverse) ring.style.animationDirection = 'reverse';
    el.classList.add('spark-ring--on');
    el.classList.toggle('spark-ring--pause', o.pause);
    el.append(sr, ring);
    const build = () => {
      // measure every letter in the page's own font, then repeat and scale the text so it closes the circle
      const base = parseFloat(getComputedStyle(el).fontSize) || 16, probe = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(ring);
      probe.font = `${cs.fontWeight} ${base}px ${cs.fontFamily}`;
      const text = o.text.replace(/\s+/g, ' '), one = [...text], w = one.map(c => probe.measureText(c).width + base * .06), sum = w.reduce((a, b) => a + b, 0);
      let times = 1, round = 0;
      for (let i = 0; i < 3; i++) { // the letters stand inside the edge, so the circle they need depends on their size
        const size = round && times ? round : base;
        const c = Math.PI * (o.size - size * 1.5);
        times = Math.max(1, Math.round(c / sum));
        round = Math.min(o.size / 5, base * c / (sum * times));
      }
      ring.style.fontSize = round.toFixed(2) + 'px';
      ring.textContent = '';
      let a = 0;
      for (let t = 0; t < times; t++) one.forEach((c, i) => {
        const s = document.createElement('span'), d = w[i] / (sum * times) * 360;
        s.textContent = c; s.style.rotate = (a + d / 2).toFixed(2) + 'deg'; a += d;
        ring.append(s);
      });
    };
    build();
    let dead = false;
    if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(() => { if (!dead) build(); });
    const stop = motionOK() ? onLoop(el, v => el.classList.toggle('is-turning', v)) : () => {};
    return () => { dead = true; stop(); sr.remove(); ring.remove(); el.classList.remove('spark-ring--on', 'spark-ring--pause', 'is-turning'); el.style.removeProperty('--spark-ring'); };
  },
};
