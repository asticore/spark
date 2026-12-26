/* table — behaviour layer for a plain (Shine) table: sort, search, per-column filter, paging,
   sticky header, column visibility, row selection, responsive stack, CSV download, empty state.
   <table class="table spark-table" data-spark-search data-spark-page-size="10" data-spark-csv>…</table>
   Data comes from the markup, `data-spark-data` (JSON array of objects/arrays, or CSV text / a URL ending .csv/.json),
   or `spark:data` (detail: array | { columns, rows }). Fires `change` (detail.selected) when the selection changes. */
import { on, parseCSV, phrase } from '../core.js';
import { shineWidgets } from './_shine.js';

const num = v => { const t = String(v).replace(/[\s,$£€%]/g, ''); return t !== '' && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN; };
const mk = (tag, cls, txt) => { const n = document.createElement(tag); n.className = cls; if (txt != null) n.textContent = txt; return n; };

const csvCell = v => {
  let t = String(v);
  if (/^[=+\-@\t\r]/.test(t) && Number.isNaN(num(t))) t = "'" + t; // stop spreadsheet formula injection
  return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
};

/** { columns: string[], rows: string[][] } from CSV text, an array of arrays, or an array of objects. */
function normalise(d) {
  if (typeof d === 'string') d = parseCSV(d);
  if (d && !Array.isArray(d) && typeof d === 'object') {
    const cols = d.columns || (d.rows && d.rows[0] && !Array.isArray(d.rows[0]) ? Object.keys(d.rows[0]) : null);
    return normalise(cols ? [cols, ...(d.rows || []).map(r => Array.isArray(r) ? r : cols.map(c => r[c]))] : d.rows || []);
  }
  if (!Array.isArray(d) || !d.length) return { columns: [], rows: [] };
  if (!Array.isArray(d[0]) && typeof d[0] === 'object') {
    const columns = [...new Set(d.flatMap(r => Object.keys(r)))];
    return { columns, rows: d.map(r => columns.map(c => r[c] == null ? '' : String(r[c]))) };
  }
  return { columns: d[0].map(String), rows: d.slice(1).map(r => r.map(c => c == null ? '' : String(c))) };
}

