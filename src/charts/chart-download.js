/* chart-download — a button that saves the chart as an image.
   <div class="spark-chart-bar" data-spark-data="4,6,5" data-spark-download></div>      own button under the chart
   <div class="spark-chart-bar" data-spark-data="4,6,5" data-spark-download="#save"></div>   your button
   The element is redrawn as one plain SVG (shapes with their final colors, boxes and text as rects and texts), which also works for
   diagrams made of HTML and in browsers that refuse to turn HTML into an image. */
import { on, phrase } from '../core.js';

const NS = 'http://www.w3.org/2000/svg';
const INHERITED = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'paint-order', 'visibility'];
const OWN = { opacity: '1', display: 'inline', 'stop-color': 'rgb(0, 0, 0)', 'stop-opacity': '1', 'mix-blend-mode': 'normal', 'vector-effect': 'none' };
const COLORS = /^(fill|stroke|stop-color)$/;

const node = (tag, attrs, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
/** Any CSS color -> #hex or rgba(), which image editors understand too (they don't know oklab or color-mix). */
const plainColor = () => {
  const seen = {}, cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  return c => {
    if (!c || /^(none|url|context)/.test(c)) return c;
    if (seen[c]) return seen[c];
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
    return (seen[c] = a === 255 ? '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('') : `rgba(${r},${g},${b},${+(a / 255).toFixed(3)})`);
  };
};

/** Redraw `el` as a standalone <svg>. Returns { svg, w, h }. */
function toSVG(el, pad = 16) {
  const color = plainColor(), out = node('svg', { xmlns: NS }), box = [1e9, 1e9, -1e9, -1e9], o0 = el.getBoundingClientRect();
  const grow = r => { box[0] = Math.min(box[0], r.left); box[1] = Math.min(box[1], r.top); box[2] = Math.max(box[2], r.right); box[3] = Math.max(box[3], r.bottom); };
  const X = v => +(v - o0.left).toFixed(2), Y = v => +(v - o0.top).toFixed(2);

  // copy the computed look of an svg into its clone
  const inline = (a, b, up) => {
    if (!(a instanceof SVGElement)) return;
    const cs = getComputedStyle(a), st = [];
    if (cs.display === 'none') return b.remove();
    INHERITED.forEach(k => { const v = cs.getPropertyValue(k); if (!up || v !== up.getPropertyValue(k) || a.hasAttribute(k)) st.push([k, COLORS.test(k) ? color(v) : v]); });
    for (const k in OWN) { const v = cs.getPropertyValue(k); if (v !== OWN[k] && k !== 'display') st.push([k, COLORS.test(k) ? color(v) : v]); }
    if (cs.transform !== 'none' && !a.hasAttribute('transform') && a.ownerSVGElement) ['transform', 'transform-box', 'transform-origin'].forEach(k => st.push([k, cs.getPropertyValue(k)]));
    st.forEach(([k]) => b.removeAttribute(k)); // the attribute may hold a var()
    b.setAttribute('style', st.map(q => q.join(':')).join(';'));
    ['class', 'tabindex', 'role', 'aria-labelledby'].forEach(k => b.removeAttribute(k));
    if (cs.textTransform === 'uppercase' && !a.children.length) b.textContent = a.textContent.toUpperCase();
    const kids = [...b.children]; // the clone's children, before any is removed
    [...a.children].forEach((c, i) => inline(c, kids[i], cs));
  };

  const text = (t, cs, op) => { // one <text> per line
    const r = document.createRange(), lines = [];
    for (const m of t.data.matchAll(/\S+/g)) {
      r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
      const q = r.getClientRects()[0], l = lines[lines.length - 1];
      if (!q || !q.width) continue;
      if (l && Math.abs(l.q.top - q.top) < 3) l.s += ' ' + m[0]; else lines.push({ q, s: m[0] });
      grow(q);
    }
    const up = cs.textTransform === 'uppercase';
    lines.forEach(({ q, s }) => {
      node('text', { x: X(q.left), y: Y(q.top + q.height / 2), 'dominant-baseline': 'central', opacity: op, style: `fill:${color(cs.color)};font:${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily};letter-spacing:${cs.letterSpacing}` }, out).textContent = up ? s.toUpperCase() : s;
    });
  };

  const walk = (n, op) => {
    if (n.nodeType === 3) { if (n.data.trim()) text(n, getComputedStyle(n.parentElement), op); return; }
    if (n.nodeType !== 1 || n.matches('script,style,template,button:not(.spark-chart__key):not([class*="node"]),.spark-chart__tip,.spark-chart__sr')) return;
    const cs = getComputedStyle(n), r = n.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    if (cs.display !== 'contents' && (r.width < 2 || r.height < 2) && !n.children.length) return;
    if (cs.clipPath.startsWith('inset(50%') || cs.clip.startsWith('rect(0')) return; // only for screen readers
    op *= +cs.opacity;
    if (n instanceof SVGElement) {
      const c = n.cloneNode(true);
      inline(n, c, null);
      ['width', 'height'].forEach(k => c.setAttribute(k, r[k]));
      c.setAttribute('x', X(r.left)); c.setAttribute('y', Y(r.top)); c.setAttribute('overflow', 'visible'); c.setAttribute('opacity', op);
      out.appendChild(c);
      grow(r);
      return;
    }
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map(k => [parseFloat(cs[`border${k}Width`]) || 0, cs[`border${k}Color`], cs[`border${k}Style`]]);
    const bg = n === el ? 'rgba(0,0,0,0)' : color(cs.backgroundColor), [bw, bc, bs] = sides[0], same = sides.every(q => String(q) === String(sides[0]));
    if (n !== el && r.width && (!/,0\)$/.test(bg) || sides.some(q => q[0]))) {
      const dash = bs === 'dashed' ? { 'stroke-dasharray': '5 4' } : {}, w = same ? bw : 0;
      node('rect', { x: X(r.left) + w / 2, y: Y(r.top) + w / 2, width: Math.max(0, r.width - w), height: Math.max(0, r.height - w), rx: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2, r.width / 2), fill: bg, stroke: w ? color(bc) : 'none', 'stroke-width': w, opacity: op, ...dash }, out);
      if (!same) sides.forEach(([sw, sc], i) => {
        if (!sw) return;
        const x = i === 1 ? r.right - sw : r.left, y = i === 2 ? r.bottom - sw : r.top;
        node('rect', { x: X(x), y: Y(y), width: i % 2 ? sw : r.width, height: i % 2 ? r.height : sw, fill: color(sc), opacity: op }, out);
      });
      grow(r);
    }
    ['::before', '::after'].forEach(k => { // cut-out shapes, such as the diamond of a flowchart
      const p = getComputedStyle(n, k), pts = /^polygon\((.*)\)$/.exec(p.clipPath);
      if (!pts || p.content === 'none') return;
      const [l, t] = [parseFloat(p.left) || 0, parseFloat(p.top) || 0], w = parseFloat(p.width), h = parseFloat(p.height);
      const at = (v, size) => (parseFloat((/[-\d.]+(?=%)/.exec(v) || [0])[0]) / 100) * size + parseFloat(((/[-+]?\s*[\d.]+(?=px)/.exec(v) || ['0'])[0]).replace(/\s/g, ''));
      node('polygon', { points: pts[1].split(',').map(q => { const m = q.trim().match(/calc\([^)]*\)|\S+/g); return `${X(r.left) + l + at(m[0], w)},${Y(r.top) + t + at(m[1], h)}`; }).join(' '), fill: color(p.backgroundColor), opacity: op }, out);
      grow(r);
    });
    if (n.matches('.spark-chart__key')) { // the color swatch is a pseudo-element
      const b = getComputedStyle(n, '::before'), s = parseFloat(b.width) || 11, off = n.getAttribute('aria-pressed') === 'false';
      if (off) return; // a hidden series is not in the picture
      node('rect', { x: X(r.left) + parseFloat(cs.paddingLeft), y: Y(r.top + (r.height - s) / 2), width: s, height: s, rx: 3, fill: color(b.backgroundColor) }, out);
    }
    n.childNodes.forEach(c => walk(c, op));
  };
  walk(el, 1);
  if (box[2] < box[0]) return null; // nothing drawn yet

  let bg = '#fff';
  for (let p = el; p; p = p.parentElement) { const c = color(getComputedStyle(p).backgroundColor); if (c[0] === '#') { bg = c; break; } }
  const w = Math.ceil(box[2] - box[0] + pad * 2), h = Math.ceil(box[3] - box[1] + pad * 2), x = X(box[0]) - pad, y = Y(box[1]) - pad;
  Object.entries({ width: w, height: h, viewBox: `${x} ${y} ${w} ${h}` }).forEach(([k, v]) => out.setAttribute(k, v));
  out.prepend(node('rect', { x, y, width: w, height: h, fill: bg }));
  return { svg: new XMLSerializer().serializeToString(out), w, h };
}

