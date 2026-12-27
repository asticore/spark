/* Spark core — registry, auto-init, option parsing and shared loops.
   Every feature is a plain object:
     { name, selector, lazy?, page?, defaults?, init(el, opts, ctx) => cleanup? }
   - selector: CSS selector the feature claims (usually `.spark-<name>`).
   - lazy:     true = init only when the element first comes near the viewport.
   - defaults: option defaults; each key is read from `data-spark-<kebab-key>` and
               coerced to the default's type (number, boolean, string, array).
   - init:     sets the element up, returns an optional cleanup function.
   Speed rules: one querySelectorAll per registered feature on boot, nothing runs
   for features that are absent from the page, heavy loops pause off-screen. */

import { version } from './version.js';

const registry = new Map();
const mounted = new WeakMap(); // el -> Map(name -> cleanup)
const doc = typeof document !== 'undefined' ? document : null;
const mq = q => (typeof matchMedia !== 'undefined' ? matchMedia(q) : { matches: false, addEventListener() {} });
const reduceMQ = mq('(prefers-reduced-motion: reduce)');
const fineMQ = mq('(hover: hover) and (pointer: fine)');

/* ------------------------------------------------------------------ env */
export const motionOK = () => !reduceMQ.matches && !(doc && doc.documentElement.hasAttribute('data-spark-reduce'));
export const finePointer = () => fineMQ.matches;

/* --------------------------------------------------------------- options */
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const camelKey = k => 'spark' + k[0].toUpperCase() + k.slice(1);

/** Read `data-spark-*` options for `el`, typed by `defaults`. */
export function options(el, defaults = {}) {
  const out = {};
  for (const key in defaults) {
    const def = defaults[key];
    const raw = el.dataset[camelKey(key)];
    if (raw === undefined) { out[key] = Array.isArray(def) ? def.slice() : def; continue; }
    if (typeof def === 'number') {
      const n = parseFloat(raw);
      out[key] = !Number.isFinite(n) ? def : key === 'threshold' ? Math.min(1, Math.max(0, n > 1 ? n / 100 : n)) : n; // 0 to 1; 50 means 50%
    }
    else if (typeof def === 'boolean') out[key] = raw === '' || raw === 'true' || raw === '1' || raw === 'on';
    else if (Array.isArray(def)) out[key] = raw.split(raw.includes('|') ? '|' : ',').map(s => s.trim()).filter(Boolean);
    else out[key] = raw;
  }
  return out;
}

/** Resolve a CSS custom property on `el` (falls back to `fallback`). */
export function cssVar(el, name, fallback = '') {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return v || fallback;
}

/** Brand color: --spark-color, then Shine tone/primary, then indigo. */
export function themeColor(el) {
  const cs = getComputedStyle(el);
  for (const n of ['--spark-color', '--sh-tone', '--sh-primary']) { const v = cs.getPropertyValue(n).trim(); if (v) return v; }
  return '#6366f1';
}

/* ---------------------------------------------------------------- events */
export function on(target, type, fn, opts) {
  target.addEventListener(type, fn, opts);
  return () => target.removeEventListener(type, fn, opts);
}

/** Coalesce calls into one per animation frame. */
export function rafThrottle(fn) {
  let id = 0, args;
  const run = () => { id = 0; fn(...args); };
  const t = (...a) => { args = a; if (!id) id = requestAnimationFrame(run); };
  t.cancel = () => { cancelAnimationFrame(id); id = 0; };
  return t;
}

/* ---------------------------------------------- shared visibility observers */
// "300" -> "300px"; IntersectionObserver throws on anything but px and %
const margins = m => m.trim().split(/\s+/).map(v => (parseFloat(v) || 0) + (v.endsWith('%') ? '%' : 'px')).join(' ');
const visIOs = new Map(); // "rootMargin|threshold" -> { io, cbs: WeakMap(el -> Set) }
/** Call `cb(isVisible, entry)` whenever `el` enters/leaves the viewport. Returns stop() (idempotent).
    One IntersectionObserver is shared by every element using the same rootMargin + threshold. */
export function onVisible(el, cb, rootMargin = '0px', threshold = 0) {
  if (typeof IntersectionObserver === 'undefined') { cb(true, { intersectionRatio: 1, intersectionRect: { height: 1e9 } }); return () => {}; }
  rootMargin = margins(rootMargin);
  const key = rootMargin + '|' + threshold;
  let v = visIOs.get(key);
  if (!v) {
    const cbs = new WeakMap();
    const io = new IntersectionObserver(es => es.forEach(e => { const s = cbs.get(e.target); if (s) [...s].forEach(f => f(e.isIntersecting, e)); }), { rootMargin, threshold });
    v = { io, cbs };
    visIOs.set(key, v);
  }
  let set = v.cbs.get(el);
  if (!set) { set = new Set(); v.cbs.set(el, set); v.io.observe(el); }
  set.add(cb);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    set.delete(cb);
    if (!set.size && v.cbs.get(el) === set) { v.cbs.delete(el); v.io.unobserve(el); }
  };
}

