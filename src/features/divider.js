/* divider — animated SVG shape dividers between sections.
   <section style="position:relative"><div class="spark-divider" data-spark-shape="waves" data-spark-position="bottom"
     data-spark-animate="morph" data-spark-color="#fff"></div></section>
   Animations (all in place, like shapedividers.com / Premium Addons): morph (default when animated; SMIL path morph),
   layers (3 depth copies), mirror (back-and-forth), water (rock+pulse), breathe, float, scroll (grows in on scroll),
   hover (morphs while the section is hovered), drift (legacy one-way slide).
   Shapes: wave waves tilt curve triangle arrow zigzag clouds mountains drips steps spikes sawtooth chevron swoosh leaves hills
   book split pyramids curve-asym wave-brush round blob fan tilt-opacity curve-opacity.
   One-off shape without JS: data-spark-path="M0,60 C300,0 700,120 1200,40 L1200,120 L0,120 Z" (1200x120 viewBox, filled as given). */
import { onVisible, onScroll, motionOK, finePointer, on, add, get } from '../core.js';

/* parent -> { count, prev }: several dividers may share one parent; the first forces position:relative,
   the last to leave restores the original inline value. */
const parents = new WeakMap();
const claimParent = p => {
  let rec = parents.get(p);
  if (!rec) { rec = { count: 0, prev: p.style.position }; parents.set(p, rec); p.style.position = 'relative'; }
  rec.count++;
};
const releaseParent = p => {
  const rec = parents.get(p);
  if (!rec) return;
  if (--rec.count <= 0) { p.style.position = rec.prev; parents.delete(p); }
};

