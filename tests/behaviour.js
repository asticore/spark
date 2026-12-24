// Behaviour tests: what the smoke test can't see (values, forms, focus, events, loading).
// Each test opens its own small page, so they run in parallel and don't affect each other.
// Usage: node tests/behaviour.js [chromium|firefox|webkit ...]   (default: chromium)
//   ONLY=calendar node tests/behaviour.js    run the tests whose name contains "calendar"
//   DIST=path/to/dist                        test another build
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const playwright = require('playwright');

const root = path.join(__dirname, '..');
const DIST = path.resolve(process.env.DIST || path.join(root, 'dist'));
const TYPES = { '.js': 'text/javascript', '.css': 'text/css' };
const ALL = '<script src="/spark.all.min.js"></script>', AUTO = '<script src="/spark.auto.min.js"></script>';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

/** open(body, { head, html, script, block }) -> page. block(url) = true makes that request fail. */
const opener = browser => async (body, { head = '', html = '', script = ALL, block } = {}) => {
  const p = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(8000); p.errors = []; p.warnings = [];
  p.on('pageerror', e => p.errors.push(String(e.message || e)));
  p.on('console', m => m.type() === 'warning' && p.warnings.push(m.text()));
  await p.route('http://spark.test/**', r => {
    const u = new URL(r.request().url()).pathname;
    if (u === '/') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en" ${html}><head><meta charset="utf-8"><title>t</title><link rel="stylesheet" href="/spark.all.min.css">${head}</head><body>${body}${script}</body></html>` });
    if (block && block(u)) return r.abort();
    const f = path.join(DIST, u);
    return fs.existsSync(f) ? r.fulfill({ contentType: TYPES[path.extname(f)], body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://spark.test/');
  return p;
};
const ready = (p, sel) => p.waitForSelector(`${sel}[data-spark-ready]`, { state: 'attached', timeout: 5000 });
const texts = (p, sel) => p.$$eval(sel, n => n.map(x => x.textContent));
const chart = async (open, type, attrs, inner = '') => { const p = await open(`<div id="c" class="spark-${type}" ${attrs}>${inner}</div>`); await ready(p, '#c'); return p; };

/* ------------------------------------------------------ missing chart data */
test('line: a missing value is a gap, not 0', async open => {
  const p = await chart(open, 'chart-line', `data-spark-labels="a|b|c|d" data-spark-data="[10,null,30,20]"`);
  eq(await texts(p, '.spark-chart__sr li'), ['a: 10', 'b: No data', 'c: 30', 'd: 20']);
  eq(await p.$$eval('.spark-chart-line__dot', n => n.length), 3);
  eq((await p.$eval('.spark-chart__draw', n => n.getAttribute('d'))).split('M').length - 1, 2, 'line has two pieces');
});
test('line: axis starts at the data, not at a missing value', async open => {
  const p = await chart(open, 'chart-line', 'data-spark-data="[100,null,110]"');
  assert(!(await texts(p, '.spark-chart__axis text')).includes('0'));
});
test('line: screen-reader list names every series', async open => {
  const p = await chart(open, 'chart-line', `data-spark-labels="a|b" data-spark-data='[{"name":"One","data":[1,2]},{"name":"Two","data":[7,null]}]'`);
  eq(await texts(p, '.spark-chart__sr li'), ['a: One 1, Two 7', 'b: One 2, Two No data']);
});
test('combo: screen-reader list names every series', async open => {
  const p = await chart(open, 'chart-combo', `data-spark-labels="a|b" data-spark-data='[{"name":"One","data":[1,null]},{"name":"Two","data":[7,8]}]'`);
  eq(await texts(p, '.spark-chart__sr li'), ['a: One 1, Two 7', 'b: One No data, Two 8']);
});
test('bar: missing values draw no bar; a real 0 stays 0', async open => {
  const p = await chart(open, 'chart-bar', 'data-spark-data="[10,null,0]"');
  eq(await texts(p, '.spark-chart__sr li'), ['1: 10', '2: No data', '3: 0']);
  eq(await p.$$eval('rect.spark-chart__mark', n => n.length), 2);
});
test('charts: empty CSV and table cells are missing', async open => {
  const p = await open(`<table id="t"><thead><tr><th>M</th><th>S</th></tr></thead><tbody><tr><td>a</td><td>5</td></tr><tr><td>b</td><td></td></tr></tbody></table>
    <div id="x" class="spark-chart-bar" data-spark-source="#t"></div><div id="y" class="spark-chart-bar" data-spark-csv="m,S\na,5\nb,"></div>`);
  await ready(p, '#x'); await ready(p, '#y');
  for (const id of ['x', 'y']) eq(await texts(p, `#${id} .spark-chart__sr li`), ['a: 5', 'b: No data'], id);
});
const SERIES = ['chart-line', 'chart-bar', 'chart-combo', 'chart-radar', 'chart-spark', 'chart-polar', 'chart-pie', 'chart-funnel', 'chart-pyramid', 'chart-progress', 'chart-waterfall', 'chart-bullet', 'chart-treemap', 'chart-heatmap', 'chart-histogram', 'viz-rank', 'viz-marimekko'];
for (const [what, data] of [['a hole', '[[5,null,8,2],[null,3,4,1]]'], ['only holes', '[[null,null,null]]']])
  for (const extra of ['', 'data-spark-stacked data-spark-area', 'data-spark-radial data-spark-type="bar" data-spark-mode="slope"'])
    test(`charts: ${what} never gives NaN geometry (${extra || 'plain'})`, async open => {
      const p = await open(SERIES.map(t => `<div class="spark-${t}" style="width:400px" ${extra} data-spark-data="${data}"></div>`).join(''));
      for (const t of SERIES) { await p.$eval('.spark-' + t, n => n.scrollIntoView()); await ready(p, '.spark-' + t); }
      eq(p.errors, []);
      eq(await p.evaluate(() => [...document.querySelectorAll('.spark-chart__svg *')].filter(n => [...n.attributes].some(a => /NaN|Infinity|undefined|null/.test(a.value))).map(n => n.closest('.spark-chart').className + ' ' + n.outerHTML.slice(0, 160))), []);
    });
test('scatter: a point without y is left out', async open => {
  const p = await chart(open, 'chart-scatter', `data-spark-data='[{"x":1,"y":4},{"x":2,"y":null},{"x":3,"y":6}]'`);
  eq(await p.$$eval('circle.spark-chart__mark', n => n.length), 2);
});

/* ---------------------------------------------------------- forms and tables */
test('calendar: a preset date is in the form before any click', async open => {
  const p = await open(`<form><div class="spark-calendar" data-spark-name="day" data-spark-value="2026-11-20"></div>
    <div class="spark-calendar" data-spark-range data-spark-name="stay" data-spark-value="2026-11-20/2026-11-25"></div></form>`);
  eq(await p.evaluate(() => [...new FormData(document.forms[0])]), [['day', '2026-11-20'], ['stay', '2026-11-20/2026-11-25']]);
});
const T2 = (attrs, rows, head = '<th>A</th><th>B</th>') => `<table id="t" class="spark-table" ${attrs}><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
test('table: filter, sort and search survive short rows', async open => {
  const p = await open(T2('data-spark-filters data-spark-search', '<tr><td>x</td><td>y</td></tr><tr><td colspan="2">note</td></tr>'));
  await p.fill('.spark-table__filters th:nth-child(2) input', 'y');
  await p.click('thead th:nth-child(2) button');
  eq(p.errors, []);
  eq(await p.$$eval('tbody tr', r => r.length), 1);
});
test('table: author listeners on rows keep working, also after destroy', async open => {
  const p = await open(T2('data-spark-select data-spark-sort', '<tr><td><button id="b">x</button></td><td>1</td></tr>') + '<script>window.n = 0; b.addEventListener("click", () => n++); window.html = t.outerHTML;</script>');
  await p.click('#b');
  await p.check('tbody input');
  const same = await p.evaluate(() => { Spark.destroy(t); return t.outerHTML === html || [t.outerHTML, html]; });
  eq(same, true, 'destroy puts the markup back');
  await p.click('#b');
  eq(await p.evaluate(() => n), 2);
});
test('table: spark:data then destroy restores the original rows', async open => {
  const p = await open(T2('', '<tr><td>x</td><td>1</td></tr>') + '<script>window.html = t.outerHTML;</script>');
  await p.evaluate(() => Spark.setData(t, [{ Q: 1 }, { Q: 2 }]));
  eq(await texts(p, '#t tbody td'), ['1', '2']);
  eq(await p.evaluate(() => { Spark.destroy(t); return t.outerHTML === html; }), true);
});
test('table: one change event per selection, with its detail', async open => {
  const p = await open(T2('data-spark-select data-spark-search', '<tr><td>x</td><td>1</td></tr>'));
  await p.evaluate(() => { window.ev = []; document.addEventListener('change', e => ev.push(e.detail ? e.detail.count : 'native')); });
  await p.check('tbody input'); await p.uncheck('thead input');
  await p.fill('input[type=search]', 'x'); await p.press('input[type=search]', 'Tab');
  eq(await p.evaluate(() => ev), [1, 0]);
});
test('table: hidden columns stay hidden on the next page', async open => {
  const p = await open(T2('data-spark-columns data-spark-page-size="1"', '<tr><td>x</td><td>1</td></tr><tr><td>y</td><td>2</td></tr>'));
  await p.click('.spark-table__cols summary'); await p.uncheck('.spark-table__colist label:nth-child(2) input');
  await p.click('[data-p=next]');
  eq(await p.$$eval('tbody td', c => c.map(x => x.hidden)), [false, true]);
});
const STEPS = (a = '', b = '') => `<form class="spark-steps" onsubmit="window.sent = (window.sent || 0) + 1; return false"><section class="spark-step"><input id="i" ${a}><textarea id="ta"></textarea></section><section class="spark-step"><input id="j" ${b}><button>Send</button></section></form>`;
test('steps: Enter moves to the next step and only submits on the last', async open => {
  const p = await open(STEPS()), at = () => p.evaluate(() => [window.sent || 0, document.querySelector('.spark-steps').dataset.sparkStep]);
  await p.focus('#ta'); await p.keyboard.press('Enter'); eq(await at(), [0, '0'], 'textarea keeps Enter');
  await p.focus('#i'); await p.keyboard.press('Enter'); eq(await at(), [0, '1']);
  await p.focus('#j'); await p.keyboard.press('Enter'); eq(await at(), [1, '1']);
});
test('steps: Enter stays put while the step is invalid', async open => {
  const p = await open(STEPS('required'));
  await p.focus('#i'); await p.keyboard.press('Enter');
  eq(await p.evaluate(() => [window.sent || 0, document.querySelector('.spark-steps').dataset.sparkStep]), [0, '0']);
});

/* --------------------------------------------------- loading and cleanup */
const add = (p, html) => p.evaluate(h => document.body.insertAdjacentHTML('beforeend', h), html);
for (const [how, o] of [['<html data-spark-observe>', { html: 'data-spark-observe' }], ['SparkConfig.observe', { head: '<script>window.SparkConfig = { observe: true }</script>' }]])
  test(`auto-loader: ${how} loads features added later`, async open => {
    const p = await open('', { ...o, script: AUTO });
    await p.waitForFunction(() => window.Spark);
    await add(p, '<button id="z" class="spark-ripple">x</button>');
    await ready(p, '#z');
  });
for (const [file, html, name] of [['ripple.min.js', '<button id="z" class="spark-ripple">x</button>', 'ripple'], ['_chartkit.min.js', '<div id="z" class="spark-chart-bar" data-spark-data="1,2"></div>', 'chart-bar']])
  test(`auto-loader: ${file} can be retried after a failed download`, async open => {
    let down = true;
    const p = await open(html, { script: AUTO, block: u => down && u.endsWith(file) });
    eq(await p.evaluate(n => Spark.load(n), name), false);
    assert(p.warnings.some(w => w.includes(file)), 'warns about the file');
    eq(p.errors, []);
    down = false;
    eq(await p.evaluate(n => Spark.load(n), name), true);
    await ready(p, '#z');
  });
test('destroy: a container also stops children waiting for their media query', async open => {
  const p = await open('<div id="c"><button id="z" class="spark-ripple" data-spark-media="(max-width: 600px)">x</button></div><button id="k" class="spark-ripple" data-spark-media="(max-width: 600px)">x</button>');
  await p.evaluate(() => Spark.destroy(c));
  await p.setViewportSize({ width: 500, height: 800 });
  await ready(p, '#k'); // control: same query, not destroyed
  eq(await p.getAttribute('#z', 'data-spark-ready'), null);
});

/* ---------------------------------------------------------------- keyboard */
const LIST = '<ul id="u" class="spark-sortable"><li>a</li><li>b</li><li>c</li></ul><button id="q">q</button>';
const BOARD = '<div id="u" class="spark-diagram-kanban"><section data-spark-col="To do"><article>a</article><article>b</article><article>c</article></section><section data-spark-col="Done"></section></div><button id="q">q</button>';
for (const [what, html, item, ev] of [['sortable', LIST, '#u li', 'spark:sort'], ['kanban', BOARD, '#u article', 'spark:move']]) {
  const order = p => p.$$eval(item, n => n.map(x => x.textContent).join('')), picked = p => p.$$eval('.is-picked', n => n.length);
  const drag = async p => {
    const [a, , c] = await p.$$eval(item, l => l.map(i => { const r = i.getBoundingClientRect(); return [r.x + 20, r.y + r.height / 2]; }));
    await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(c[0], c[1] + 8, { steps: 6 }); await p.mouse.up();
  };
  test(`${what}: leaving a picked-up item drops it, and the mouse still works`, async open => {
    const p = await open(html); await ready(p, '#u');
    await p.evaluate(n => { window.ev = 0; document.addEventListener(n, () => ev++); }, ev);
    await p.focus(item); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown');
    eq([await order(p), await picked(p)], ['bac', 1], 'still picked up after a move');
    await p.focus('#q');
    eq([await order(p), await picked(p), await p.evaluate(() => window.ev)], ['bac', 0, 1]);
    await drag(p);
    eq(await order(p), 'acb');
  });
  test(`${what}: the mouse works straight after a pick-up`, async open => {
    const p = await open(html); await ready(p, '#u');
    await p.focus(item + ':last-child'); await p.keyboard.press('Space');
    await drag(p);
    eq([await order(p), await picked(p)], ['bca', 0]);
  });
  test(`${what}: Escape puts the item back`, async open => {
    const p = await open(html); await ready(p, '#u');
    await p.focus(item); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape');
    eq([await order(p), await picked(p), await p.evaluate(() => document.activeElement.textContent)], ['abc', 0, 'a']);
  });
}
test('calendar: arrows cross unavailable days, which cannot be picked', async open => {
  const p = await open('<div id="c" class="spark-calendar" data-spark-value="2026-11-10" data-spark-min="2026-11-10"></div>');
  await p.evaluate(() => { window.n = 0; c.addEventListener('change', () => n++); });
  await p.focus('[data-date="2026-11-10"]'); await p.keyboard.press('ArrowLeft');
  eq(await p.evaluate(() => [document.activeElement.dataset.date, document.activeElement.getAttribute('aria-disabled')]), ['2026-11-09', 'true']);
  await p.keyboard.press('Enter'); await p.click('[data-date="2026-11-05"]', { force: true });
  eq(await p.evaluate(() => n), 0);
  await p.click('[data-date="2026-11-12"]');
  eq(await p.evaluate(() => n), 1);
});
test('charts: keyboard select works with the tooltip off', async open => {
  const p = await chart(open, 'chart-bar', 'data-spark-tooltip="false" data-spark-data="1,2,3"');
  await p.evaluate(() => { window.got = []; c.addEventListener('spark:select', e => got.push(e.detail.value)); });
  await p.focus('#c svg'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter');
  eq(await p.evaluate(() => [got, document.querySelector('.spark-chart__tip').hidden]), [[2], true]);
});
for (const key of ['ctrlKey', 'metaKey'])
  test(`charts: ${key} + wheel zooms, a plain wheel does not`, async open => {
    const p = await chart(open, 'chart-line', 'data-spark-zoom data-spark-data="1,2,3,4,5,6,7,8"');
    const wheel = mods => p.evaluate(m => { const s = c.querySelector('svg'), r = s.getBoundingClientRect(); s.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: r.x + r.width / 2, clientY: r.y + 100, bubbles: true, cancelable: true, ...m })); return !c.querySelector('.spark-chart__reset').hidden; }, mods);
    eq([await wheel({}), await wheel({ [key]: true })], [false, true]);
  });
test('draggable: a button keeps its role, other elements become a group', async open => {
  const p = await open('<button id="a" class="spark-draggable">Drag</button><div id="b" class="spark-draggable">x</div>');
  eq(await p.evaluate(() => [a.getAttribute('role'), b.getAttribute('role')]), [null, 'group']);
});

/* ------------------------------------------------------------------ limits */
test('charts: data over a limit is cut with a console warning', async open => {
  const json = v => `<script type="application/json">${JSON.stringify(v)}</script>`, pts = n => Array.from({ length: n }, (_, i) => [i % 71, (i * 7) % 53]), ids = n => Array.from({ length: n }, (_, i) => 'a.' + i);
  for (const [type, data, n] of [['viz-voronoi', pts(601), 600], ['viz-contour', pts(5001), 5000], ['viz-hexbin', pts(50001), 50000], ['viz-cartogram', pts(401).map(([x, y], i) => ({ id: i, value: 1, x, y })), 400], ['viz-bundle', { nodes: ids(1501), links: [] }, 1500]]) {
    const p = await chart(open, type, '', json(data));
    assert(p.warnings.some(w => w.includes(type) && w.includes(`first ${n} of ${n + 1}`)), `${type}: ${p.warnings}`);
    eq(p.errors, []);
  }
});
test('charts: the screen-reader list says how many values it leaves out', async open => {
  const p = await chart(open, 'chart-line', `data-spark-data="${Array.from({ length: 230 }, (_, i) => i)}"`);
  eq((await texts(p, '.spark-chart__sr li')).slice(-2), ['200 (Series 1): 199', '30 more values not listed']);
});

/* -------------------------------------------------------------------- run */
(async () => {
  const browsers = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium'];
  const picked = tests.filter(t => !process.env.ONLY || t.name.includes(process.env.ONLY));
  let failed = 0;
  for (const name of browsers) {
    const browser = await playwright[name].launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {});
    const queue = picked.slice(), bad = [];
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const t = queue.shift(), pages = [], open = opener(browser);
        try { await t.fn(async (...a) => { const p = await open(...a); pages.push(p); return p; }, name); }
        catch (e) { bad.push(`${t.name}\n      ${String(e.message).split('\n').slice(0, 14).join('\n      ')}`); }
        await Promise.all(pages.map(p => p.close()));
      }
    }));
    await browser.close();
    failed += bad.length;
    console.log(`${bad.length ? '✗' : '✓'} ${name}: ${picked.length - bad.length}/${picked.length} behaviour tests pass`);
    bad.forEach(b => console.error('  ✗ ' + b));
  }
  process.exit(failed ? 1 : 0);
})();
