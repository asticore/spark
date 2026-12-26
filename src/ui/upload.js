/* upload — a drop box with previews, made from a real file field.
   <input type="file" class="spark-upload" name="photos" accept="image/*" multiple data-spark-max-size="5MB" data-spark-max-files="6">
   Drop, paste into or click the box. The files stay in the <input>, so a normal form submit sends them. Nothing is uploaded by Spark. */
import { on, phrase } from '../core.js';

const UNITS = { b: 1, kb: 1024, mb: 1048576, gb: 1073741824 };
const bytes = s => { const m = /^\s*([\d.]+)\s*([kmg]?b)?/i.exec(s); return m ? parseFloat(m[1]) * UNITS[(m[2] || 'b').toLowerCase()] : 0; };
const size = n => { const u = ['B', 'KB', 'MB', 'GB']; let i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return `${n < 10 && i ? +n.toFixed(1) : Math.round(n)} ${u[i]}`; };
/** Same rules as the accept attribute: ".pdf", "image/*", "image/png". */
const accepts = (f, rule) => !rule.trim() || rule.split(',').some(r => { r = r.trim().toLowerCase(); const t = (f.type || '').toLowerCase(); return r[0] === '.' ? f.name.toLowerCase().endsWith(r) : r.endsWith('/*') ? t.startsWith(r.slice(0, -1)) : t === r; });
const make = (tag, cls, attrs) => { const n = document.createElement(tag); n.className = 'spark-upload__' + cls; for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
let uid = 0;

export default {
  name: 'upload',
  selector: 'input[type="file"].spark-upload',
  defaults: { label: 'Drop files here or click to choose', hint: '', maxSize: '', maxFiles: 0, previews: true },
  init(el, o) {
    const id = 'spark-up' + ++uid, max = bytes(o.maxSize), most = el.multiple ? Math.max(0, Math.floor(o.maxFiles)) : 1;
    const wrap = make('div', 'wrap'), zone = make('div', 'zone'), text = make('span', 'label'), hint = make('span', 'hint', { id }), list = make('ul', 'list'), errs = make('div', 'errors', { role: 'alert' }), live = make('div', 'live', { role: 'status' });
    zone.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
    text.textContent = phrase(o.label);
    hint.textContent = o.hint || [max ? phrase('Up to {0} each', size(max)) : '', most > 1 ? phrase('{0} files at most', most) : ''].filter(Boolean).join(' · ');
    zone.append(text, hint);
    // The field itself stays focusable (Space or Enter opens the file dialog) and lies over the box, so a click is a real click on it.
    const next = el.nextSibling, parent = el.parentNode, desc = el.getAttribute('aria-describedby'), named = (el.labels && el.labels.length) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (hint.textContent) el.setAttribute('aria-describedby', [desc, id].filter(Boolean).join(' '));
    const around = [...(el.labels || [])].find(l => l.contains(el)), said = el.getAttribute('aria-label');
    if (around || !named) el.setAttribute('aria-label', said || (around ? around.textContent.trim().replace(/\s+/g, ' ') : text.textContent)); // a label around it would also read out the file list
    parent.insertBefore(wrap, el);
    zone.prepend(el);
    wrap.append(zone, errs, list, live);
    el.classList.add('spark-upload--on');

    let files = [], urls = [];
    const free = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
    const store = () => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); el.files = dt.files; };
    const draw = () => {
      free(); list.textContent = '';
      files.forEach((f, i) => {
        const li = make('li', 'file'), pic = make('span', 'pic', { 'aria-hidden': 'true' }), name = make('span', 'name'), sz = make('span', 'size'), x = make('button', 'x', { type: 'button', 'aria-label': phrase('Remove {0}', f.name) });
        const ext = (/\.([^.]{1,5})$/.exec(f.name) || [])[1] || '';
        pic.textContent = ext.toUpperCase();
        if (o.previews && /^image\//.test(f.type)) {
          const u = URL.createObjectURL(f), img = new Image();
          urls.push(u); img.alt = ''; img.src = u;
          img.onload = () => pic.replaceChildren(img); // formats the browser can't show keep their letters
        }
        name.textContent = f.name; name.title = f.name; sz.textContent = size(f.size); x.textContent = '×'; x.disabled = el.disabled;
        x.addEventListener('click', () => {
          files.splice(i, 1); store(); errs.textContent = ''; draw();
          live.textContent = phrase('{0} removed', f.name);
          const b = list.querySelectorAll('button'); (b[Math.min(i, b.length - 1)] || el).focus();
          tell();
        });
        li.append(pic, name, sz, x); list.append(li);
      });
      zone.classList.toggle('is-disabled', el.disabled);
    };
    let own = false;
    const tell = () => { own = true; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); own = false; };

    const take = (more, quiet) => {
      const bad = [], same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
      let good = more.filter(f => {
        const why = !accepts(f, el.accept) ? phrase('{0} is not an accepted type of file.', f.name) : max && f.size > max ? phrase('{0} is too big ({1}). The limit is {2}.', f.name, size(f.size), size(max)) : '';
        if (why) bad.push({ file: f, reason: why });
        return !why;
      });
      if (el.multiple) {
        good = good.filter((f, i) => !files.some(g => same(f, g)) && good.findIndex(g => same(f, g)) === i);
        if (most && files.length + good.length > most) good.splice(most - files.length).forEach(f => bad.push({ file: f, reason: phrase('{0} was left out: {1} files at most.', f.name, most) }));
        files = files.concat(good);
      } else {
        good.splice(1).forEach(f => bad.push({ file: f, reason: phrase('{0} was left out: only one file.', f.name) }));
        if (good.length) files = good;
      }
      store(); draw();
      errs.replaceChildren(...bad.map(b => { const p = document.createElement('p'); p.textContent = b.reason; return p; }));
      if (good.length) live.textContent = phrase(good.length === 1 ? '{0} file added' : '{0} files added', good.length);
      if (bad.length) el.dispatchEvent(new CustomEvent('spark:reject', { bubbles: true, detail: { files: bad } }));
      if (good.length && !quiet) tell();
    };
    const over = v => zone.classList.toggle('is-over', v);
    const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    const offs = [
      on(wrap, 'click', e => { if (around && e.target !== el) e.preventDefault(); }), // or the label would open the file dialog
      // picked in the file dialog: add to what is there already. Capture: page listeners see the final list.
      on(el, 'change', e => {
        if (own) return;
        const got = [...el.files];
        if (!got.length) { store(); e.stopImmediatePropagation(); return; } // some browsers empty the field when the dialog is cancelled
        const n = files.length, was = files;
        take(got, true);
        if (files === was || (files.length === n && el.multiple)) e.stopImmediatePropagation(); // nothing was added
      }, true),
      on(zone, 'dragenter', e => { if (hasFiles(e) && !el.disabled) { e.preventDefault(); over(true); } }),
      on(zone, 'dragover', e => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = el.disabled ? 'none' : 'copy'; } }),
      on(zone, 'dragleave', e => { if (!zone.contains(e.relatedTarget)) over(false); }),
      on(zone, 'drop', e => {
        if (!hasFiles(e)) return;
        e.preventDefault(); over(false);
        if (el.disabled) return;
        const its = [...(e.dataTransfer.items || [])], got = [...e.dataTransfer.files];
        const dirs = its.filter(i => i.kind === 'file').map(i => { const q = i.webkitGetAsEntry && i.webkitGetAsEntry(); return !!q && q.isDirectory; });
        take(got.filter((_, i) => !dirs[i])); // a folder is not a file
      }),
      on(el, 'paste', e => { const got = [...(e.clipboardData ? e.clipboardData.files : [])]; if (got.length && !el.disabled) { e.preventDefault(); take(got); } }),
      on(document, 'reset', e => { if (e.target === el.form) setTimeout(() => { files = []; errs.textContent = ''; draw(); }); }),
    ];
    const mo = new MutationObserver(draw);
    mo.observe(el, { attributes: true, attributeFilter: ['disabled'] });
    if (el.files.length) { files = [...el.files]; } // kept by the browser after a reload
    draw();

    return () => {
      offs.forEach(f => f()); mo.disconnect(); free();
      if (next && next.parentNode === parent) parent.insertBefore(el, next); else parent.insertBefore(el, wrap);
      wrap.remove(); el.classList.remove('spark-upload--on');
      if (desc === null) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', desc);
      if (said === null) el.removeAttribute('aria-label');
    };
  },
};
