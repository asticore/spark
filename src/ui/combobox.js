/* combobox — a searchable dropdown made from a real <select>.
   <select class="select spark-combobox" name="country"><option value="">Choose a country…</option><option>Brazil</option>…</select>
   <select class="spark-combobox" name="tags" multiple>…</select>        picks become removable tags
   The <select> stays the form field: its value, `change` and `input` events, required, disabled and form reset work as before. */
import { on, onScroll, phrase } from '../core.js';
import { setAttr } from '../features/_dom.js';

let uid = 0;
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); // é finds e
const make = (tag, cls, attrs) => { const n = document.createElement(tag); if (cls) n.className = 'spark-combobox__' + cls; for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

export default {
  name: 'combobox',
  selector: 'select.spark-combobox',
  defaults: { placeholder: '', empty: 'No matches', limit: 200, clear: true },
  init(el, o) {
    const id = 'spark-cb' + ++uid, multi = el.multiple, undo = [], offs = [];
    const box = make('div', 'box'), input = make('input', 'input', { type: 'text', role: 'combobox', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id });
    const list = make('div', 'list', { id, role: 'listbox', tabindex: '-1' }), live = make('div', 'live', { role: 'status' }), x = make('button', 'clear', { type: 'button', tabindex: '-1', 'aria-label': phrase('Clear') });
    x.textContent = '×';
    if (multi) list.setAttribute('aria-multiselectable', 'true');
    const canPop = 'popover' in list;
    if (canPop) list.setAttribute('popover', 'manual'); else list.hidden = true; // the top layer: cards and dialogs can't cut it off
    box.append(input, x, live, list);

    // name: the select's own label, moved to the text field
    const labels = [...(el.labels || [])], around = labels.find(l => l.contains(el));
    if (around) { // a label around the field would also read out the tags and options: use its own words
      const c = around.cloneNode(true); c.querySelectorAll('select').forEach(n => n.remove());
      [input, list].forEach(n => n.setAttribute('aria-label', c.textContent.trim().replace(/\s+/g, ' ')));
    } else {
      const ids = labels.map((l, i) => { if (!l.id) { l.id = `${id}-l${i}`; undo.push(() => l.removeAttribute('id')); } return l.id; }).join(' ') || el.getAttribute('aria-labelledby') || '';
      [input, list].forEach(n => (ids ? n.setAttribute('aria-labelledby', ids) : n.setAttribute('aria-label', el.getAttribute('aria-label') || phrase('Choose'))));
    }
    if (el.getAttribute('aria-describedby')) input.setAttribute('aria-describedby', el.getAttribute('aria-describedby'));
    undo.push(setAttr(el, 'tabindex', '-1'), setAttr(el, 'aria-hidden', 'true'));
    el.classList.add('spark-combobox--on');
    el.after(box);

    const opts = () => [...el.options].filter(p => !p.hidden);
    const isBlank = p => p.value === ''; // an option without a value is the placeholder
    const text = p => (p.label || p.text).trim();
    const picked = () => opts().filter(p => p.selected && !isBlank(p));
    let open = false, shown = [], active = -1, typed = false, stopPlace = null;

    const sync = () => { // select -> what you see
      const now = picked(), blank = opts().find(isBlank), hint = o.placeholder || (blank && text(blank)) || (multi ? phrase('Search…') : '');
      box.querySelectorAll('.spark-combobox__tag').forEach(n => n.remove());
      if (multi) now.forEach(p => {
        const t = make('span', 'tag'), b = make('button', 'x', { type: 'button', tabindex: '-1', 'aria-label': phrase('Remove {0}', text(p)) });
        t.append(text(p)); b.textContent = '×'; b.disabled = el.disabled;
        b.addEventListener('click', e => { e.stopPropagation(); pick(p); input.focus(); });
        t.append(b); input.before(t);
      });
      if (!typed) input.value = multi ? '' : now[0] ? text(now[0]) : '';
      input.placeholder = multi && now.length ? '' : hint;
      input.disabled = el.disabled;
      if (el.required) input.setAttribute('aria-required', 'true');
      const bad = el.getAttribute('aria-invalid');
      if (bad) input.setAttribute('aria-invalid', bad); else input.removeAttribute('aria-invalid');
      box.classList.toggle('is-disabled', el.disabled);
      box.classList.toggle('is-invalid', el.classList.contains('is-invalid') || bad === 'true');
      box.classList.toggle('has-clear', !(x.hidden = !o.clear || el.disabled || !now.length || (!multi && !blank))); // nothing to clear to without an empty option
    };

    const paint = () => { // the list, filtered by what was typed
      const q = typed ? plain(input.value.trim()) : '', hits = opts().filter(p => !isBlank(p) && (!q || plain(text(p)).includes(q)));
      list.textContent = ''; shown = hits.slice(0, o.limit);
      let group = null, into = list;
      shown.forEach((p, i) => {
        const g = p.parentElement.tagName === 'OPTGROUP' ? p.parentElement : null;
        if (g !== group) {
          group = g; into = list;
          if (g) {
            into = make('div', 'group', { role: 'group', 'aria-label': g.label });
            const h = make('div', 'heading', { 'aria-hidden': 'true' }); h.textContent = g.label; into.append(h); list.append(into);
          }
        }
        const n = make('div', 'option', { role: 'option', id: `${id}-${i}`, 'aria-selected': String(p.selected) }), t = text(p);
        if (p.disabled || (g && g.disabled)) n.setAttribute('aria-disabled', 'true');
        const at = q ? plain(t).indexOf(q) : -1;
        if (at >= 0 && plain(t).length === t.length) { const m = document.createElement('mark'); m.textContent = t.slice(at, at + q.length); n.append(t.slice(0, at), m, t.slice(at + q.length)); } else n.textContent = t;
        n.dataset.i = i;
        into.append(n);
      });
      if (!hits.length || hits.length > shown.length) { const n = make('div', 'none'); n.textContent = hits.length ? phrase('{0} more, keep typing to find them', hits.length - shown.length) : phrase(o.empty); list.append(n); }
      if (typed) live.textContent = hits.length ? phrase(hits.length === 1 ? '{0} match' : '{0} matches', hits.length) : phrase(o.empty);
      mark(typed ? shown.findIndex(ok) : shown.findIndex(p => p.selected));
    };
    const ok = p => p && !p.disabled && !(p.parentElement.tagName === 'OPTGROUP' && p.parentElement.disabled);
    const mark = i => {
      const was = list.querySelector('.is-active'); if (was) was.classList.remove('is-active');
      active = i;
      const n = i >= 0 && list.querySelector(`[data-i="${i}"]`);
      if (!n) { input.removeAttribute('aria-activedescendant'); return; }
      n.classList.add('is-active'); input.setAttribute('aria-activedescendant', n.id);
      if (n.offsetTop < list.scrollTop + 30) list.scrollTop = n.offsetTop - 30; // 30: keep a group heading in view
      else if (n.offsetTop + n.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = n.offsetTop + n.offsetHeight - list.clientHeight + 4;
    };
    const move = d => { let i = active; for (let k = 0; k < shown.length; k++) { i = (i + d + shown.length) % shown.length; if (ok(shown[i])) return mark(i); } };

    const place = () => {
      const r = box.getBoundingClientRect(), vh = innerHeight, under = vh - r.bottom - 12, over = r.top - 12, up = under < Math.min(240, list.scrollHeight) && over > under;
      return () => {
        Object.assign(list.style, { left: Math.max(4, Math.min(r.left, document.documentElement.clientWidth - r.width - 4)) + 'px', width: r.width + 'px', maxHeight: Math.max(96, Math.min(320, up ? over : under)) + 'px', top: up ? 'auto' : r.bottom + 4 + 'px', bottom: up ? vh - r.top + 4 + 'px' : 'auto' });
      };
    };
    const show = () => {
      if (open || el.disabled) return;
      open = true; box.classList.add('is-open'); input.setAttribute('aria-expanded', 'true');
      if (canPop) list.showPopover(); else list.hidden = false;
      paint();
      stopPlace = onScroll(place);
    };
    const hide = () => {
      if (!open) return;
      open = false; box.classList.remove('is-open'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
      if (canPop) list.hidePopover(); else list.hidden = true;
      stopPlace(); live.textContent = '';
    };
    const tell = () => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const pick = p => {
      if (!ok(p)) return;
      const was = p.selected;
      p.selected = multi ? !was : true;
      typed = false; sync();
      if (multi) { if (open) { const i = active, top = list.scrollTop; paint(); mark(Math.min(i, shown.length - 1)); list.scrollTop = top; onScrollNow(); } } else { hide(); if (document.activeElement === input) input.select(); }
      if (multi || !was) tell();
    };
    const onScrollNow = () => place()(); // tags may have changed the height of the box
    const clear = () => { opts().forEach(p => { p.selected = !multi && isBlank(p); }); typed = false; sync(); if (open) paint(); tell(); };

    offs.push(
      on(box, 'mousedown', e => {
        if (e.target !== input) e.preventDefault(); // keep the focus in the text field
        else if (!multi && document.activeElement !== input) { e.preventDefault(); input.focus(); } // focus selects the text, so typing replaces it (Safari would drop that selection on release)
      }),
      on(box, 'click', e => {
        const n = e.target.closest('.spark-combobox__option');
        if (n) return pick(shown[+n.dataset.i]);
        if (list.contains(e.target) || x.contains(e.target)) return;
        input.focus();
        if (open && e.target !== input) hide(); else show();
      }),
      on(x, 'click', () => { clear(); input.focus(); }),
      on(list, 'pointermove', e => { const n = e.target.closest('.spark-combobox__option'); if (n && +n.dataset.i !== active && ok(shown[+n.dataset.i])) { const top = list.scrollTop; mark(+n.dataset.i); list.scrollTop = top; } }),
      on(input, 'input', () => { typed = true; if (open) paint(); else show(); }),
      on(input, 'focus', () => { sync(); if (!multi) input.select(); }),
      on(input, 'blur', () => { typed = false; hide(); sync(); }), // text that is not a choice is dropped
      on(input, 'keydown', e => {
        const k = e.key;
        if (e.isComposing) return;
        if (k === 'ArrowDown' || k === 'ArrowUp') { if (!open) show(); else move(k === 'ArrowDown' ? 1 : -1); if (open && active < 0) move(1); }
        else if ((k === 'PageDown' || k === 'PageUp') && open) for (let i = 0; i < 8; i++) { if (k === 'PageDown' ? active >= shown.length - 1 : active <= 0) break; move(k === 'PageDown' ? 1 : -1); }
        else if (k === 'Enter' && open) { if (active >= 0) pick(shown[active]); }
        else if (k === 'Escape' && (open || typed)) { typed = false; hide(); sync(); e.stopPropagation(); } // a dialog around it stays open
        else if (k === 'Backspace' && multi && !input.value) { const p = picked().pop(); if (p) pick(p); return; }
        else return;
        e.preventDefault();
      }),
      on(el, 'focus', () => input.focus()), // from its label, or from the browser when a required field is empty
      on(el, 'change', () => { if (!typed) sync(); }),
      on(el, 'invalid', () => box.classList.add('is-invalid')),
      on(document, 'reset', e => { if (e.target === el.form) setTimeout(() => { typed = false; sync(); }); }),
    );
    // options or state changed by a script
    const mo = new MutationObserver(() => { sync(); if (open) paint(); });
    mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'required', 'label', 'aria-invalid', 'hidden'] });
    sync();

    return () => {
      hide(); mo.disconnect(); offs.forEach(f => f()); undo.forEach(f => f());
      box.remove(); el.classList.remove('spark-combobox--on');
    };
  },
};