/* ------------------------------------------------------------- pause */
const loops = new Set(); // { v: in view, cb }
let paused = false;
/** onVisible for movement that repeats: cb(true) while `el` is in view and the page is not paused with pause(). */
export function onLoop(el, cb, ...rest) {
  const l = { v: false, cb };
  loops.add(l);
  const stop = onVisible(el, (v, e) => { l.v = v; cb(v && !paused, e); }, ...rest);
  return () => { loops.delete(l); stop(); };
}
/** Hold (or with false, resume) all repeating movement on the page. Entrances, counters and hover effects still work. */
export function pause(hold = true) {
  if (!doc || paused === hold) return api;
  paused = hold;
  doc.documentElement.toggleAttribute('data-spark-paused', hold);
  [...loops].forEach(l => l.v && l.cb(!hold));
  doc.dispatchEvent(new CustomEvent('spark:pause', { detail: { paused } }));
  return api;
}

/* ------------------------------------------------- shared scroll/resize loop */
const scrollSubs = new Set();
let scrollBound = false;
// Two phases per frame: every subscriber reads layout first and may return a write
// function; all writes run afterwards, so N subscribers cause one reflow, not N.
const runScroll = subs => {
  const y = scrollY, h = innerHeight;
  const writes = [];
  subs.forEach(f => { const w = f(y, h); if (typeof w === 'function') writes.push(w); });
  writes.forEach(w => w());
};
const scrollTick = rafThrottle(() => runScroll(scrollSubs));
const bindScroll = on => {
  const m = on ? 'addEventListener' : 'removeEventListener';
  window[m]('scroll', scrollTick, { passive: true });
  window[m]('resize', scrollTick, { passive: true });
  scrollBound = on;
};
/** Run `fn(scrollY, viewportHeight)` at most once per frame on scroll/resize.
    Read layout inside fn; return a function to do DOM writes after all reads. Returns stop(). */
export function onScroll(fn) {
  if (!scrollBound) bindScroll(true);
  scrollSubs.add(fn);
  runScroll([fn]);
  return () => {
    scrollSubs.delete(fn);
    if (!scrollSubs.size && scrollBound) { bindScroll(false); scrollTick.cancel(); }
  };
}

/* --------------------------------------------------------------- registry */
const lazyQueue = new WeakMap(); // el -> Set(names)
let lazyIO = null;
const lazyMargin = () => margins(doc.documentElement.dataset.sparkMargin || '200px');

function mount(el, def) {
  let m = mounted.get(el);
  if (m && m.has(def.name)) return;
  if (!m) { m = new Map(); mounted.set(el, m); }
  m.set(def.name, null); // reserve
  try {
    m.set(def.name, def.init(el, options(el, def.defaults || {}), api) || null);
  } catch (err) {
    m.delete(def.name);
    if (!m.size) mounted.delete(el);
    console.error(`[spark] ${def.name} failed`, err);
    return;
  }
  el.setAttribute('data-spark-ready', [...m.keys()].join(' '));
}

// Hundreds of charts can come into view at once: start them for 25ms per frame, so the page keeps responding.
const due = [];
const startDue = () => {
  const end = performance.now() + 25;
  while (due.length && performance.now() < end) {
    const el = due.shift(), names = lazyQueue.get(el);
    lazyQueue.delete(el);
    if (!names) continue; // destroyed while it waited
    el.removeAttribute('data-spark-lazy');
    names.forEach(n => registry.has(n) && mount(el, registry.get(n)));
  }
  if (due.length) requestAnimationFrame(startDue);
};

function queueLazy(el, def) {
  if (typeof IntersectionObserver === 'undefined') return mount(el, def);
  if (!lazyIO) {
    lazyIO = new IntersectionObserver(es => {
      const idle = !due.length;
      es.forEach(e => { if (e.isIntersecting) { lazyIO.unobserve(e.target); due.push(e.target); } });
      if (idle) startDue();
    }, { rootMargin: lazyMargin() });
  }
  let s = lazyQueue.get(el);
  if (!s) { s = new Set(); lazyQueue.set(el, s); lazyIO.observe(el); el.setAttribute('data-spark-lazy', ''); }
  s.add(def.name);
}