export default {
  name: 'table',
  selector: '.spark-table',
  defaults: {
    data: '', sort: true, search: false, filters: false, pageSize: 0, sticky: false, height: '', columns: false,
    select: false, stack: false, csv: false, filename: 'table', empty: 'No results', placeholder: 'Search…',
  },
  init(el, o) {
    const table = el.tagName === 'TABLE' ? el : el.querySelector('table');
    if (!table) return;
    const parent = table.parentNode;
    // The author's own nodes are kept and put back, so their listeners and references survive.
    const kids = [...table.childNodes], bodies = [...table.tBodies].map(b => [b, [...b.childNodes]]), undo = [], quiet = e => e.stopPropagation();
    const keep = (n, a) => { const v = n.getAttribute(a); undo.push(() => (v === null ? n.removeAttribute(a) : n.setAttribute(a, v))); };
    const restore = () => { undo.splice(0).reverse().forEach(f => f()); table.replaceChildren(...kids); bodies.forEach(([b, n]) => b.replaceChildren(...n)); };
    const sh = shineWidgets(); // Shine's .dt / .dt-toolbar / .dt-pagebar / .dt-empty / .table-sticky-head markup when its widgets CSS is loaded
    const cls0 = table.className, bar = mk('div', sh ? 'dt-toolbar' : 'spark-table__bar'), pager = mk('div', sh ? 'dt-pagebar' : 'spark-table__pager');
    const mark = (tr, on_) => { tr.classList.toggle('is-selected', on_); if (sh) tr.setAttribute('aria-selected', String(on_)); };
    const live = mk('span', 'spark-table__live'); live.setAttribute('aria-live', 'polite');
    const offs = [];
    let dead = false, rows = [], cols = [], wrap = null, order = [], view = [], page = 0;
    let sortCol = -1, sortDir = 1, query = '', hiddenCols = new Set(), selected = new Set();
    const colF = [];

    /* ---- model: rows = [{ cells: string[], vals: any[], tr?: <tr> }] */
    const fromMarkup = () => {
      const ths = [...table.querySelectorAll('thead tr:first-child > *')];
      cols = ths.map(th => th.textContent.trim());
      rows = [...table.querySelectorAll(':scope > tbody > tr')].map(tr => {
        const tds = [...tr.children];
        while (tds.length < cols.length) tds.push(null); // short row (colspan, missing cells)
        const cells = tds.map(td => (td ? td.textContent.trim() : ''));
        return { tr, cells, vals: tds.map((td, i) => (td && td.dataset.sparkValue) ?? cells[i]) };
      });
      if (!cols.length && rows[0]) cols = rows[0].cells.map((_, i) => phrase('Column {0}', i + 1));
    };
    const fromData = d => {
      const n = normalise(d);
      cols = n.columns;
      rows = n.rows.map(r => ({ cells: cols.map((_, i) => r[i] ?? ''), vals: cols.map((_, i) => r[i] ?? '') }));
      table.textContent = '';
      const th = table.createTHead().insertRow();
      cols.forEach(c => th.appendChild(mk('th', '', c)).setAttribute('scope', 'col'));
      const tb = table.createTBody();
      rows.forEach(r => { r.tr = tb.insertRow(); r.cells.forEach(c => r.tr.insertCell().textContent = c); });
    };

    /* ---- view pipeline: filter -> sort -> page */
    const pass = r => {
      if (query && !r.cells.some((c, i) => !hiddenCols.has(i) && c.toLowerCase().includes(query))) return false;
      return colF.every((f, i) => !f || r.cells[i].toLowerCase().includes(f));
    };
    const cmp = (a, b) => {
      const x = a.vals[sortCol], y = b.vals[sortCol], nx = num(x), ny = num(y);
      return (Number.isNaN(nx) || Number.isNaN(ny) ? String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }) : nx - ny) * sortDir;
    };
    const selectedRows = () => rows.filter(r => selected.has(r)).map(r => r.cells);
    const fire = () => el.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { selected: selectedRows(), count: selected.size } }));

    const tbody = () => table.tBodies[0] || table.createTBody();
    let empty = null, all = null, colsKept = false;
    function render(announce) {
      view = rows.filter(pass);
      if (sortCol >= 0) view = view.map((r, i) => [r, i]).sort((a, b) => cmp(a[0], b[0]) || a[1] - b[1]).map(x => x[0]);
      const size = o.pageSize > 0 ? Math.max(1, Math.floor(o.pageSize)) : view.length || 1, pages = Math.max(1, Math.ceil(view.length / size));
      page = Math.min(page, pages - 1);
      const shown = view.slice(page * size, page * size + size);
      const tb = tbody();
      tb.replaceChildren(...shown.map(r => r.tr));
      if (empty) { empty.remove(); empty = null; }
      if (!shown.length) {
        empty = mk('tr', 'spark-table__empty');
        const td = mk('td', '', sh ? null : phrase(o.empty)); td.colSpan = Math.max(1, cols.length + (o.select ? 1 : 0));
        if (sh) td.append(mk('div', 'dt-empty', phrase(o.empty)));
        empty.append(td); tb.append(empty);
      }
      table.querySelectorAll('thead tr:first-child th[aria-sort]').forEach(th => th.setAttribute('aria-sort', 'none'));
      if (sortCol >= 0) { const th = headCell(sortCol); if (th) th.setAttribute('aria-sort', sortDir > 0 ? 'ascending' : 'descending'); }
      if (all) { all.checked = !!shown.length && shown.every(r => selected.has(r)); all.indeterminate = !all.checked && shown.some(r => selected.has(r)); }
      if (o.pageSize > 0) {
        pager.hidden = pages < 2;
        pager.querySelector('.dt-info, .spark-table__info').textContent = view.length ? phrase('{0}–{1} of {2}', page * size + 1, page * size + shown.length, view.length) : phrase('{0} of {1}', 0, 0);
        pager.querySelector('[data-p="prev"]').disabled = page <= 0;
        pager.querySelector('[data-p="next"]').disabled = page >= pages - 1;
      }
      if (announce) live.textContent = phrase(view.length === 1 ? '{0} row' : '{0} rows', view.length);
    }
    const headCell = i => table.querySelector(`thead tr:first-child > :nth-child(${i + 1 + (o.select ? 1 : 0)})`);

    /* ---- decorate */
    const prep = () => {
      const row0 = table.querySelector('thead tr:first-child');
      if (!row0) return;
      if (o.select) {
        const th = mk('th', 'spark-table__sel'); th.scope = 'col';
        all = mk('input', 'checkbox'); all.type = 'checkbox'; all.setAttribute('aria-label', phrase('Select all rows'));
        th.append(all); row0.prepend(th); undo.push(() => th.remove());
        offs.push(on(all, 'change', e => {
          quiet(e); // listeners get one `change`, the one with detail.selected
          const shown = [...tbody().children].map(tr => rows.find(r => r.tr === tr)).filter(Boolean);
          shown.forEach(r => { all.checked ? selected.add(r) : selected.delete(r); r.box.checked = all.checked; mark(r.tr, all.checked); });
          render(); fire();
        }));
      }
      rows.forEach(r => {
        if (o.select) {
          const td = mk('td', 'spark-table__sel'), b = mk('input', 'checkbox'); b.type = 'checkbox'; b.setAttribute('aria-label', phrase('Select row'));
          keep(r.tr, 'class'); keep(r.tr, 'aria-selected'); undo.push(() => td.remove());
          td.append(b); r.tr.prepend(td); r.box = b;
          offs.push(on(b, 'change', e => { quiet(e); b.checked ? selected.add(r) : selected.delete(r); mark(r.tr, b.checked); render(); fire(); }));
        }
        if (o.stack) [...r.tr.children].forEach((td, i) => { const k = i - (o.select ? 1 : 0); if (k >= 0 && cols[k]) { keep(td, 'data-label'); td.dataset.label = cols[k]; } });
      });
      cols.forEach((c, i) => {
        const th = headCell(i);
        if (!th || !o.sort) return;
        const b = mk('button', sh ? '' : 'spark-table__sort'); b.type = 'button'; keep(th, 'aria-sort'); th.setAttribute('aria-sort', 'none');
        undo.push(() => b.replaceWith(...b.childNodes));
        while (th.firstChild) b.append(th.firstChild);
        th.append(b);
        offs.push(on(b, 'click', () => { sortDir = sortCol === i ? -sortDir : 1; sortCol = i; render(true); }));
      });
      if (o.filters) {
        const fr = mk('tr', 'spark-table__filters');
        if (o.select) fr.append(mk('th', ''));
        cols.forEach((c, i) => {
          const th = mk('th', ''), inp = mk('input', 'input input-sm'); inp.type = 'search'; inp.placeholder = phrase('Filter'); inp.setAttribute('aria-label', phrase('Filter {0}', c));
          colF[i] = ''; th.append(inp); fr.append(th);
          offs.push(on(inp, 'change', quiet), on(inp, 'input', () => { colF[i] = inp.value.trim().toLowerCase(); page = 0; render(true); }));
        });
        row0.after(fr); undo.push(() => fr.remove());
      }
    };

    const buildBar = () => {
      if (o.search) {
        const inp = mk('input', sh ? 'input input-sm dt-search' : 'input input-sm spark-table__search'); inp.type = 'search'; inp.placeholder = phrase(o.placeholder); inp.setAttribute('aria-label', phrase('Search table'));
        bar.append(inp);
        offs.push(on(inp, 'change', quiet), on(inp, 'input', () => { query = inp.value.trim().toLowerCase(); page = 0; render(true); }));
      }
      if (o.columns && cols.length) {
        const d = mk('details', 'spark-table__cols'), sm = mk('summary', 'btn btn-sm btn-outline', phrase('Columns')), list = mk('div', 'spark-table__colist');
        cols.forEach((c, i) => {
          const lab = mk('label', ''), cb = mk('input', 'checkbox'); cb.type = 'checkbox'; cb.checked = true;
          lab.append(cb, document.createTextNode(' ' + c)); list.append(lab);
          offs.push(on(cb, 'change', e => {
            quiet(e);
            cb.checked ? hiddenCols.delete(i) : hiddenCols.add(i);
            if (hiddenCols.size >= cols.length) { hiddenCols.delete(i); cb.checked = true; }
            applyCols(); render(true);
          }));
        });
        d.append(sm, list); bar.append(d);
        offs.push(on(d, 'toggle', () => { // keep the menu on screen
          list.style.left = '';
          const r = list.getBoundingClientRect(), over = r.right - document.documentElement.clientWidth + 8;
          if (d.open && over > 0) list.style.left = -Math.min(over, Math.max(0, r.left - 8)) + 'px';
        }));
      }
      if (o.csv) {
        const b = mk('button', 'btn btn-sm btn-outline spark-table__csv', phrase('Download CSV')); b.type = 'button';
        bar.append(b);
        offs.push(on(b, 'click', () => {
          const keep = cols.map((_, i) => i).filter(i => !hiddenCols.has(i));
          const src = selected.size ? view.filter(r => selected.has(r)) : view;
          const text = [keep.map(i => cols[i]), ...src.map(r => keep.map(i => r.cells[i]))].map(r => r.map(csvCell).join(',')).join('\r\n');
          const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
          a.href = url; a.download = (o.filename || 'table').replace(/[^\w.-]+/g, '_') + '.csv';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }));
      }
      if (o.pageSize > 0) {
        pager.append(mk('span', sh ? 'dt-info' : 'spark-table__info'));
        ['prev', 'next'].forEach(k => {
          const b = mk('button', 'btn btn-sm btn-outline', phrase(k === 'prev' ? 'Previous' : 'Next')); b.type = 'button'; b.dataset.p = k;
          pager.append(b);
          offs.push(on(b, 'click', () => { page += k === 'prev' ? -1 : 1; render(true); }));
        });
      }
    };
    const trs = () => [...table.querySelectorAll('thead tr'), ...rows.map(r => r.tr)]; // rows on other pages too
    const applyCols = () => {
      const off = o.select ? 1 : 0;
      if (!colsKept) { colsKept = true; trs().forEach(tr => [...tr.children].forEach(c => keep(c, 'hidden'))); }
      trs().forEach(tr => { [...tr.children].forEach((c, i) => { c.hidden = i >= off && hiddenCols.has(i - off); }); });
    };

    const start = d => {
      if (dead) return;
      offs.splice(0).forEach(f => f());
      restore(); colsKept = false;
      bar.textContent = ''; pager.textContent = '';
      sortCol = -1; query = ''; page = 0; selected = new Set(); hiddenCols = new Set(); colF.length = 0; all = null;
      if (d === undefined) fromMarkup(); else fromData(d);
      buildBar(); prep(); render();
      bar.hidden = !bar.children.length;
      el.setAttribute('data-spark-rows', rows.length);
    };
    const parse = src => /^\s*[[{]/.test(src) ? JSON.parse(src) : src;
    const load = async () => {
      const d = o.data.trim();
      if (!d) return start();
      let src = d;
      if (/^(https?:\/\/|\/|\.\.?\/)\S+$|^[^\s,{[]+\.(csv|json)(\?\S*)?$/i.test(d)) {
        try { src = await (await fetch(d)).text(); } catch (e) { console.warn('[spark] table data', e); return start(); }
      }
      try { start(parse(src)); } catch (e) { console.warn('[spark] table data', e); start(); }
    };

    table.classList.add('spark-table--on');
    if (o.stack) table.classList.add('spark-table--stack');
    const size = /^\d+$/.test(o.height) ? o.height + 'px' : o.height;
    let unit = table, tw = null, dt = null, unitStyle = null;
    if (sh) {
      if (parent.classList.contains('table-wrap')) unit = parent;
      else { tw = mk('div', 'table-wrap'); parent.insertBefore(tw, table); tw.append(table); unit = tw; }
      unitStyle = unit.getAttribute('style');
      if (o.height) unit.style.maxHeight = size;
      if (o.sticky || o.height) table.classList.add('table-sticky-head');
      dt = mk('div', 'dt'); unit.before(dt); dt.append(bar, unit, pager); dt.after(live);
    } else {
      if (o.height) { wrap = mk('div', 'spark-table__wrap'); wrap.style.maxHeight = size; parent.insertBefore(wrap, table); wrap.append(table); unit = wrap; }
      if (o.sticky || o.height) table.classList.add('spark-table--sticky');
      unit.before(bar); unit.after(pager, live);
    }
    bar.hidden = pager.hidden = true;
    const stat = [on(el, 'spark:data', e => start(e.detail))];
    load();

    return () => {
      dead = true; offs.forEach(f => f()); stat.forEach(f => f());
      restore(); table.className = cls0;
      bar.remove(); pager.remove(); live.remove();
      if (wrap) { wrap.before(table); wrap.remove(); }
      if (dt) {
        dt.before(unit); dt.remove();
        unitStyle === null ? unit.removeAttribute('style') : unit.setAttribute('style', unitStyle);
        if (tw) { tw.before(table); tw.remove(); }
      }
      el.removeAttribute('data-spark-rows');
    };
  },
};
