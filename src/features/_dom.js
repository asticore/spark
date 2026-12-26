/** Set attribute `k` on `el`. Returns a function that puts the author's own value back (or removes the attribute). */
export const setAttr = (el, k, v) => {
  const old = el.getAttribute(k);
  el.setAttribute(k, v);
  return () => (old === null ? el.removeAttribute(k) : el.setAttribute(k, old));
};
/** Give a static `el` position: relative, so layers added to it line up with it. Returns the undo. */
export const relative = el => {
  if (getComputedStyle(el).position !== 'static') return () => {};
  el.style.position = 'relative';
  return () => { el.style.position = ''; };
};
/** Call `fn` when any of `els` changes size (and once at the start). Returns stop(). */
export const onResize = (fn, ...els) => {
  if (typeof ResizeObserver === 'undefined') return () => {};
  const ro = new ResizeObserver(fn);
  els.forEach(e => ro.observe(e));
  return () => ro.disconnect();
};
/** Set CSS variable `k` inline on `el` (skipped when `v` is falsy). Returns a function that puts the author's own value back. */
export const setVar = (el, k, v) => {
  const old = el.style.getPropertyValue(k);
  if (v) el.style.setProperty(k, v);
  return () => (old ? el.style.setProperty(k, old) : el.style.removeProperty(k));
};