// Printing shows the whole page: start the charts that were waiting to be scrolled to, then let features jump to their end state.
function printAll() {
  doc.querySelectorAll('[data-spark-lazy]').forEach(el => {
    const names = lazyQueue.get(el);
    if (names) [...names].filter(n => /^(chart|diagram|viz)-/.test(n) && registry.has(n)).forEach(n => {
      names.delete(n);
      if (!names.size) { lazyQueue.delete(el); lazyIO.unobserve(el); el.removeAttribute('data-spark-lazy'); }
      mount(el, registry.get(n));
    });
  });
  doc.dispatchEvent(new CustomEvent('spark:print'));
}

function scan(root, def) {
  const els = [];
  if (root.nodeType === 1 && root.matches(def.selector)) els.push(root);
  if (root.querySelectorAll) els.push(...root.querySelectorAll(def.selector));
  for (const el of els) {
    if (mounted.get(el)?.has(def.name) || lazyQueue.get(el)?.has(def.name) || el.closest('[data-spark-skip]')) continue;
    if (!mediaOK(el)) continue;
    if (def.lazy) queueLazy(el, def); else mount(el, def);
  }
}

/** Register one or more features. If the page is already initialised, scan for them now. */
export function define(...defs) {
  for (const def of defs.flat()) {
    if (!def || !def.name) continue;
    registry.set(def.name, def);
    if (booted && doc) scan(doc, def);
  }
  return api;
}

let booted = false;
/** Initialise every registered feature inside `root` (default: document). Safe to call repeatedly. */
export function init(root = doc, only) {
  if (!root) return api;
  if (!booted) window.addEventListener('beforeprint', printAll);
  booted = true;
  for (const def of registry.values()) if (!only || only.includes(def.name)) scan(root, def);
  return api;
}

/** Tear down features on `root` and its descendants (all, or only `name`). */
export function destroy(root = doc, name) {
  if (!root) return api;
  const sel = '[data-spark-ready], [data-spark-lazy], [data-spark-media]';
  const els = root.nodeType === 1 ? [root, ...root.querySelectorAll(sel)] : [...root.querySelectorAll(sel)];
  for (const el of els) {
    teardown(el, name);
    // An explicit destroy also stops responsive re-mounting (data-spark-media) for this element.
    const w = mediaWatch.get(el);
    if (w && !name) { w.mql.removeEventListener('change', w.onChange); mediaWatch.delete(el); }
  }
  return api;
}

/** Stop features on one element only (not its descendants). */
function teardown(el, name) {
  const q = lazyQueue.get(el);
  if (q) {
    if (name) q.delete(name); else q.clear();
    if (!q.size) { lazyQueue.delete(el); lazyIO.unobserve(el); el.removeAttribute('data-spark-lazy'); }
  }
  const m = mounted.get(el);
  if (!m) return;
  for (const [n, cleanup] of m) {
    if (name && n !== name) continue;
    try { cleanup && cleanup(); } catch (err) { console.error(`[spark] ${n} cleanup failed`, err); }
    m.delete(n);
  }
  if (m.size) el.setAttribute('data-spark-ready', [...m.keys()].join(' '));
  else { mounted.delete(el); el.removeAttribute('data-spark-ready'); }
}

/* ------------------------------------------------- responsive gating */
// <div class="spark-particles" data-spark-media="(min-width: 768px)"> runs only while the query matches;
// it starts and stops as the viewport crosses the breakpoint.
const mediaWatch = new WeakMap(); // el -> { mql, onChange }
function mediaOK(el) {
  const q = el.getAttribute('data-spark-media');
  if (!q || typeof matchMedia === 'undefined') return true;
  let w = mediaWatch.get(el);
  if (!w) {
    let mql;
    try { mql = matchMedia(q); } catch (e) { return true; }
    const onChange = () => {
      if (!el.isConnected || el.closest('[data-spark-skip]')) return;
      if (mql.matches) for (const def of registry.values()) { if (el.matches(def.selector)) def.lazy ? queueLazy(el, def) : mount(el, def); }
      else teardown(el);
    };
    mql.addEventListener('change', onChange);
    w = { mql, onChange };
    mediaWatch.set(el, w);
  }
  return w.mql.matches;
}

/** Re-read options: destroy then init again (e.g. after a visual editor changes data-spark-*). */
export function refresh(root = doc, name) {
  destroy(root, name);
  return init(root, name ? [name] : undefined);
}

/* ------------------------------------------- DOM watching (editors, SPAs) */
let mo = null;
// Nodes that features inject themselves (spark-<name>__<part>) never hold features: skip them.
const injected = n => /(^|\s)spark-[\w-]+__/.test(n.getAttribute('class') || '');
/** Watch the DOM: auto-init added nodes, destroy removed ones.
    Attribute edits are not watched (features toggle their own classes); call refresh(el) instead. */
