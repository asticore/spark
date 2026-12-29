/* fireworks: rockets that burst into sparks, on click, when seen, or after `spark:done`.
   <button class="btn spark-fireworks">Celebrate</button>
   data-spark-trigger="click | view | done". With reduced motion there is no display. */
import { on, onVisible, motionOK, themeColor } from '../core.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const show = (colors, shots) => {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  if (!g) return () => {};
  cv.className = 'spark-fireworks__canvas'; cv.setAttribute('aria-hidden', 'true');
  const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  g.setTransform(d, 0, 0, d, 0, 0);
  document.body.append(cv);
  const rockets = Array.from({ length: shots }, (_, i) => ({ x: rnd(.15, .85) * W, top: rnd(.15, .45) * H, t: -i * 18, c: colors[i % colors.length] }));
  let sparks = [], raf = 0;
  const stop = () => { cancelAnimationFrame(raf); cv.remove(); };
  const frame = () => {
    g.clearRect(0, 0, W, H);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      if (++r.t < 0) continue;
      const k = Math.min(1, r.t / 40), y = H - (H - r.top) * (1 - (1 - k) * (1 - k));
      g.globalAlpha = 1; g.fillStyle = r.c; g.fillRect(r.x - 1.5, y, 3, 10);
      if (k === 1) {
        for (let n = 0; n < 60; n++) { const a = rnd(0, 6.283), v = rnd(1, 5.5); sparks.push({ x: r.x, y: r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: r.c }); }
        rockets.splice(i, 1);
      }
    }
    sparks = sparks.filter(p => {
      p.vx *= .96; p.vy = p.vy * .96 + .06; p.x += p.vx; p.y += p.vy; p.life -= .016;
      if (p.life <= 0) return false;
      g.globalAlpha = p.life; g.strokeStyle = p.c; g.lineWidth = 2.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); g.stroke();
      return true;
    });
    if (rockets.length || sparks.length) raf = requestAnimationFrame(frame); else cv.remove();
  };
  raf = requestAnimationFrame(frame);
  return stop;
};

export default {
  name: 'fireworks',
  selector: '.spark-fireworks',
  defaults: { trigger: 'click', shots: 5, colors: [] },
  init(el, o) {
    let stop = null;
    const fire = () => {
      if (!motionOK()) return;
      if (stop) stop();
      stop = show(o.colors.length ? o.colors : [themeColor(el), '#db2777', '#f59e0b', '#10b981'], Math.min(20, Math.max(1, o.shots | 0)));
    };
    let off;
    if (o.trigger === 'view') { const seen = onVisible(el, v => { if (v) { fire(); off && off(); } }, '0px', .5); off = seen; }
    else off = on(el, o.trigger === 'done' ? 'spark:done' : 'click', fire);
    return () => { off(); if (stop) stop(); };
  },
};
