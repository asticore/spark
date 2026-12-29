/* mark: a hand-drawn highlighter, underline, circle or strike that draws itself onto a phrase and follows line breaks.
   <p>It is <span class="spark-mark">easy to start</span> and costs <span class="spark-mark" data-spark-type="circle">$25</span>.</p> */
import { on, onVisible, motionOK } from '../core.js';
import { onResize } from './_dom.js';

const NS = 'http://www.w3.org/2000/svg';

export default {
  name: 'mark',
  selector: '.spark-mark',
  defaults: { type: 'highlight', trigger: 'view', delay: 0, duration: 700, width: 0 },
  init(el, o) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'spark-mark__svg');
    svg.setAttribute('aria-hidden', 'true');
    // the wobble is picked once, so the line keeps its shape when the text wraps again
    const seed = Array.from({ length: 12 }, () => Math.random() * 2 - 1);
    const kind = ['underline', 'circle', 'strike'].includes(o.type) ? o.type : 'highlight';
    el.classList.add('spark-mark--on');
    el.append(svg);
    let block = el; // nearest box that is resized when the text wraps differently
    while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;

    const draw = () => {
      const s = svg.getBoundingClientRect(), k = parseFloat(getComputedStyle(el).fontSize) / 16;
      const range = document.createRange();
      range.selectNodeContents(el); range.setEndBefore(svg);
      const rows = []; // one box per line of text, however many tags are inside
      [...range.getClientRects()].forEach(r => {
        if (!r.width) return;
        const l = rows[rows.length - 1];
        if (l && Math.abs((r.top + r.bottom) / 2 - (l.t + l.b) / 2) < r.height / 2) { l.l = Math.min(l.l, r.left); l.r = Math.max(l.r, r.right); l.t = Math.min(l.t, r.top); l.b = Math.max(l.b, r.bottom); }
        else rows.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
      });
      svg.textContent = '';
      rows.forEach((r, i) => {
        const x = r.l - s.left, y = r.t - s.top, w = r.r - r.l, h = r.b - r.t, j = n => seed[(i * 3 + n) % 12] * k, e = (kind === 'strike' ? 0 : 2) * k;
        const line = t => `M${x - e},${y + h * t + j(0)}Q${x + w / 2},${y + h * t + j(1) * 3} ${x + w + e},${y + h * t + j(2)}`;
        const p = document.createElementNS(NS, 'path');
        const a = 5 * k, c = x + w / 2; // circle: an ellipse whose ends miss each other a little
        p.setAttribute('d', kind === 'circle'
          ? `M${c + w * .2},${y - a * .2 + j(0)}C${c - w * .3},${y - a * .9} ${x - a * 1.3},${y + h * .1} ${x - a},${y + h * .55}S${c - w * .2},${y + h + a * .5} ${c + w * .1},${y + h + a * .3}S${x + w + a * 1.4},${y + h * .85} ${x + w + a},${y + h * .42 + j(1)}S${c + w * .1},${y - a * .4} ${c - w * .15},${y + a * .3 + j(2)}`
          : kind === 'underline' ? `${line(.97)}Q${x + w * .6},${y + h + 1.5 * k} ${x + w * .3},${y + h + (2.5 + seed[i % 12]) * k}` : line(kind === 'strike' ? .55 : .54));
        p.setAttribute('pathLength', 1);
        p.style.strokeWidth = o.width || (kind === 'highlight' ? h * .78 : 2.2 * k);
        p.style.transitionDelay = o.delay + i * o.duration * .6 + 'ms';
        svg.append(p);
      });
    };
    svg.style.setProperty('--spark-mark-duration', o.duration + 'ms');
    svg.classList.add('spark-mark--' + kind);
    draw();
    const offs = [onResize(draw, block)];
    const show = v => el.classList.toggle('is-drawn', v);
    if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(() => svg.isConnected && draw());
    if (!motionOK() || o.trigger === 'none') show(true);
    else if (o.trigger === 'hover') {
      const host = el.closest('a,button,[tabindex]') || el;
      offs.push(on(host, 'pointerenter', () => show(true)), on(host, 'pointerleave', () => show(false)), on(host, 'focusin', () => show(true)), on(host, 'focusout', () => show(false)));
    } else {
      void svg.getBoundingClientRect(); // start from "not drawn", or there is nothing to animate
      const stop = onVisible(el, v => { if (v) { show(true); stop && stop(); } });
      offs.push(stop);
    }
    return () => { offs.forEach(f => f()); svg.remove(); el.classList.remove('spark-mark--on', 'is-drawn'); };
  },
};