export function observe(target = doc && doc.body) {
  if (mo || !target || typeof MutationObserver === 'undefined') return api;
  mo = new MutationObserver(records => {
    for (const r of records) {
      r.removedNodes.forEach(n => { if (n.nodeType === 1 && !n.isConnected && !injected(n)) destroy(n); });
      r.addedNodes.forEach(n => { if (n.nodeType === 1 && n.isConnected && !injected(n) && !n.closest('[data-spark-skip]')) init(n); });
    }
  });
  mo.observe(target, { childList: true, subtree: true });
  return api;
}
export function disconnect() { if (mo) { mo.disconnect(); mo = null; } return api; }

/* ------------------------------------------------------------ extensions */
// Plugin registry: features look up named implementations by kind, so users can add
// their own particle shapes, divider shapes, ambient modes, easings, chart formats…
//   Spark.add('particle-shape', 'heart', (ctx, size) => { … })
//   <div class="spark-particles" data-spark-shape="heart">
const ext = new Map(); // kind -> Map(name -> impl)
/** Register `impl` under `kind`/`name` (or an object of many: add(kind, { a, b })). Returns api. */
export function add(kind, name, impl) {
  if (!ext.has(kind)) ext.set(kind, new Map());
  if (name && typeof name === 'object') for (const k in name) ext.get(kind).set(k, name[k]);
  else ext.get(kind).set(name, impl);
  return api;
}
/** Look up an implementation; undefined when missing. */
export const get = (kind, name) => ext.get(kind)?.get(name);
/** Names registered for a kind. */
export const list = kind => [...(ext.get(kind)?.keys() || [])];

/** Built-in label `s` (English), translated when the page registered one: Spark.add('phrase', { 'Reset zoom': 'Zoom zurücksetzen' }).
    {0}, {1}… stand for `args`. A translation may also be a function of the args, e.g. for plural forms. */
export function phrase(s, ...args) {
  const p = get('phrase', s) ?? s;
  return typeof p === 'function' ? p(...args) : p.replace(/\{(\d)}/g, (m, i) => args[i]);
}

/** Push new data into a chart, odometer or any feature that listens for `spark:data`. */
export function setData(el, data) {
  if (typeof el === 'string') el = doc && doc.querySelector(el);
  if (el) el.dispatchEvent(new CustomEvent('spark:data', { detail: data }));
  return api;
}

/** Parse CSV text (quotes, escaped quotes, CRLF) into an array of rows of strings. */
export function parseCSV(text) {
  const rows = [], s = String(text).replace(/^\uFEFF/, '');
  let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.length > 1 || r[0] !== '');
}

/** Register a live chart data source: `<div class="spark-chart-bar" data-spark-live="name">` calls
    fn(push, el) once; call push({ labels, series }) whenever data changes. fn may return a cleanup function. */
export function chartSource(name, fn) {
  add('chart-source', name, fn);
  if (doc) doc.querySelectorAll('[data-spark-live]').forEach(el => { if (el.dataset.sparkLive === name && el.hasAttribute('data-spark-ready')) refresh(el); });
  return api;
}

/** Instance check / feature list helpers. */
export const isMounted = (el, name) => !!mounted.get(el)?.has(name);
export const features = () => [...registry.keys()];

export const api = {
  version,
  define, init, destroy, refresh, observe, disconnect, options, isMounted, features, add, get, list, phrase, setData, parseCSV, chartSource,
  motionOK, finePointer, cssVar, themeColor, on, rafThrottle, onVisible, onScroll, onLoop, pause,
};

let bootDone = false;
/** Auto-boot (once, however many entries ask for it) unless <html data-spark-manual> or window.SparkConfig = { auto: false }. */
export function autoBoot() {
  if (!doc || bootDone) return;
  bootDone = true;
  const html = doc.documentElement;
  const cfg = (typeof window !== 'undefined' && window.SparkConfig) || {};
  // Add-on bundles (e.g. spark-charts) loaded before this file park their features here.
  const pending = (typeof window !== 'undefined' && window.SparkPending) || [];
  if (pending.length) define(pending.splice(0));
  if (typeof window !== 'undefined' && window.SparkChartKit && !api.charts) api.charts = window.SparkChartKit;
  // window.SparkConfig = { extend(Spark) { Spark.add(…) } } runs before the first scan.
  if (typeof cfg.extend === 'function') { try { cfg.extend(api); } catch (err) { console.error('[spark] extend', err); } }
  if (cfg.auto === false || html.hasAttribute('data-spark-manual')) return;
  const go = () => {
    init();
    if (cfg.observe || html.hasAttribute('data-spark-observe')) observe();
    doc.dispatchEvent(new CustomEvent('spark:ready', { detail: api }));
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}

export default api;