/** The element as a Blob: 'svg', or 'png' at twice its size. */
async function toImage(el, type) {
  // let an entrance or update finish first (endless animations are left alone)
  const runs = el.getAnimations ? el.getAnimations({ subtree: true }).filter(a => a.effect && a.effect.getComputedTiming().endTime < 5000) : [];
  await Promise.all(runs.map(a => a.finished.catch(() => {})));
  const r = toSVG(el);
  if (!r) return null;
  const svg = new Blob([r.svg], { type: 'image/svg+xml' });
  if (type === 'svg') return svg;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.svg);
  await img.decode();
  const k = Math.min(2, Math.sqrt(16e6 / (r.w * r.h))), c = Object.assign(document.createElement('canvas'), { width: Math.round(r.w * k), height: Math.round(r.h * k) }); // phones refuse bigger canvases
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('no image'))), 'image/png'));
}

export default {
  name: 'chart-download',
  selector: '[data-spark-download]',
  lazy: true,
  defaults: { download: '', downloadType: 'png', downloadName: '', title: '' },
  init(el, o) {
    const type = o.downloadType === 'svg' ? 'svg' : 'png';
    let btn = null, own = null, mo = null;
    if (o.download === 'false') return;
    if (o.download && !/^(true|1|on)$/.test(o.download)) { try { btn = document.querySelector(o.download); } catch (e) { /* not a selector */ } if (!btn) console.warn('[spark] chart-download: no button matches', o.download); }
    if (!btn) {
      btn = own = document.createElement('button');
      btn.type = 'button'; btn.className = 'spark-chart-download__btn';
      btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8m-3.5-3L8 10.5 11.5 7M3 13.5h10"/></svg>';
      btn.append(phrase('Download image'));
      if (/spark-diagram-/.test(el.className)) el.after(btn); // diagrams lay out their own children
      else {
        el.append(btn);
        mo = new MutationObserver(() => { if (el.lastElementChild !== btn) el.append(btn); }); // the chart may draw itself later: stay below it
        mo.observe(el, { childList: true });
      }
    }
    const off = on(btn, 'click', async () => {
      if (btn.getAttribute('aria-busy')) return;
      btn.setAttribute('aria-busy', 'true');
      try {
        const blob = await toImage(el.hidden ? el.parentElement.querySelector('.spark-storymap__grid') || el : el, type); // a story map draws itself next to its list
        if (!blob) return;
        const head = el.querySelector('h1,h2,h3,h4,h5,h6,figcaption');
        const name = (o.downloadName || o.title || el.getAttribute('aria-label') || (head && head.textContent) || 'chart').trim().replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 80) + '.' + type;
        if (!el.dispatchEvent(new CustomEvent('spark:download', { bubbles: true, cancelable: true, detail: { blob, name } }))) return;
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      } catch (e) { console.error('[spark] chart-download failed', e); } finally { btn.removeAttribute('aria-busy'); }
    });
    return () => { off(); if (mo) mo.disconnect(); if (own) own.remove(); };
  },
};