const f = n => +n.toFixed(1);
// wave layer: sampled sine, integer cycles per 1200 so tiles join seamlessly
const wave = (amp, cyc, ph, base) => [base + amp * Math.sin(ph), 'b', ox => {
  let d = '';
  for (let x = 10; x <= 1200; x += 10) d += `L${ox + x},${f(base + amp * Math.sin(6.2832 * cyc * x / 1200 + ph))}`;
  return d;
}];
const rep = (n, fn) => ox => { let d = '', w = 1200 / n; for (let i = 0; i < n; i++) d += fn(ox + i * w, w, i); return d; };
const poly = pts => ox => pts.map(p => `L${ox + p[0]},${p[1]}`).join('');
// built-ins as [periodic, layers[[y0, fillSide, tile(ox)]], opacities]; registered below as { periodic, layers, ops }
const h3 = [50, 85, 40];
const SHAPES = {
  wave: [1, [wave(28, 2, 0, 70)]],
  waves: [1, [wave(18, 2, 1, 50), wave(22, 3, 3, 70), wave(26, 2, 0, 85)], [.25, .5, 1]],
  tilt: [0, [[110, 'b', poly([[1200, 10]])]]],
  curve: [0, [[120, 'b', ox => `Q${ox + 600},-60 ${ox + 1200},120`]]],
  triangle: [0, [[120, 'b', poly([[600, 10], [1200, 120]])]]],
  arrow: [0, [[120, 'b', poly([[0, 60], [540, 60], [600, 15], [660, 60], [1200, 60], [1200, 120]])]]],
  zigzag: [1, [[90, 'b', rep(12, (x, w) => `L${x + w / 2},30L${x + w},90`)]]],
  clouds: [1, [[100, 'b', rep(6, (x, w) => `C${x},20 ${x + w},20 ${x + w},100`)]]],
  mountains: [1, [[110, 'b', poly([[100, 50], [180, 85], [300, 20], [420, 80], [520, 45], [640, 95], [760, 35], [880, 85], [1000, 30], [1100, 70], [1200, 110]])]]],
  drips: [1, [[25, 't', rep(6, (x, w, i) => `L${x + 60},25L${x + 60},${h3[i % 3]}C${x + 60},${h3[i % 3] + 13} ${x + 80},${h3[i % 3] + 13} ${x + 80},${h3[i % 3]}L${x + 80},25L${x + w},25`)]]],
  steps: [0, [[120, 'b', poly([[0, 100], [150, 100], [150, 85], [300, 85], [300, 65], [450, 65], [450, 50], [600, 50], [600, 35], [750, 35], [750, 20], [1200, 20], [1200, 120]])]]],
  sawtooth: [1, [[100, 'b', rep(12, (x, w) => `L${x + w},35L${x + w},100`)]]],
  chevron: [1, [[30, 'b', rep(4, (x, w) => `L${x + w / 2},95L${x + w},30`)], [60, 'b', rep(4, (x, w) => `L${x + w / 2},112L${x + w},60`)]], [.4, 1]],
  swoosh: [0, [[85, 'b', ox => `C${ox + 300},-10 ${ox + 700},150 ${ox + 1200},25`], [100, 'b', ox => `C${ox + 400},20 ${ox + 800},140 ${ox + 1200},60`]], [.35, 1]],
  leaves: [1, [[100, 'b', rep(6, (x, w) => `Q${x + w * .1},0 ${x + w / 2},50Q${x + w * .9},0 ${x + w},100`)]]],
  hills: [1, [[100, 'b', rep(4, (x, w) => `Q${x + w / 2},50 ${x + w},100`)], [100, 'b', rep(3, (x, w) => `Q${x + w / 2},10 ${x + w},100`)]], [.4, 1]],
  book: [1, [[60, 'b', ox => `C${ox + 200},0 ${ox + 520},20 ${ox + 600},100C${ox + 680},20 ${ox + 1000},0 ${ox + 1200},60`]]],
  split: [0, [[110, 'b', poly([[590, 30], [600, 110], [610, 30], [1200, 110]])]]],
  pyramids: [1, [[110, 'b', rep(4, (x, w) => `L${x + w * .15},110L${x + w * .5},25L${x + w * .85},110L${x + w},110`)]]],
  'curve-asym': [0, [[110, 'b', ox => `C${ox + 200},125 ${ox + 700},-30 ${ox + 1200},30`]]],
  'wave-brush': [1, [wave(10, 6, 0, 60), wave(16, 3, 2, 75)], [.5, 1]],
  round: [1, [[100, 'b', rep(3, (x, w) => `C${x + w * .05},0 ${x + w * .95},0 ${x + w},100`)]]],
  blob: [0, [[70, 'b', ox => `C${ox + 300},10 ${ox + 500},110 ${ox + 800},45C${ox + 1000},10 ${ox + 1100},30 ${ox + 1200},70`]]],
  fan: [1, [[100, 'b', rep(5, (x, w) => `L${x + w * .5},20Q${x + w * .85},30 ${x + w},100`)]]],
  'tilt-opacity': [0, [[90, 'b', poly([[1200, 30]])], [100, 'b', poly([[1200, 50]])], [110, 'b', poly([[1200, 10]])]], [.25, .5, 1]],
  'curve-opacity': [0, [[100, 'b', ox => `Q${ox + 600},-40 ${ox + 1200},100`], [110, 'b', ox => `Q${ox + 600},-20 ${ox + 1200},110`], [120, 'b', ox => `Q${ox + 600},0 ${ox + 1200},120`]], [.25, .5, 1]],
  spikes: [1, [[100, 'b', rep(24, (x, w) => `L${x + w / 2},20L${x + w},100`)]]],
};

/* morph: shift every y of a Q/C/L/M/S/T path by A*sin(2*pi*c*x/1200+ph), faded to 0 at the 0/120 edges so seams
   and the section edge stay fixed. Same command structure for every variant, so SMIL can interpolate d.
   Paths using A/H/V/relative commands are returned unchanged (nothing to morph). */
const NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const pert = (d, A, c, ph) => {
  if (/[AaHhVvlmcqstz]/.test(d.replace(/Z$/, ''))) return d;
  return d.replace(/([MLCQST])([^MLCQSTZ]*)/g, (_, cmd, args) => {
    const n = args.match(NUM) || [];
    for (let i = 0; i + 1 < n.length; i += 2) {
      const x = +n[i], y = +n[i + 1];
      n[i + 1] = f(y + A * Math.min(1, Math.max(0, Math.min(y, 120 - y)) / 30) * Math.sin(6.2832 * c * x / 1200 + ph));
    }
    return cmd + n.join(',');
  });
};
const SPLINE = Array(3).fill('.45 0 .55 1').join(';');
const PRESET = { light: [.6, .022, .5, 11], natural: [1, .045, 1, 8], strong: [1.5, .075, 1.6, 5.5] };
const MODES = 'morph layers drift mirror water breathe float scroll hover';
let uid = 0;
const SAFE = /[^#\w(),.%|\s-]/g;

add('divider-shape', Object.fromEntries(Object.entries(SHAPES).map(([k, [periodic, layers, ops]]) => [k, { periodic, layers, ops }])));


export default {
  name: 'divider',
  selector: '.spark-divider',
  defaults: { shape: 'wave', color: '', height: 80, flip: false, invert: false, animate: 'none', speed: 12, position: '', path: '',
    width: 100, front: false, opacity: 1, depth: 0, motion: 'natural' },
  init(el, o) {
    // custom path: sanitised to path-data characters only, so it can never inject markup
    const custom = o.path.replace(/[^\d\sMmLlHhVvCcSsQqTtAaZz.,eE+-]/g, '').trim();
    const { periodic: per, layers, ops = [] } = custom ? { periodic: 0, layers: [[0, 'b']] } : get('divider-shape', o.shape) || get('divider-shape', 'wave');
    const st = el.style, parent = el.parentElement;
    const a = String(o.animate).toLowerCase();
    let mode = /^(none|false|off|0)$/.test(a) ? 'none' : MODES.includes(a) && a ? a : 'morph';
    const ok = motionOK();
    const move = ok && mode !== 'none';
    // legacy drift and mirror need a periodic tile (mirror falls back to a short sweep); drift on a one-off shape bobs
    if (mode === 'drift' && !per) mode = 'float';
    const depth = mode === 'layers' ? (o.depth || 3) : o.depth || 1;
    const nd = Math.max(1, Math.min(3, Math.round(depth) || 1));
    const morph = /^(morph|layers|hover)$/.test(mode) || (mode !== 'none' && nd > 1 && !/^(drift|mirror)$/.test(mode));
    const wide = mode === 'drift' || (mode === 'mirror' && per);
    const W = wide ? 2400 : 1200;
    const side = layers[0][1];
    const saved = st.cssText;
    const wPct = Math.max(50, Math.min(400, o.width || 100));
    const preset = PRESET[o.motion] || PRESET.natural;
    let claimed = false;
    const color = o.color.replace(SAFE, '');
    const cols = color.split('|').filter(Boolean);
    if (color && cols.length < 2) st.setProperty('--spark-divider-color', color);
    st.height = o.height + 'px';
    if (o.flip || o.invert) st.transform = `scale(${o.flip ? -1 : 1},${o.invert ? -1 : 1})`;
    if (o.opacity < 1 && o.opacity >= 0) st.opacity = o.opacity;
    if (o.position) {
      st.position = 'absolute'; st.left = st.right = '0'; st.zIndex = o.front ? '10' : '1';
      st[o.position === 'top' ? 'top' : 'bottom'] = '0';
      if (parent && (parents.has(parent) || getComputedStyle(parent).position === 'static')) { claimParent(parent); claimed = true; }
    } else if (o.front) { st.position = 'relative'; st.zIndex = '10'; }
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-spark-mode', move ? mode : 'none');
    st.setProperty('--spark-dv-dir', side === 't' ? 1 : -1);
    st.setProperty('--spark-dv-o', side === 't' ? '50% 0' : '50% 100%');
    st.setProperty('--spark-dv-amp', preset[1]); st.setProperty('--spark-dv-lean', preset[2] + 'deg'); st.setProperty('--spark-dv-per', preset[3] + 's');
    st.setProperty('--spark-dv-x', wide ? '-50%' : '-20%');
    const dur = o.speed > 0 ? o.speed : 12;
    const MULT = [1.9, 1.4, 1], PH = [0, .27, .53], OP = [.25, .5, 1];
    const copies = nd > 1 ? Array.from({ length: nd }, (_, i) => 3 - nd + i) : [2];
    const mk = (k, ci) => {
      const gid = 'spark-dg' + (++uid);
      const sp = morph ? dur * .7 * (nd > 1 ? MULT[k] : 1) : dur;
      let body = '';
      layers.forEach(([y0, s, tile], li) => {
        let d;
        if (custom) d = custom;
        else {
          d = `M0,${y0}`;
          for (let ox = 0; ox < W; ox += 1200) d += tile(ox);
          d += s === 't' ? `L${W},0L0,0Z` : `L${W},120L0,120Z`;
        }
        const opa = ops[li] ? ` opacity="${ops[li]}"` : '';
        if (morph && move) {
          const ph = ci * 1.9 + li * 1.3, A = preset[0] * (per ? 14 : 7);
          const v = [pert(d, ci ? A : 0, 2, ph), pert(d, A, 2, ph + 2.1), pert(d, A, 3, ph + 4.2)];
          body += `<path d="${v[0]}"${opa}><animate attributeName="d" values="${v[0]};${v[1]};${v[2]};${v[0]}" dur="${sp.toFixed(1)}s" ` +
            `begin="-${(sp * (nd > 1 ? PH[k] : 0) + li * sp * .17).toFixed(2)}s" repeatCount="indefinite" calcMode="spline" keySplines="${SPLINE}"/></path>`;
        } else body += `<path d="${d}"${opa}/>`;
      });
      const grad = cols.length > 1
        ? `<defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="0">${cols.map((c, i) => `<stop offset="${(i / (cols.length - 1) * 100).toFixed(0)}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>` : '';
      const wp = wPct * (wide ? 2 : mode === 'mirror' ? 1.25 : mode === 'water' ? 1.08 : 1);
      const left = wide || mode === 'mirror' ? 0 : (100 - wp) / 2;
      const anim = move ? ` --spark-dv-t:${sp.toFixed(1)}s;` + (nd > 1 && !morph ? `animation-duration:${(dur * MULT[k]).toFixed(1)}s;animation-delay:-${(dur * PH[k] * 2).toFixed(1)}s;` : '') : '';
      const sty = `width:${wp}%;left:${left}%;${nd > 1 ? `opacity:${OP[k]};transform:translateY(${(2 - k) * 9 * (side === 't' ? 1 : -1)}%);` : ''}` +
        `${cols.length > 1 ? `fill:url(#${gid});` : ''}${anim}`;
      return `<svg viewBox="0 0 ${W} 120" preserveAspectRatio="none" focusable="false" class="spark-divider__svg" style="${sty}">${grad}${body}</svg>`;
    };
    const wrap = document.createElement('div');
    wrap.className = 'spark-divider__w';
    wrap.innerHTML = copies.map((k, ci) => mk(k, ci)).join('');
    el.innerHTML = '';
    el.appendChild(wrap);
    const svgs = [...wrap.children];
    el.classList.add('is-ready');
    const kind = move ? (mode === 'drift' && per ? 'drift' : mode === 'mirror' ? 'mirror' : /^(water|breathe|scroll)$/.test(mode) ? mode : morph ? '' : 'float') : '';
    if (kind) el.classList.add('spark-divider--' + kind);
    if (mode === 'water' && move) wrap.classList.add('spark-divider__rock');
    const offs = [];
    let vis = true, hov = mode !== 'hover';
    const apply = () => {
      const run = vis && hov;
      el.classList.toggle('is-paused', !run);
      svgs.forEach(s => { if (s.pauseAnimations) s[run ? 'unpauseAnimations' : 'pauseAnimations'](); });
    };
    if (move) {
      if (mode === 'hover') {
        hov = false;
        if (parent) {
          if (finePointer()) { offs.push(on(parent, 'pointerenter', () => { hov = true; apply(); }), on(parent, 'pointerleave', () => { hov = false; apply(); })); }
        }
      }
      offs.push(onVisible(el, v => { vis = v; apply(); }));
      if (mode === 'scroll') {
        svgs.forEach(s => { s.style.transform = 'scaleY(var(--spark-dv-p,1))'; });
        offs.push(onScroll((y, h) => {
          const r = el.getBoundingClientRect();
          const p = Math.max(.02, Math.min(1, (h - r.top) / (r.height + h * .35)));
          return () => el.style.setProperty('--spark-dv-p', p.toFixed(3));
        }));
      }
    }
    return () => {
      offs.forEach(f => f());
      el.innerHTML = '';
      el.removeAttribute('aria-hidden'); el.removeAttribute('data-spark-mode');
      el.classList.remove('is-ready', 'is-paused', 'spark-divider--drift', 'spark-divider--float', 'spark-divider--mirror',
        'spark-divider--water', 'spark-divider--breathe', 'spark-divider--scroll');
      st.cssText = saved;
      if (claimed) releaseParent(parent);
    };
  },
};
