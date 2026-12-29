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

/** open(body, { head, html, script, block, page, files }) -> page. block(url) = true makes that request fail.
    page: extra browser options; files: { url: { contentType, body } } served besides dist. */
const opener = browser => async (body, { head = '', html = '', script = ALL, block, page = {}, files = {} } = {}) => {
  const p = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce', ...page });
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
  for (const url in files) await p.route(url, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, ...files[url] }));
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

/* ------------------------------------------------------------ flow diagrams */
const node = (id, lane = '') => `<div id="${id}" data-spark-shape="pill" ${lane && `data-spark-lane="${lane}"`}>${id}</div>`;
/** Pairs of nodes / group boxes that overlap, or stick out of the group they are in. */
const clashes = p => p.evaluate(() => {
  const B = [...document.querySelectorAll('#c [data-spark-group], #c .spark-diagram__node')], out = [], nm = n => n.dataset.sparkGroup || n.id;
  B.forEach((a, i) => B.slice(i + 1).forEach(b => {
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (a.contains(b)) { if (q.left < p.left - 1 || q.right > p.right + 1 || q.top < p.top - 1 || q.bottom > p.bottom + 1) out.push(nm(b) + ' outside ' + nm(a)); }
    else if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(nm(a) + ' x ' + nm(b));
  }));
  return out;
});
for (const dir of ['TB', 'LR'])
  test(`flow: group boxes never overlap in auto layout (${dir})`, async open => {
    const p = await chart(open, 'diagram-flow', `data-spark-layout="auto" data-spark-direction="${dir}" data-spark-edges="a>b|a>k|b>d|k>e|d>f|e>g|a>x|x>g|f>h|g>h|b>e"`,
      `<div data-spark-group="One">${node('a')}${node('e')}${node('f')}</div><div data-spark-group="Two">${node('b')}${node('g')}<div data-spark-group="Inner">${node('k')}${node('d')}</div></div>${node('x')}${node('h')}`);
    eq(await clashes(p), []);
  });
test('flow: an edge to a group ranks the nodes inside it', async open => {
  const p = await chart(open, 'diagram-flow', 'data-spark-layout="auto" data-spark-edges="a>g|g>z"', `${node('a')}<div id="g" data-spark-group="G">${node('b')}${node('k')}</div>${node('z')}`);
  eq(await clashes(p), []);
  const y = await p.evaluate(() => ['a', 'b', 'k', 'z'].map(i => document.getElementById(i).getBoundingClientRect().top));
  assert(y[0] < y[1] && y[1] === y[2] && y[2] < y[3], String(y));
});
test('flow: groups work with lanes, and nodes stay in their own lane', async open => {
  const p = await chart(open, 'diagram-flow', 'data-spark-lanes="One|Two|Three" data-spark-edges="a>b|a>k|b>d|k>d|d>e|a>x|x>e"',
    `${node('a', 'One')}<div data-spark-group="G">${node('b', 'One')}${node('d', 'Two')}</div>${node('k', 'Two')}${node('x', 'Two')}${node('e', 'Three')}`);
  eq(await clashes(p), []);
  eq(await p.evaluate(() => {
    const L = [...document.querySelectorAll('.spark-diagram__lane')].map(n => n.getBoundingClientRect());
    return ['a', 'b', 'k', 'd', 'x', 'e'].map(i => { const r = document.getElementById(i).getBoundingClientRect(), y = (r.top + r.bottom) / 2; return L.findIndex(q => y > q.top && y < q.bottom); });
  }), [0, 0, 1, 1, 1, 2]);
});

/* ------------------------------------------------------------------- touch */
/** Pinch open over sel with made-up pointer events, so it runs in every browser. */
const pinch = (p, sel) => p.evaluate(sel => {
  const el = document.querySelector(sel), r = el.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2;
  const f = (type, id, dx) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, isPrimary: id === 11, pointerType: 'touch', clientX: x + dx, clientY: y }));
  f('pointerdown', 11, -40); f('pointerdown', 12, 40);
  for (let i = 1; i <= 4; i++) { f('pointermove', 11, -40 - i * 10); f('pointermove', 12, 40 + i * 10); }
  f('pointerup', 11, -80); f('pointerup', 12, 80);
}, sel);
test('charts: pinch zooms into the middle, reset goes back', async open => {
  const p = await chart(open, 'chart-line', `data-spark-zoom data-spark-data="${Array.from({ length: 41 }, (_, i) => i)}"`);
  await pinch(p, '#c svg');
  const li = await texts(p, '#c .spark-chart__sr li');
  assert(li.length > 15 && li.length < 27, 'about half of the 41 points are left: ' + li.length);
  assert(li.some(t => t.endsWith(': 20')), 'the middle stays in view');
  eq(await p.$$eval('.spark-chart__brush', n => n.length), 0, 'no brush is left behind');
  await p.click('.spark-chart__reset');
  eq((await texts(p, '#c .spark-chart__sr li')).length, 41);
  eq(p.errors, []);
});
test('network and map: pinch zooms', async open => {
  const p = await open(`<div id="n" class="spark-viz-network" data-spark-data='{"nodes":[{"id":"a"},{"id":"b"}],"links":[{"source":"a","target":"b"}]}'></div>
    <div id="m" class="spark-viz-map" data-spark-zoom data-spark-points='[{"lat":0,"lon":0},{"lat":40,"lon":40}]'></div>`);
  for (const id of ['n', 'm']) {
    await p.$eval('#' + id, n => n.scrollIntoView()); await ready(p, '#' + id);
    await pinch(p, `#${id} svg`);
    const k = await p.$$eval(`#${id} g[transform*="scale("]`, n => n.map(g => +g.getAttribute('transform').match(/scale\(([\d.]+)/)[1]));
    assert(k.some(v => v > 1.9 && v < 2.1), id + ' scale ' + k);
  }
  eq(p.errors, []);
});
/** Real touch input (only Chromium can send it). */
const touch = async p => {
  const c = await p.context().newCDPSession(p), send = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  return { down: (...a) => send('touchStart', a), move: (...a) => send('touchMove', a), up: () => send('touchEnd', []) };
};
const PHONE = { page: { hasTouch: true, isMobile: true, viewport: { width: 400, height: 700 } }, head: '<meta name="viewport" content="width=device-width">' };
const mid = (p, sel) => p.$eval(sel, n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
test('charts: a real two-finger pinch zooms the chart, not the page', async (open, name) => {
  if (name !== 'chromium') return;
  const p = await open(`<div id="c" class="spark-chart-line" data-spark-zoom data-spark-data="${Array.from({ length: 41 }, (_, i) => i)}"></div><div style="height:2000px"></div>`, PHONE);
  await ready(p, '#c');
  const [x, y] = await mid(p, '#c svg'), t = await touch(p);
  await t.down([x - 30, y - 30], [x + 30, y + 30]);
  for (let i = 1; i <= 6; i++) await t.move([x - 30 - i * 6, y - 30 - i * 6], [x + 30 + i * 6, y + 30 + i * 6]);
  await t.up();
  assert((await texts(p, '#c .spark-chart__sr li')).length < 27);
  eq(await p.evaluate(() => [visualViewport.scale, scrollY]), [1, 0]);
});
const press = async (p, from, to, wait) => {
  const t = await touch(p);
  await t.down(from); await p.waitForTimeout(wait);
  for (let i = 1; i <= 8; i++) { await t.move([from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8]); await p.waitForTimeout(16); }
  await t.up(); await p.waitForTimeout(50);
};
const LISTS = `<style>li,article{height:40px}</style><script>window.log = []; for (const t of ['spark:sort', 'spark:move']) document.addEventListener(t, e => log.push([t, e.detail.oldIndex ?? e.detail.fromIndex, e.detail.newIndex ?? e.detail.index]));</script>`;
for (const [what, body, item] of [
  ['sortable', '<ul class="spark-sortable"><li id="a">a</li><li>b</li><li id="z">c</li></ul>', 'li'],
  ['kanban', '<div class="spark-diagram-kanban"><section data-spark-col="To do"><article id="a">a</article><article>b</article><article id="z">c</article></section></div>', 'article'],
]) test(`${what}: long-press drags by touch, a quick swipe scrolls`, async (open, name) => {
  if (name !== 'chromium') return;
  const p = await open(`${LISTS}${body}<div style="height:2000px"></div>`, PHONE);
  const a = await mid(p, '#a'), z = await mid(p, '#z');
  await press(p, a, [z[0], z[1] + 15], 350);
  eq(await texts(p, item), ['b', 'c', 'a']);
  eq(await p.evaluate(() => [log.map(x => x.slice(1)), scrollY]), [[[0, 2]], 0]);
  await press(p, z, [z[0], z[1] - 90], 0);
  eq(await texts(p, item), ['b', 'c', 'a']);
  assert(await p.evaluate(() => scrollY) > 20, 'the page scrolled');
});
test('sortable: keyboard moves an item into the next list and back', async open => {
  const p = await open(`${LISTS}<ul class="spark-sortable" data-spark-group="g" aria-label="Left"><li id="a">a</li><li>b</li></ul><ul id="r" class="spark-sortable" data-spark-group="g" aria-label="Right"><li>c</li></ul>`);
  const say = () => p.$eval('.spark-sortable__live', n => n.textContent), state = () => p.$$eval('ul', u => u.map(x => x.textContent.trim()));
  await p.focus('#a');
  for (const k of ['Space', 'ArrowDown', 'ArrowDown']) await p.keyboard.press(k);
  eq(await state(), ['b', 'ac']); eq(await say(), 'Position 1 of 2 in Right');
  await p.keyboard.press('ArrowUp');
  eq(await state(), ['ba', 'c']);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space');
  eq(await say(), 'Dropped at position 1 in Right');
  eq(await p.evaluate(() => [document.activeElement.id, log]), ['a', [['spark:sort', 0, 0]]]);
  for (const k of ['Space', 'ArrowUp', 'Escape']) await p.keyboard.press(k);
  eq(await state(), ['b', 'ac'], 'Escape puts it back in the list it was picked up from');
});
test('media: tap plays, tap again pauses, also after tapping elsewhere', async (open, name) => {
  if (name !== 'chromium') return;
  const p = await open(`<script>{ const P = HTMLMediaElement.prototype, on = new WeakSet(); Object.defineProperty(P, 'paused', { get() { return !on.has(this); } });
      P.play = function () { on.add(this); return Promise.resolve(); }; P.pause = function () { on.delete(this); }; }</script>
    <div id="m" class="spark-media" data-spark-play="hover" tabindex="0" style="height:200px"><video></video></div><button id="b">x</button>`, { ...PHONE, page: { ...PHONE.page, reducedMotion: 'no-preference' } });
  const paused = () => p.$eval('video', v => v.paused), seen = [];
  for (const s of ['#m', '#m', '#m', '#b', '#m', '#m']) { await p.tap(s); seen.push(await paused()); }
  eq(seen, [false, true, false, true, false, true]);
});

/* ------------------------------------------------------------------ labels */
test('labels: Spark.add("phrase") translates built-in text', async open => {
  const p = await open(`<div id="c" class="spark-chart-line" data-spark-data="[1,null]"></div><table id="t" class="spark-table" data-spark-search data-spark-page-size="1"><thead><tr><th>A</th></tr></thead><tbody><tr><td>x</td></tr><tr><td>y</td></tr></tbody></table>
    <div class="spark-steps"><section class="spark-step">1</section><section class="spark-step">2</section></div>`, { head: `<script>window.SparkConfig = { extend(S) { S.add('phrase', {
      'No data': 'Keine <b>Daten</b>', 'Search…': 'Suchen…', 'Next': 'Weiter', '{0}–{1} of {2}': '{0}–{1} von {2}', '{0} rows': n => n + ' Zeilen', 'Step {0} of {1}': 'Schritt {0} von {1}' }); } };</script>` });
  await ready(p, '#c');
  eq((await texts(p, '#c .spark-chart__sr li'))[1], '2: Keine <b>Daten</b>', 'shown as text, not markup');
  eq(await p.$eval('.spark-table__search', n => n.placeholder), 'Suchen…');
  eq(await texts(p, '.spark-table__info'), ['1–1 von 2']);
  eq(await texts(p, '.spark-steps__next'), ['Weiter']);
  assert((await texts(p, '.spark-steps__status'))[0].startsWith('Schritt 1 von 2'));
  await p.click('[data-p="next"]');
  eq(await texts(p, '.spark-table__live'), ['2 Zeilen']);
  eq(await p.evaluate(() => [Spark.phrase('Close'), Spark.phrase('{0} of {1}', 1, 2)]), ['Close', '1 of 2'], 'the rest stays English');
});
test('labels: dist/phrases.json lists them', async () => {
  const all = JSON.parse(fs.readFileSync(path.join(DIST, 'phrases.json'), 'utf8'));
  for (const k of ['No data', 'Reset zoom', 'Previous', 'Next', 'Search…', 'Copied!', 'Days', '{0} rows', '{0} items', 'Picked up item {0} of {1} in {2}. Arrow keys move, Space drops, Escape cancels.']) assert.strictEqual(all[k], k);
});

/* ------------------------------------------------------------------ lottie */
test('lottie: plays with the real player from the pinned CDN address', async open => {
  const lib = path.dirname(require.resolve('@lottiefiles/dotlottie-web')), cdn = 'https://cdn.jsdelivr.net/npm/@lottiefiles/dotlottie-web@0.84.0/'; // same version as src/ui/lottie.js
  const key = (t, s) => ({ t, s, i: { x: [1], y: [1] }, o: { x: [0], y: [0] } });
  const anim = { v: '5.7.0', fr: 30, ip: 0, op: 30, w: 100, h: 100, layers: [{ ty: 4, ip: 0, op: 30, st: 0, ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, p: { a: 1, k: [key(0, [20, 50]), key(29, [80, 50])] } },
    shapes: [{ ty: 'gr', it: [{ ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [40, 40] }, r: { a: 0, k: 0 } }, { ty: 'fl', c: { a: 0, k: [1, 0, 0, 1] }, o: { a: 0, k: 100 } }, { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] }] }] };
  const p = await open(`<script>window.done = 0; document.addEventListener('spark:done', () => done++);</script>
    <div id="c" class="spark-lottie" data-spark-src="/a.json" data-spark-loop="false" style="width:100px;height:100px"></div>
    <div id="k" class="spark-lottie" data-spark-src="/a.json" data-spark-trigger="click" style="width:100px;height:100px"></div>`, {
    page: { reducedMotion: 'no-preference' },
    files: { [cdn + '+esm']: { contentType: 'text/javascript', body: fs.readFileSync(path.join(lib, 'index.js')) },
      [cdn + 'dist/dotlottie-player.wasm']: { contentType: 'application/wasm', body: fs.readFileSync(path.join(lib, 'dotlottie-player.wasm')) },
      'http://spark.test/a.json': { contentType: 'application/json', body: JSON.stringify(anim) } },
  });
  /** x of the red square's middle, as a share of the canvas width */
  const x = sel => p.$eval(sel + ' canvas', c => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0);
    const d = g.getImageData(0, c.height >> 1, c.width, 1).data; let s = 0, n = 0; for (let i = 0; i < c.width; i++) if (d[i * 4] > 200 && d[i * 4 + 3] > 200) { s += i; n++; } return n ? s / n / c.width : -1; });
  await p.waitForSelector('#c.is-ready'); await p.waitForSelector('#k.is-ready');
  await p.waitForFunction(() => done === 1);
  const end = await x('#c');
  assert(end > 0.7, 'the square moved to the right: ' + end);
  const still = await x('#k');
  assert(still > 0.1 && still < 0.3, 'click: waits on the first frame: ' + still);
  await p.click('#k'); await p.waitForTimeout(300); await p.click('#k');
  const a = await x('#k'); await p.waitForTimeout(200);
  assert(a !== still, 'the click started it'); eq(await x('#k'), a, 'the second click paused it');
  await p.evaluate(() => Spark.destroy());
  eq(await p.$$eval('canvas', n => n.length), 0);
  eq(p.errors, []);
});

/* -------------------------------------------------- settings and restarts */
const MOTION = { page: { reducedMotion: 'no-preference' } };
test('reveal: every animation shows its content', async open => {
  const kinds = ['fade-up', 'blur', 'flip', 'wipe-up', 'wipe-left', 'wipe-right', 'rise', 'scale-down'];
  const p = await open(kinds.map(k => `<p class="spark-reveal" data-spark-reveal="${k}">${k}</p>`).join(''), MOTION);
  await p.waitForFunction(() => [...document.querySelectorAll('.spark-reveal')].every(n => { const c = getComputedStyle(n); return c.opacity === '1' && !n.classList.contains('spark-reveal-pending'); }));
  eq(p.errors, []);
});
test('margin and threshold: odd values still start and show everything', async open => {
  for (const margin of ['200', 'abc', '10rem']) {
    const p = await open(`<div class="spark-chart-bar" id="b" data-spark-data="1,2"></div><p class="spark-reveal" data-spark-threshold="50">a</p><p class="spark-reveal" data-spark-threshold="-1">b</p>
      <img class="spark-lazyimg" id="i" data-spark-margin="300" alt=""><header class="spark-sticky" id="s" data-spark-offset="-3">c</header>`, { ...MOTION, html: `data-spark-margin="${margin}"` });
    for (const s of ['#b', '#i', '#s']) await ready(p, s);
    await p.waitForFunction(() => [...document.querySelectorAll('.spark-reveal')].every(n => n.classList.contains('is-in')));
    eq(p.errors, [], margin);
  }
});
test('refresh keeps the effect, mode and nudge animation the author set', async open => {
  const p = await open(`<h2 id="a" class="spark-split" data-spark-effect="blur">Hi all</h2><span id="b" class="spark-typed" data-spark-mode="fade" data-spark-words="x|y"></span>
    <button id="c" class="spark-reveal" data-spark-anim="ring">z</button><h2 id="d" class="spark-split">Hi all</h2>`, MOTION);
  await ready(p, '#c');
  const attrs = () => p.evaluate(() => [['a', 'effect'], ['b', 'mode'], ['c', 'anim'], ['d', 'effect']].map(([i, k]) => document.getElementById(i).getAttribute('data-spark-' + k)));
  await p.evaluate(() => Spark.refresh());
  eq(await attrs(), ['blur', 'fade', 'fade-up', 'fade-up']);
  await p.evaluate(() => Spark.destroy());
  eq(await attrs(), ['blur', 'fade', 'ring', null]);
});
test('calendar: locale with an underscore, and one that does not exist', async open => {
  const p = await open('<div id="a" class="spark-calendar" data-spark-locale="de_DE" data-spark-month="2026-05"></div><div id="b" class="spark-calendar" data-spark-locale="??" data-spark-month="2026-05"></div>');
  await ready(p, '#a'); await ready(p, '#b');
  assert((await p.textContent('#a')).includes('Mai'));
  eq(p.errors, []);
});
test('hscroll: the swipe row can be reached with the keyboard', async open => {
  const p = await open('<section class="spark-hscroll" id="h"><div class="spark-hscroll__track"><div>a</div><div>b</div></div></section>');
  await ready(p, '#h');
  eq(await p.getAttribute('.spark-hscroll__track', 'tabindex'), '0');
  await p.evaluate(() => Spark.destroy());
  eq(await p.getAttribute('.spark-hscroll__track', 'tabindex'), null);
});

/* ------------------------------------------------------------- big data */
test('line: thousands of points draw few nodes and still answer hover', async open => {
  const p = await chart(open, 'chart-line', `data-spark-data="${Array.from({ length: 3000 }, (_, i) => i % 50)}"`);
  assert(await p.$$eval('#c svg *', n => n.length) < 100);
  const box = await p.locator('#c svg').boundingBox();
  for (const x of [200, 500]) { await p.mouse.move(box.x + x, box.y + 100); await p.waitForFunction(() => document.querySelector('.spark-chart-line__pt.is-active')); }
  eq(await p.$$eval('.spark-chart-line__pt', n => n.length), 1, 'one crosshair');
  assert(!await p.$eval('.spark-chart__tip', n => n.hidden));
  await p.mouse.move(0, 0);
  await p.waitForFunction(() => !document.querySelector('.spark-chart-line__pt'));
});
test('line: only the hovered point keeps its crosshair', async open => {
  const p = await chart(open, 'chart-line', 'data-spark-data="1,5,3,8,2"');
  const box = await p.locator('#c svg').boundingBox();
  for (const x of [100, 400, 800]) { await p.mouse.move(box.x + x, box.y + 100); await p.waitForTimeout(60); }
  eq(await p.$$eval('.spark-chart-line__pt.is-active', n => n.length), 1);
});
test('bar: a thousand bars finish entering within three seconds', async open => {
  const p = await open(`<div id="c" class="spark-chart-bar" data-spark-data="${Array.from({ length: 1000 }, (_, i) => 1 + i % 9)}"></div>`, MOTION);
  await ready(p, '#c'); await p.waitForTimeout(3000);
  eq(await p.evaluate(() => document.getAnimations().length), 0);
});
test('network: no simulation while off-screen, and it goes on when seen', async open => {
  const p = await open(`<div id="c" class="spark-viz-network" data-spark-data='{"nodes":[{"id":"a"},{"id":"b"},{"id":"c"}],"links":[{"source":"a","target":"b"}]}'></div><div style="height:4000px"></div>`, MOTION);
  await ready(p, '#c');
  const pos = () => p.$eval('.spark-viz__node', n => n.getAttribute('cx') + n.getAttribute('cy'));
  await p.evaluate(() => scrollTo(0, 3000)); await p.waitForTimeout(200);
  const a = await pos(); await p.waitForTimeout(200);
  eq(await pos(), a, 'paused');
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForFunction(v => { const n = document.querySelector('.spark-viz__node'); return n.getAttribute('cx') + n.getAttribute('cy') !== v; }, a);
});

/* --------------------------------------------------------------- layout */
test('beam: lines stop at the edge of the boxes', async open => {
  const p = await open('<div class="spark-beam" id="c" data-spark-curvature="0" data-spark-links="#a>#b" style="display:flex;gap:200px;width:400px"><div id="a" style="width:100px;height:40px">A</div><div id="b" style="width:100px;height:40px">B</div></div>');
  await ready(p, '#c');
  eq((await p.getAttribute('.spark-beam__path', 'd')).match(/-?[\d.]+/g).map(Math.round), [100, 20, 200, 20, 300, 20]);
});
test('flow: a diagram wider than the page scrolls, from its first node', async open => {
  const p = await open(`<div id="box" class="spark-diagram-flow" data-spark-layout="auto" data-spark-direction="LR" data-spark-edges="a>b|b>c|c>d">${['a', 'b', 'c', 'd'].map(i => `<div id="${i}">Responsibilities</div>`).join('')}</div>`, { page: { viewport: { width: 340, height: 700 } } });
  await ready(p, '#box');
  const r = await p.evaluate(() => { const q = i => document.getElementById(i).getBoundingClientRect(), n = ['a', 'b', 'c', 'd'].map(q); return { left: n[0].left, over: n.slice(1).some((x, i) => x.left < n[i].right), page: document.documentElement.scrollWidth }; });
  assert(r.left >= 0 && !r.over, JSON.stringify(r)); eq(r.page, 340);
});
test('table: the columns menu stays on a phone screen', async open => {
  const p = await open('<table class="spark-table" id="c" data-spark-search data-spark-columns><thead><tr><th>A long column name</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>', { page: { viewport: { width: 340, height: 700 } } });
  await ready(p, '#c');
  await p.click('.spark-table__cols summary');
  await p.waitForFunction(() => { const r = document.querySelector('.spark-table__colist').getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= 340; });
});

/* ------------------------------------------- target lines, notes, download */
const GOALS = `data-spark-labels="Mon|Tue|10:30" data-spark-data="4,6,5"`;
test('goals: the axis reaches the target, which is drawn and read out', async open => {
  for (const type of ['chart-line', 'chart-bar', 'chart-waterfall']) {
    const p = await chart(open, type, `${GOALS} data-spark-goals="20:Goal|3"`);
    eq(await p.$$eval('.spark-chart__goal', n => n.length), 2, type);
    assert((await texts(p, '.spark-chart__sr li')).slice(-2).join() === 'Goal: 20,Target: 3', type);
    const r = await p.evaluate(() => { const y = [...document.querySelectorAll('.spark-chart__goal')].map(n => +n.getAttribute('y1')); return { y, h: document.querySelector('svg').viewBox.baseVal.height }; });
    assert(r.y.every(v => v >= 0 && v <= r.h) && r.y[0] < r.y[1], `${type} ${JSON.stringify(r)}`);
    eq(p.errors, []);
  }
});
test('notes: found by label (also one with a colon), in the tooltip and the list', async open => {
  const p = await chart(open, 'chart-line', `${GOALS} data-spark-notes="Tue:New advert|10:30:Sale: half price"`);
  const li = await texts(p, '.spark-chart__sr li');
  assert(li[1].endsWith('. New advert') && li[2].endsWith('. Sale: half price'), li.join());
  await p.focus('#c svg'); await p.keyboard.press('End');
  assert((await p.textContent('.spark-chart__tip')).includes('Sale: half price'));
  const box = await p.locator('#c svg').boundingBox(), dot = await p.locator('.spark-chart-line__dot').nth(1).boundingBox();
  await p.mouse.move(dot.x + 4, box.y + box.height / 2);
  await p.waitForFunction(() => document.querySelector('.spark-chart__tip').textContent.includes('New advert')); // hover still lines up with the moved plot
});
test('notes: texts and leader lines never cross another note', async open => {
  const p = await chart(open, 'chart-line', `data-spark-data="4,3,5,6,4,4,3,5,7,8,6,5" data-spark-notes="1:First note|2:Second note|3:Third note|4:Fourth|11:Eleventh note|12:The last one"`, '');
  const bad = await p.evaluate(() => {
    const T = [...document.querySelectorAll('.spark-chart__over text')].map(n => { const m = n.getScreenCTM(), x = m.e + +n.getAttribute('x'), y = m.f + +n.getAttribute('y'); return { left: x, right: x + n.getComputedTextLength(), top: y - 10, bottom: y + 3 }; }), L = [...document.querySelectorAll('.spark-chart__lead')].map(n => n.getBoundingClientRect());
    const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return T.some((a, i) => T.some((b, j) => i < j && hit(a, b)) || L.some(l => l.left > a.left + 2 && l.left < a.right - 2 && l.top < a.bottom - 3 && a.top < l.bottom - 3));
  });
  assert(!bad);
});
test('notes: work when their file arrives after the chart', async open => {
  const p = await open(`<div id="c" class="spark-chart-line" ${GOALS} data-spark-goals="20:Goal"></div>`, { script: AUTO });
  await p.waitForSelector('.spark-chart__goal', { state: 'attached' });
});
const saved = async (p, click) => { const [d] = await Promise.all([p.waitForEvent('download'), click()]); return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) }; };
test('download: PNG at twice the size, SVG without page styles', async open => {
  const p = await open(`<div id="c" class="spark-chart-bar" data-spark-data="[[4,6],[3,2]]" data-spark-names="A|B" data-spark-title="Sales / week" data-spark-download></div>
    <button id="b">Save</button><div id="d" class="spark-chart-bar" data-spark-data="4,6" data-spark-download="#b" data-spark-download-type="svg" data-spark-colors="oklch(0.7 0.2 30)"></div>`);
  await ready(p, '#c svg.x, #c'); await p.waitForSelector('#d svg rect');
  const a = await saved(p, () => p.click('.spark-chart-download__btn'));
  eq(a.name, 'Sales-week.png'); eq(a.data.toString('latin1', 1, 4), 'PNG');
  assert(a.data.readUInt32BE(16) > 1500, 'width ' + a.data.readUInt32BE(16));
  const s = await saved(p, () => p.click('#b')), svg = s.data.toString();
  eq(s.name, 'chart.svg'); assert(!/var\(|class=|oklch/.test(svg), svg.slice(0, 300)); assert(svg.includes('<rect'));
  eq(await p.$$eval('.spark-chart-download__btn', n => n.length), 1);
  await p.evaluate(() => Spark.destroy()); eq(await p.$$eval('.spark-chart-download__btn', n => n.length), 0);
});
test('download: the page can take the image itself', async open => {
  const p = await open('<ul id="c" class="spark-diagram-tree" aria-label="Team" data-spark-download><li>One<ul><li>Two</li></ul></li></ul>');
  await ready(p, '#c');
  const r = await p.evaluate(() => new Promise(ok => { document.addEventListener('spark:download', e => { e.preventDefault(); ok([e.detail.name, e.detail.blob.type, e.detail.blob.size > 1000]); }); document.querySelector('.spark-chart-download__btn').click(); }));
  eq(r, ['Team.png', 'image/png', true]);
});

/* ------------------------------------------------------ combobox, upload, tour */
const SELECT = '<form id="f"><label for="s">Country</label><select id="s" name="c" class="spark-combobox" required><option value="">Choose…</option><optgroup label="Americas"><option value="br">Brasília</option><option value="ca">Canada</option></optgroup><option value="fr" disabled>France</option><option value="de">Germany</option></select></form><button>after</button>';
const formData = p => p.evaluate(() => new URLSearchParams(new FormData(document.querySelector('form'))).toString());
test('combobox: type, pick with the keyboard, form value and change event', async open => {
  const p = await open(SELECT);
  await ready(p, '#s');
  await p.evaluate(() => { window.n = 0; document.addEventListener('change', e => { if (e.target.id === 's') window.n++; }); });
  await p.getByLabel('Country').and(p.locator('input')).focus();
  await p.keyboard.type('brasi'); // accents don't matter
  eq(await texts(p, '.spark-combobox__option'), ['Brasília']);
  await p.keyboard.press('Enter');
  eq(await formData(p), 'c=br'); eq(await p.evaluate(() => window.n), 1);
  eq(await p.inputValue('.spark-combobox__input'), 'Brasília'); eq(await p.getAttribute('.spark-combobox__input', 'aria-expanded'), 'false');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
  eq(await formData(p), 'c=de', 'the disabled option is skipped');
  await p.keyboard.type('zzz'); await p.keyboard.press('Tab');
  eq(await p.inputValue('.spark-combobox__input'), 'Germany', 'text that is no choice is dropped'); eq(await formData(p), 'c=de');
  await p.evaluate(() => document.querySelector('form').reset()); await p.waitForFunction(() => document.querySelector('.spark-combobox__input').value === '');
  await p.evaluate(() => { document.querySelector('form').requestSubmit(); });
  assert(await p.evaluate(() => document.activeElement.className.includes('spark-combobox__input')), 'an empty required field gets the focus');
  await p.evaluate(() => Spark.destroy()); eq(await p.$$eval('.spark-combobox__box', n => n.length), 0); eq(await p.getAttribute('#s', 'tabindex'), null);
});
test('combobox: several choices become tags; the list closes with Esc and stays on screen', async open => {
  const p = await open('<div style="height:640px"></div><form><select multiple name="t" id="s" class="spark-combobox" aria-label="Tags"><option selected>a</option><option>b</option><option>c</option></select></form>');
  await ready(p, '#s');
  await p.click('.spark-combobox__input'); await p.click('.spark-combobox__option:nth-child(3)');
  eq(await formData(p), 't=a&t=c');
  const r = await p.locator('.spark-combobox__list').boundingBox(); assert(r.y >= 0 && r.y + r.height <= 800, JSON.stringify(r));
  await p.click('.spark-combobox__x >> nth=0'); eq(await formData(p), 't=c');
  await p.keyboard.press('Backspace'); eq(await formData(p), '');
  await p.keyboard.press('Escape'); assert(!await p.isVisible('.spark-combobox__list'));
  await p.evaluate(() => { const o = new Option('d', 'd', true, true); document.querySelector('#s').append(o); });
  await p.waitForSelector('.spark-combobox__tag'); eq((await texts(p, '.spark-combobox__tag'))[0], 'd×');
});
test('combobox: thousands of options open quickly and are all found', async open => {
  const p = await open(`<select id="s" class="spark-combobox" aria-label="x">${Array.from({ length: 5000 }, (_, i) => `<option>Item ${i}</option>`).join('')}</select>`);
  await ready(p, '#s'); await p.click('.spark-combobox__input');
  eq(await p.$$eval('.spark-combobox__option', n => n.length), 200);
  await p.keyboard.type('4999'); await p.keyboard.press('Enter');
  eq(await p.$eval('#s', n => n.value), 'Item 4999');
});
const file = (name, mimeType, size = 10) => ({ name, mimeType, buffer: Buffer.alloc(size) });
test('upload: files add up, wrong ones are refused, and the field holds the rest', async open => {
  const p = await open('<form><label for="u">Photos</label><input type="file" id="u" name="p" class="spark-upload" multiple accept="image/*,.pdf" data-spark-max-size="1KB" data-spark-max-files="3"></form>');
  await ready(p, '#u');
  await p.evaluate(() => { window.n = 0; window.bad = []; const u = document.getElementById('u'); u.addEventListener('change', () => window.n++); u.addEventListener('spark:reject', e => window.bad.push(...e.detail.files.map(f => f.file.name))); });
  const names = () => p.$eval('#u', n => [...n.files].map(f => f.name));
  await p.setInputFiles('#u', [file('a.png', 'image/png'), file('b.txt', 'text/plain'), file('big.png', 'image/png', 5000)]);
  eq(await names(), ['a.png']); eq(await p.evaluate(() => window.bad), ['b.txt', 'big.png']);
  await p.setInputFiles('#u', [file('c.PDF', 'application/pdf'), file('d.png', 'image/png'), file('e.png', 'image/png')]);
  eq(await names(), ['a.png', 'c.PDF', 'd.png'], 'added to the earlier choice, three at most');
  await p.setInputFiles('#u', [file('x.txt', 'text/plain')]);
  eq(await names(), ['a.png', 'c.PDF', 'd.png']); eq(await p.evaluate(() => window.n), 2, 'no change event when nothing was added');
  await p.click('[aria-label="Remove c.PDF"]');
  eq(await names(), ['a.png', 'd.png']); eq(await texts(p, '.spark-upload__name'), ['a.png', 'd.png']);
  await p.evaluate(() => document.querySelector('form').reset()); await p.waitForFunction(() => !document.querySelector('.spark-upload__file'));
  await p.evaluate(() => Spark.destroy()); eq(await p.$eval('form', n => n.lastElementChild.id), 'u');
});
test('upload: files can be dropped', async open => {
  const p = await open('<input type="file" id="u" class="spark-upload" aria-label="File">');
  await ready(p, '#u');
  const r = await p.evaluate(() => {
    const dt = new DataTransfer(); dt.items.add(new File(['x'], 'one.txt')); dt.items.add(new File(['y'], 'two.txt'));
    const z = document.querySelector('.spark-upload__zone'), fire = t => { const e = new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }); z.dispatchEvent(e); return e.defaultPrevented; };
    fire('dragenter'); const over = z.classList.contains('is-over'), ok = fire('dragover') && fire('drop');
    return [over, ok, z.classList.contains('is-over'), [...document.getElementById('u').files].map(f => f.name)];
  });
  eq(r, [true, true, false, ['one.txt']]);
});
const TOUR = '<button id="go">Tour</button><div id="a" style="margin:50px;width:100px">A</div><div id="gone" style="display:none"></div><div id="b" style="margin-top:2000px;width:100px">B</div><ol id="t" class="spark-tour" data-spark-start="#go" ATTR><li data-spark-target="#a">One</li><li data-spark-target="#gone">Hidden</li><li data-spark-target="#b">Two</li><li>Three</li></ol>';
test('tour: steps, skipped targets, scrolling, focus and events', async open => {
  const p = await open(TOUR.replace('ATTR', ''));
  await ready(p, '#t'); assert(!await p.isVisible('#t'));
  await p.evaluate(() => { window.log = []; for (const k of ['spark:step', 'spark:end']) document.addEventListener(k, e => window.log.push(k === 'spark:end' ? e.detail.done : e.detail.index)); });
  await p.click('#go');
  eq(await p.textContent('.spark-tour__body'), 'One'); eq(await p.textContent('.spark-tour__count'), '1 of 3');
  await p.keyboard.press('Enter');
  eq(await p.textContent('.spark-tour__body'), 'Two');
  await p.waitForFunction(() => { const s = document.querySelector('.spark-tour__spot').getBoundingClientRect(), b = document.getElementById('b').getBoundingClientRect(), c = document.querySelector('.spark-tour__card').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && Math.abs(s.top + 8 - b.top) < 2 && c.top >= 0 && c.bottom <= innerHeight && (c.top >= s.bottom || c.bottom <= s.top); });
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  eq(await p.textContent('.spark-tour__body'), 'Three', 'an arrow does not end the tour');
  await p.keyboard.press('Enter');
  eq(await p.$$eval('.spark-tour__dialog', n => n.length), 0); eq(await p.evaluate(() => document.activeElement.id), 'go');
  await p.click('#go'); await p.keyboard.press('Escape');
  eq(await p.evaluate(() => window.log), [0, 1, 2, true, 0, false]);
  eq(await p.evaluate(() => document.documentElement.getAttribute('style') || ''), '');
});
test('tour: starts by itself once', async open => {
  const p = await open(TOUR.replace('ATTR', 'data-spark-auto data-spark-once="w1"'));
  await p.click('.spark-tour__x');
  await p.reload(); await ready(p, '#t'); await p.waitForTimeout(700);
  eq(await p.$$eval('.spark-tour__dialog', n => n.length), 0);
});
test('many charts at once all start, a few per frame', async open => {
  const p = await open('<span class="spark-chart-spark" data-spark-data="3,5,2"></span> '.repeat(300));
  await p.waitForFunction(() => document.querySelectorAll('.spark-chart-spark[data-spark-ready] svg').length === 300, null, { timeout: 30000 }); // a few per frame, so slow when other tests share the machine
  eq(await p.$$eval('[data-spark-lazy]', n => n.length), 0);
});

/* ------------------------------------------------- print, pause, rtl, axes */
const MOVE = { page: { reducedMotion: 'no-preference' } }, FAR = '<div style="height:3000px"></div>';
test('print: content further down the page is on the paper', async open => {
  const p = await open(`${FAR}<div id="r" class="spark-reveal">Text</div><h2 class="spark-split">Two words</h2><b id="k" class="spark-counter">1200</b>
    <ol class="spark-timeline"><li id="t" class="spark-timeline__item">One</li></ol><div id="f" class="spark-feed"><p>1</p><p>2</p><p>3</p></div>
    <div id="c" class="spark-chart-bar" data-spark-data="3,5"></div><div id="amb" class="spark-ambient"></div>`, MOVE);
  await ready(p, '#r');
  // hiding fades out just after load; Firefox keeps that fade running when print is only emulated (real prints are fine)
  await p.waitForFunction(() => [...document.querySelectorAll('#r, #t')].every(e => getComputedStyle(e).opacity === '0'));
  eq(await p.$$eval('#c svg', n => n.length), 0);
  await p.evaluate(() => dispatchEvent(new Event('beforeprint'))); await p.emulateMedia({ media: 'print' });
  eq(await p.$$eval('#r, #t, .spark-split__p', n => n.map(e => getComputedStyle(e).opacity)), ['1', '1', '1', '1']);
  eq(await p.textContent('#k'), '1,200');
  eq(await texts(p, '#f p'), ['1', '2', '3']);
  eq(await p.$$eval('#c rect.spark-chart__mark', n => n.map(e => getComputedStyle(e).transform)), ['none', 'none']);
  eq(await p.getAttribute('#amb', 'data-spark-lazy'), '', 'a background far down does not start');
  await p.evaluate(() => dispatchEvent(new Event('afterprint')));
  eq(await texts(p, '#f p'), ['1']);
});
test('pause: the button holds repeating movement, remembers it and resumes', async open => {
  const p = await open(`<button id="b" class="spark-pause"></button><button id="own" class="spark-pause">Stop</button><div id="m" class="spark-marquee"><b>One</b></div>
    <div id="f" class="spark-feed" data-spark-interval="500"><p>1</p><p>2</p><p>3</p></div>${FAR}<div id="r" class="spark-reveal">x</div>`, MOVE);
  const state = () => p.$eval('.spark-marquee__track', n => getComputedStyle(n).animationPlayState);
  await p.waitForFunction(() => !document.querySelector('#m.is-paused'));
  await p.click('#b');
  eq(await state(), 'paused'); eq(await p.textContent('#b'), 'Play animations'); eq(await p.getAttribute('#own', 'aria-pressed'), 'true');
  await p.waitForTimeout(600); // a row that is already leaving finishes first
  const shown = await texts(p, '#f p'); await p.waitForTimeout(1200); eq(await texts(p, '#f p'), shown);
  await p.evaluate(() => document.getElementById('r').scrollIntoView()); await p.waitForSelector('#r.is-in'); // entrances still play
  await p.evaluate(() => scrollTo(0, 0));
  await p.reload(); await ready(p, '#b');
  await p.waitForSelector('#m.is-paused', { state: 'attached' });
  await p.click('#b'); eq(await state(), 'running'); eq(await p.textContent('#b'), 'Pause animations');
  await p.waitForFunction(() => document.querySelectorAll('#f p').length > 1);
  eq(await p.evaluate(() => { Spark.destroy(); return document.getElementById('b').innerHTML; }), '');
});
test('pause: hidden with reduced motion', async open => {
  const p = await open('<button id="b" class="spark-pause"></button>'); await ready(p, '#b'); assert(!await p.isVisible('#b'));
});
test('marquee: no empty space on right-to-left pages', async open => {
  const p = await open('<div id="m" class="spark-marquee" data-spark-speed="900"><span style="display:inline-block;width:700px">One</span></div>', { ...MOVE, html: 'dir="rtl"' });
  await ready(p, '#m');
  const gap = await p.evaluate(async () => {
    let worst = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      const m = document.getElementById('m').getBoundingClientRect(), g = [...document.querySelectorAll('.spark-marquee__group')].map(x => x.getBoundingClientRect());
      worst = Math.max(worst, m.right - Math.max(...g.map(x => x.right)), Math.min(...g.map(x => x.left)) - m.left);
    }
    return worst;
  });
  assert(gap <= 1, `${gap}px empty`);
});
const dotX = p => p.$$eval('.spark-chart-line__dot', n => n.map(e => +e.getAttribute('cx')));
test('line: dates are spaced by time, other labels evenly', async open => {
  const L = 'data-spark-data="1,2,3" data-spark-labels="2026-01-01|2026-01-11|2026-04-11"';
  const [a, b, c] = await dotX(await chart(open, 'chart-line', L));
  assert(Math.abs((b - a) / (c - a) - 0.1) < 0.001);
  for (const other of [L + ' data-spark-dates="false"', 'data-spark-data="1,2,3" data-spark-labels="2026-01-01|2026-04-11|2026-01-11"', 'data-spark-data="1,2,3" data-spark-labels="1|2|9"']) {
    const [d, e, f] = await dotX(await chart(open, 'chart-line', other));
    assert(Math.abs((e - d) / (f - d) - 0.5) < 0.001, other);
  }
});
test('line: zoom works on dates', async open => {
  const p = await chart(open, 'chart-line', 'data-spark-zoom data-spark-data="1,2,3,4,5" data-spark-labels="2026-01-01|2026-01-02|2026-01-03|2026-06-01|2026-12-31"');
  const b = await (await p.$('#c svg')).boundingBox();
  await p.mouse.move(b.x + b.width * 0.7, b.y + 100); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.8, b.y + 100, { steps: 4 }); await p.mouse.up();
  eq(await texts(p, '.spark-chart__sr li'), ['2026-06-01 (Series 1): 4', '2026-12-31 (Series 1): 5']);
});
test('axis maximum: longer bars stop at it and keep their value', async open => {
  const p = await chart(open, 'chart-bar', 'data-spark-max="100" data-spark-data="50,100,9000"');
  const h = await p.$$eval('rect.spark-chart__mark', n => n.map(e => Math.round(e.getAttribute('height'))));
  eq(h[1], h[2]); eq(h[0] * 2, h[1]);
  eq(await texts(p, '.spark-chart__sr li'), ['1: 50', '2: 100', '3: 9,000']);
});
test('axis maximum: a line is cut off, without a dot outside', async open => {
  const p = await chart(open, 'chart-line', 'data-spark-max="10" data-spark-data="5,500,6"');
  eq(await p.$$eval('.spark-chart-line__dot', n => n.length), 2);
  eq(await p.$$eval('[clip-path] .spark-chart__draw', n => n.length), 1);
});
test('log axis: equal steps, zero left out, negative values fall back', async open => {
  const p = await chart(open, 'chart-line', 'data-spark-log data-spark-data="1,10,100,0"');
  const y = await p.$$eval('.spark-chart-line__dot', n => n.map(e => +e.getAttribute('cy')));
  eq(y.length, 3); assert(Math.abs((y[0] - y[1]) - (y[1] - y[2])) < 0.01);
  const q = await chart(open, 'chart-bar', 'data-spark-log data-spark-data="10,1000,100000"');
  const h = await q.$$eval('rect.spark-chart__mark', n => n.map(e => +e.getAttribute('height')));
  assert(h[0] > 5 && Math.abs((h[2] - h[1]) - (h[1] - h[0])) < 0.01);
  const r = await chart(open, 'chart-line', 'data-spark-log data-spark-data="-5,10"');
  eq(r.warnings.length, 1); eq(await r.$$eval('.spark-chart-line__dot', n => n.length), 2);
});

/* ------------------------------------------------- effects added after v0.9 */
const cls = (p, sel, c) => p.$eval(sel, (e, c) => e.classList.contains(c), c);
test('mark: one stroke per line of text, redrawn when it wraps, removed on destroy', async open => {
  const p = await open(`<div id="b" style="width:900px;font-size:20px"><span id="m" class="spark-mark">a phrase that is <b>long enough</b> to wrap onto several lines</span></div>`);
  await ready(p, '#m');
  eq(await p.$$eval('#m path', n => n.length), 1);
  await p.$eval('#b', e => { e.style.width = '160px'; });
  await p.waitForFunction(() => document.querySelectorAll('#m path').length > 2);
  eq(await p.$eval('#m', e => { Spark.destroy(e); return e.innerHTML; }), 'a phrase that is <b>long enough</b> to wrap onto several lines');
});
test('mark: draws when scrolled into view, not before', async open => {
  const p = await open(`<div style="height:2000px"></div><span id="m" class="spark-mark">hi</span>`, MOVE);
  await ready(p, '#m'); assert(!await cls(p, '#m', 'is-drawn'));
  await p.$eval('#m', e => e.scrollIntoView({ block: 'center' }));
  await p.waitForSelector('#m.is-drawn');
});
test('charts: spark:highlight dims the other values and survives a redraw', async open => {
  const p = await chart(open, 'chart-bar', 'data-spark-labels="a|b|c" data-spark-data="1,2,3"');
  const dim = () => p.$$eval('#c rect.spark-chart__mark', n => n.map(e => e.classList.contains('is-dim')));
  await p.$eval('#c', e => e.dispatchEvent(new CustomEvent('spark:highlight', { detail: 'b' })));
  eq(await dim(), [true, false, true]);
  await p.$eval('#c', e => Spark.setData(e, { labels: ['a', 'b', 'c'], data: [3, 2, 1] }));
  eq(await dim(), [true, false, true]);
  await p.$eval('#c', e => e.dispatchEvent(new CustomEvent('spark:highlight', { detail: null })));
  eq(await dim(), [false, false, false]);
});
test('linked: focus, click and Escape light the chart; the chart lights the words', async open => {
  const p = await open(`<div id="l" class="spark-linked"><p><span id="a" data-spark-link="A">aa</span> <span id="b" data-spark-link="B">bb</span></p>
    <div id="c" class="spark-chart-bar" data-spark-labels="A|B" data-spark-data="1,2"></div></div>`);
  await ready(p, '#c');
  const dim = () => p.$$eval('#c rect.spark-chart__mark', n => n.map(e => e.classList.contains('is-dim')));
  await p.focus('#a'); eq(await dim(), [false, true]);
  await p.keyboard.press('Enter'); eq(await p.getAttribute('#a', 'aria-pressed'), 'true');
  await p.$eval('#a', e => e.blur()); eq(await dim(), [false, true], 'stays lit after Enter');
  await p.focus('#a'); await p.keyboard.press('Escape'); eq(await dim(), [false, false]);
  await p.$eval('#a', e => e.blur());
  await p.focus('#c svg'); await p.keyboard.press('End');
  assert(await cls(p, '#b', 'is-linked')); assert(!await cls(p, '#a', 'is-linked'));
  eq(await p.$eval('#l', e => { Spark.destroy(e); return document.getElementById('a').hasAttribute('role'); }), false);
});
test('story: the step in view drives the chart, also when the chart starts later', async open => {
  const p = await open(`<div id="s" class="spark-story"><div class="spark-story__stage"><div id="c" class="spark-chart-bar" data-spark-labels="A|B" data-spark-data="1,2"></div></div>
    <div class="spark-story__steps"><div data-spark-data="1,2">one</div><div data-spark-data="5,9" data-spark-focus="B">two</div></div></div><div style="height:1200px"></div>`);
  await ready(p, '#c'); eq(await p.getAttribute('#s', 'data-spark-step'), '1');
  await p.evaluate(() => scrollTo(0, 450));
  await p.waitForSelector('#s[data-spark-step="2"]');
  eq(await texts(p, '#c .spark-chart__sr li'), ['A: 5', 'B: 9']);
  eq(await p.$$eval('#c rect.spark-chart__mark', n => n.map(e => e.classList.contains('is-dim'))), [true, false]);
  eq(await p.$eval('#s', e => { Spark.destroy(e); return document.getElementById('c').dataset.sparkData; }), '1,2');
});
test('story: several pictures show one per step', async open => {
  const p = await open(`<div id="s" class="spark-story"><div class="spark-story__stage"><i>1</i><i>2</i></div><div class="spark-story__steps"><div>one</div><div>two</div></div></div><div style="height:1200px"></div>`);
  await ready(p, '#s'); eq(await texts(p, '#s i.is-active'), ['1']);
  await p.evaluate(() => scrollTo(0, 450)); await p.waitForSelector('#s[data-spark-step="2"]');
  eq(await texts(p, '#s i.is-active'), ['2']);
});
test('glide: rests on the current item and follows focus and changes', async open => {
  const p = await open(`<nav id="g" class="spark-glide" style="display:flex"><a href="#a" aria-current="page">Home</a><a href="#b" style="margin-left:40px">Second item</a></nav>`);
  await ready(p, '#g');
  const over = i => p.$eval('#g', (e, i) => { const a = e.querySelector('.spark-glide__pill').getBoundingClientRect(), b = e.querySelectorAll('a')[i].getBoundingClientRect(); return Math.abs(a.left - b.left) < 1 && Math.abs(a.width - b.width) < 1; }, i);
  assert(await over(0));
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); assert(await over(1), 'follows focus');
  await p.$eval('#g a:last-child', e => e.blur()); assert(await over(0), 'goes home');
  await p.$eval('#g', e => { const [a, b] = e.querySelectorAll('a'); a.removeAttribute('aria-current'); b.setAttribute('aria-current', 'page'); });
  await p.waitForTimeout(50); assert(await over(1), 'follows aria-current');
});
test('theme: switches, remembers and updates every button', async open => {
  const p = await open(`<button id="a" class="spark-theme"></button><button id="b" class="spark-theme">Dark</button>`, { html: 'data-theme="light"' });
  await ready(p, '#b');
  eq(await p.getAttribute('#a', 'aria-label'), 'Dark theme');
  await p.click('#a');
  eq(await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem('spark-theme')]), ['dark', 'dark']);
  await p.waitForSelector('#b[aria-pressed="true"]');
  await p.reload(); await ready(p, '#b');
  eq(await p.evaluate(() => document.documentElement.dataset.theme), 'dark');
});
test('theme: works with view transitions, also when pressed twice quickly', async open => {
  const p = await open(`<button id="a" class="spark-theme" data-spark-duration="100"></button>`, { ...MOVE, html: 'data-theme="light"' });
  await ready(p, '#a');
  await p.$eval('#a', e => { e.click(); e.click(); });
  await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark' && !document.documentElement.classList.contains('spark-theme-on'));
});
test('flap: lands on the phrase; screen readers get plain text', async open => {
  const p = await open(`<h2 id="f" class="spark-flap" data-spark-words="Open 24h!|B" data-spark-speed="20" data-spark-pause="300">Open</h2>`, MOVE);
  await ready(p, '#f');
  const board = () => [...document.querySelectorAll('#f .spark-flap__c')].map(c => [0, 1].map(i => c.children[i].dataset.c).join('')).join('');
  await p.waitForFunction(`(${board})() === 'OOPPEENN  2244HH!!'`);
  eq(await texts(p, '#f .spark-flap__sr'), ['Open 24h!']);
  await p.waitForFunction(`(${board})() === 'BB                '`);
  eq(await p.$eval('#f', e => { Spark.destroy(e); return e.innerHTML; }), 'Open');
});
test('expand: full size once scrolled to, and untouched with reduced motion', async open => {
  const body = `<div style="height:1200px"></div><div id="e" class="spark-expand"><div style="height:400px"></div></div><div style="height:1200px"></div>`;
  const p = await open(body, MOVE); await ready(p, '#e');
  assert((await p.$eval('#e', e => e.style.clipPath)).startsWith('inset('));
  await p.$eval('#e', e => e.scrollIntoView()); await p.waitForFunction(() => document.getElementById('e').style.clipPath === '');
  const q = await open(body); eq(await q.$eval('#e', e => e.style.clipPath), '');
});
const HOLD = `<form id="f"><button id="h" class="spark-hold" data-spark-duration="300" data-spark-done="Gone"><b>Hold</b></button></form><script>window.n = 0; f.addEventListener('submit', e => { e.preventDefault(); n++; });</script>`;
test('hold: a short press does nothing, a full hold submits once', async open => {
  const p = await open(HOLD); await ready(p, '#h');
  await p.click('#h'); await p.waitForTimeout(400); eq(await p.evaluate('n'), 0);
  await p.hover('#h'); await p.mouse.down(); await p.waitForFunction('n === 1'); await p.mouse.up();
  await p.waitForTimeout(50); eq(await p.evaluate('n'), 1); eq(await p.$eval('#h', e => e.innerText.trim()), 'Gone');
  await p.waitForFunction(() => document.querySelector('#h b'));
});
test('hold: Space must be held; two presses work for assistive technology', async open => {
  const p = await open(HOLD); await ready(p, '#h');
  await p.focus('#h'); await p.keyboard.press('Space'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); eq(await p.evaluate('n'), 0);
  await p.keyboard.down('Space'); await p.waitForFunction('n === 1'); await p.keyboard.up('Space'); await p.waitForTimeout(50); eq(await p.evaluate('n'), 1);
  await p.waitForFunction(() => !document.querySelector('#h.is-done'));
  await p.$eval('#h', e => e.click()); eq(await p.evaluate('n'), 1); await p.$eval('#h', e => e.click()); eq(await p.evaluate('n'), 2);
});
const DECK = `<div id="d" class="spark-deck" style="width:300px"><div style="height:120px;background:#ccc"><a id="k" href="#x">link</a></div><div>2</div><div>3</div></div>`;
const top = p => p.$eval('#d', e => [...e.children].filter(c => !c.matches('.spark-deck__live')).findIndex(c => !c.inert));
test('deck: keys, click and swipe change the top card; links still work', async open => {
  const p = await open(DECK, MOVE); await ready(p, '#d');
  await p.focus('#d'); await p.keyboard.press('ArrowRight'); eq(await top(p), 0); await p.waitForFunction(() => document.querySelector('#d').children[0].inert); eq(await top(p), 1);
  await p.keyboard.press('ArrowLeft'); eq(await top(p), 0); await p.waitForTimeout(400);
  await p.click('#k'); eq(await p.evaluate('location.hash'), '#x'); eq(await top(p), 0);
  const b = await p.$eval('#d', e => { const r = e.getBoundingClientRect(); return [r.left, r.top]; });
  const swipe = async dx => { await p.mouse.move(b[0] + 150, b[1] + 70); await p.mouse.down(); await p.mouse.move(b[0] + 150 + dx, b[1] + 70, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(500); };
  await swipe(20); eq(await top(p), 0, 'short drag springs back');
  await swipe(140); eq(await top(p), 1);
});
test('scratch: rubbing opens it, and so does the button', async open => {
  const html = i => `<div id="s${i}" class="spark-scratch" style="width:240px;height:120px">CODE</div>`;
  const p = await open(html(1) + html(2) + `<script>window.done = []; addEventListener('spark:done', e => done.push(e.target.id));</script>`);
  await ready(p, '#s1'); await ready(p, '#s2');
  const b = await (await p.$('#s1')).boundingBox();
  await p.mouse.move(b.x + 5, b.y + 10); await p.mouse.down();
  for (let y = 10; y < 90; y += 25) { await p.mouse.move(b.x + 235, b.y + y, { steps: 4 }); await p.mouse.move(b.x + 5, b.y + y + 12, { steps: 4 }); }
  await p.mouse.up();
  await p.waitForSelector('#s1.is-open'); await p.click('#s2 button'); await p.waitForSelector('#s2.is-open');
  eq(await p.evaluate('done'), ['s1', 's2']);
});
test('ring: letters close the circle at any text length', async open => {
  for (const t of ['Hi · ', 'A much longer text that has to shrink so that it fits around the circle once, more or less · ']) {
    const p = await open(`<div id="r" class="spark-ring" data-spark-text="${t}">x</div>`); await ready(p, '#r');
    const [deg, fs, n] = await p.$eval('#r .spark-ring__text', e => [parseFloat(e.lastChild.style.rotate), parseFloat(e.style.fontSize), e.children.length]);
    assert(deg > 330 && deg < 360 && fs > 5 && fs < 33 && n % t.length === 0, [deg, fs, n].join());
  }
});
test('edge: the blur clears at the end of a scrolling box', async open => {
  const p = await open(`<div id="e" class="spark-edge" data-spark-side="both"><div style="height:100px;overflow:auto"><div style="height:400px">x</div></div></div>`); await ready(p, '#e');
  const clear = () => p.$$eval('#e .spark-edge__blur', n => n.map(e => e.classList.contains('is-clear')));
  eq(await clear(), [true, false]);
  await p.$eval('#e > div', e => { e.scrollTop = 999; });
  await p.waitForFunction(() => !document.querySelector('.spark-edge__blur--y-start').classList.contains('is-clear')); // the scroll event can be late on a busy machine
  eq(await clear(), [false, true]);
});
for (const kind of ['blinds', 'dots', 'slant', 'iris']) test(`reveal: ${kind} ends fully visible without a mask`, async open => {
  const p = await open(`<div id="r" class="spark-reveal" data-spark-reveal="${kind}" style="height:100px;--spark-duration:60ms">x</div>`, MOVE);
  await p.waitForFunction(() => { const e = document.getElementById('r'), c = getComputedStyle(e); return e.classList.contains('is-in') && !e.classList.contains('spark-reveal-pending') && c.opacity === '1' && (c.maskImage || c.webkitMaskImage) === 'none'; });
});
test('marquee: boost speeds up while scrolling and settles', async open => {
  const p = await open(`<div style="position:sticky;top:0" id="m" class="spark-marquee" data-spark-boost="1"><span>aaaa</span></div><div style="height:4000px"></div>`, MOVE); await ready(p, '#m');
  const rate = () => document.querySelector('.spark-marquee__track').getAnimations()[0].playbackRate;
  await p.evaluate(() => { let y = 0; const t = setInterval(() => { scrollTo(0, y += 60); if (y > 1500) clearInterval(t); }, 16); });
  await p.waitForFunction(`(${rate})() > 1.5`); await p.waitForFunction(`(${rate})() === 1`);
});

/* ------------------------------------------------------------- extras add-on */
test('preloader: covers, then lifts and says so; skipped with reduced motion', async open => {
  const html = `<div id="p" class="spark-preloader" data-spark-min="100" data-spark-count="true">Acme</div><p id="t">Text</p><script>window.n = 0; addEventListener('spark:done', () => n++);</script>`;
  const p = await open(html, MOVE); await p.waitForSelector('#p.is-gone', { state: 'attached' }); eq(await p.evaluate('n'), 1);
  const q = await open(html); await ready(q, '#p'); eq(await q.isVisible('#p'), false);
});
test('panels: focus and click open one panel; a first tap does not follow its link', async open => {
  const p = await open(`<div id="g" class="spark-panels" style="width:600px"><a href="#a">A</a><a href="#b">B</a><a href="#c">C</a></div>`); await ready(p, '#g');
  const on = () => p.$$eval('#g > a', n => n.map(e => e.classList.contains('is-active')));
  eq(await on(), [true, false, false]);
  await p.focus('#g > a:nth-child(2)'); eq(await on(), [false, true, false]);
  await p.$eval('#g > a:nth-child(3)', e => e.click()); eq(await on(), [false, false, true]); eq(await p.evaluate('location.hash'), '');
  await p.$eval('#g > a:nth-child(3)', e => e.click()); eq(await p.evaluate('location.hash'), '#c');
});
test('coverflow: starts on the middle card; arrows and clicks move it', async open => {
  const p = await open(`<div id="f" class="spark-coverflow" style="width:600px">${'<div style="height:100px">x</div>'.repeat(5)}</div>`); await ready(p, '#f');
  const at = i => p.waitForFunction(i => [...document.querySelector('#f').children].findIndex(c => c.classList.contains('is-active')) === i, i);
  await at(2); await p.focus('#f'); await p.keyboard.press('ArrowRight'); await at(3);
  await p.$eval('#f > div:nth-child(1)', e => e.click()); await at(0);
});
test('status: loading, then what the page says, then the label again', async open => {
  const p = await open(`<button id="b" class="spark-status" data-spark-reset="150">Save</button>`); await ready(p, '#b');
  await p.click('#b'); assert(await cls(p, '#b', 'is-loading')); eq(await p.getAttribute('#b', 'aria-busy'), 'true');
  await p.$eval('#b', e => e.dispatchEvent(new CustomEvent('spark:status', { detail: 'error' }))); assert(await cls(p, '#b', 'is-error'));
  await p.waitForFunction(() => document.querySelector('#b').className === 'spark-status spark-status--on');
});
test('fly: a copy flies to the target and is removed', async open => {
  const p = await open(`<button id="b" class="spark-fly" data-spark-to="#c" data-spark-duration="200">Add</button><div id="c" style="margin:200px">Cart</div><script>window.n = 0; addEventListener('spark:done', () => n++);</script>`, MOVE); await ready(p, '#b');
  await p.click('#b'); eq(await p.$$eval('.spark-fly__ghost', n => n.length), 1);
  await p.waitForFunction('n === 1'); eq(await p.$$eval('.spark-fly__ghost', n => n.length), 0);
});
test('menu: opens from its button, Escape and links close it, focus returns', async open => {
  const p = await open(`<button id="o" data-spark-open="m">Menu</button><dialog id="m" class="spark-menu"><a href="#x">X</a></dialog>`); await ready(p, '#m');
  await p.click('#o'); eq(await p.$eval('#m', e => e.open), true);
  await p.keyboard.press('Escape'); eq(await p.$eval('#m', e => e.open), false); eq(await p.evaluate('document.activeElement.id'), 'o');
  await p.click('#o'); await p.click('#m a'); eq(await p.$eval('#m', e => e.open), false); eq(await p.evaluate('location.hash'), '#x');
});
test('bgshift: takes the color of the section in view; destroy puts it back', async open => {
  const p = await open(`<div id="s" class="spark-bgshift"><div style="height:900px" data-spark-bg="rgb(255, 0, 0)">a</div><div style="height:900px" data-spark-bg="rgb(0, 0, 255)">b</div></div>`); await ready(p, '#s');
  const bg = c => p.waitForFunction(c => document.querySelector('#s').style.backgroundColor === c, c);
  await bg('rgb(255, 0, 0)'); await p.evaluate(() => scrollTo(0, 1000)); await bg('rgb(0, 0, 255)');
  await p.evaluate(() => Spark.destroy(document)); eq(await p.getAttribute('#s', 'style'), null);
});
test('lean: skews while scrolling and settles back', async open => {
  const p = await open(`<div id="l" class="spark-lean" style="height:300px">x</div>${FAR}`, MOVE); await ready(p, '#l');
  await p.waitForTimeout(200);
  await p.evaluate(() => { let y = 0; const t = setInterval(() => { scrollTo(0, y += 30); if (y > 200) clearInterval(t); }, 16); });
  await p.waitForFunction(() => document.querySelector('#l').style.transform.startsWith('skewY'));
  await p.waitForFunction(() => document.querySelector('#l').style.transform === '');
});
test('aurora and beams: decoration only, gone after destroy', async open => {
  const p = await open(`<div id="a" class="spark-aurora">A</div><div id="b" class="spark-beams" data-spark-count="4">B</div>`); await ready(p, '#a'); await ready(p, '#b');
  eq(await p.$$eval('#b i', n => n.length), 4);
  await p.evaluate(() => Spark.destroy(document)); eq(await p.innerHTML('#a'), 'A'); eq(await p.innerHTML('#b'), 'B');
});
test('fall: tags land inside the box without overlapping', async open => {
  const p = await open(`<div id="f" class="spark-fall" style="width:300px" data-spark-tilt="0">${'<span style="display:inline-block;width:90px;height:30px">tag</span>'.repeat(9)}</div>`, MOVE); await ready(p, '#f');
  await p.waitForSelector('#f.is-dropped'); await p.waitForFunction(() => !document.getAnimations().length);
  eq(await p.$eval('#f', e => { const o = e.getBoundingClientRect(), r = [...e.children].map(c => c.getBoundingClientRect()); return r.every((a, i) => a.left >= o.left - 1 && a.right <= o.right + 1 && a.bottom <= o.bottom + 1 && r.every((b, j) => i === j || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)); }), true);
});
test('fireworks: a canvas while they burst, none with reduced motion', async open => {
  const p = await open(`<button id="b" class="spark-fireworks" data-spark-shots="1">Go</button>`, MOVE); await ready(p, '#b');
  await p.click('#b'); eq(await p.$$eval('.spark-fireworks__canvas', n => n.length), 1);
  await p.waitForFunction(() => !document.querySelector('.spark-fireworks__canvas'), null, { timeout: 20000 });
  const q = await open(`<button id="b" class="spark-fireworks">Go</button>`); await ready(q, '#b'); await q.click('#b'); eq(await q.$$eval('.spark-fireworks__canvas', n => n.length), 0);
});
/* ----------------------------------------------------- docs and playground */
// The docs page starts every demo at once, which takes WebKit in CI longer than the usual 8 s
const site = async (open, file, page) => { const p = await open('', { page }); p.setDefaultTimeout(30000); await p.goto(require('url').pathToFileURL(path.join(root, 'docs', file)).href, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.Spark && document.querySelector('[data-spark-ready]')); return p; };
const pgHtml = p => p.waitForTimeout(400).then(() => p.textContent('#pg-code-html'));
for (const width of [1440, 375]) test(`docs: no sideways scrolling at ${width} px, header text uses its half`, async open => {
  const p = await site(open, 'index.html', { viewport: { width, height: 900 } });
  eq(await p.evaluate(() => { window.scrollTo(9999, 0); return window.scrollX; }), 0);
  assert(await p.$eval('#h-hero', e => e.parentElement.offsetWidth) > 300);
  eq(await p.$$eval('.feature header select, .feature header pre, .feature header input', n => n.length), 0, 'no stray elements from meta text');
});
test('docs: custom build imports point at real files', async open => {
  const p = await site(open, 'index.html');
  const files = (await p.textContent('#pick-esm code')).match(/spark\/\w+\/[\w-]+/g);
  eq(files.filter(f => !fs.existsSync(path.join(root, 'src', f.slice(6) + '.js'))), []);
});
test('playground: lists only effects that fit the base element', async open => {
  const p = await site(open, 'playground.html');
  const shown = () => p.$$eval('#pg-list [data-name]', n => n.filter(e => e.getClientRects().length).map(e => e.dataset.name));
  let l = await shown(); assert(l.includes('ripple') && !l.includes('carousel') && !l.includes('chart-bar'));
  await p.selectOption('#pg-base', 'heading'); l = await shown(); assert(l.includes('split') && !l.includes('border'));
  assert((await p.textContent('#pg-status')).includes('Animated border')); assert(!(await pgHtml(p)).includes('spark-border'));
  await p.selectOption('#pg-base', 'chart'); l = await shown(); assert(l.includes('chart-pie') && l.every(n => /^(chart|diagram|viz)-/.test(n)));
  await p.selectOption('#pg-base', 'own'); eq((await shown()).length, await p.$$eval('#pg-list [data-name]', n => n.length));
});
test('playground: color pickers reach the element, the HTML and the share link', async open => {
  const p = await site(open, 'playground.html');
  const pick = (sel, v) => p.$eval(sel, (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  eq(await p.$('#pg-v-border-spark-border-color'), null, 'the spinning border has no single color');
  await pick('[aria-label="data-spark-colors color 1"]', '#ff0000');
  assert(/data-spark-colors="#ff0000\|#\w{6}\|#\w{6}\|#ff0000"/.test(await pgHtml(p)));
  assert((await p.$eval('#pg-stage button', e => e.style.getPropertyValue('--spark-border-colors'))).startsWith('#ff0000'));
  await p.selectOption('#pg-c-border', 'spark-border-trace'); await pick('[aria-label="--spark-border-color color"]', '#00ff00');
  const html = await pgHtml(p); assert(html.includes('--spark-border-color: #00ff00') && !html.includes('data-spark-colors'));
  const url = await p.inputValue('#pg-share'); await p.goto('about:blank'); await p.goto(url); eq(await pgHtml(p), html);
});
test('playground: chart colors can be changed', async open => {
  const p = await site(open, 'playground.html');
  await p.selectOption('#pg-base', 'chart'); await p.check('#pg-f-chart-pie');
  await p.$eval('[aria-label="data-spark-colors color 2"]', e => { e.value = '#123456'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await pgHtml(p); await p.waitForFunction(() => document.querySelector('#pg-stage svg') && document.querySelector('#pg-stage svg').outerHTML.includes('#123456')); eq(await p.textContent('#pg-status'), '');
});
/* -------------------------------------------------------------------- run */
(async () => {
  const browsers = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium'];
  const picked = tests.filter(t => !process.env.ONLY || t.name.includes(process.env.ONLY));
  let failed = 0;
  for (const name of browsers) {
    const launch = () => playwright[name].launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {});
    const queue = picked.slice(), bad = [];
    // Firefox needs a browser per worker: pages of one browser get each other's mouse moves and clicks. The others share one, which is lighter
    const shared = name === 'firefox' ? null : await launch();
    await Promise.all(Array.from({ length: 6 }, async () => {
      const browser = shared || await launch();
      while (queue.length) {
        const t = queue.shift(), pages = [], open = opener(browser);
        try { await t.fn(async (...a) => { const p = await open(...a); pages.push(p); return p; }, name); }
        catch (e) { bad.push(`${t.name}\n      ${String(e.message).split('\n').slice(0, 14).join('\n      ')}`); }
        await Promise.all(pages.map(p => p.close()));
      }
      if (!shared) await browser.close();
    }));
    if (shared) await shared.close();
    failed += bad.length;
    console.log(`${bad.length ? '✗' : '✓'} ${name}: ${picked.length - bad.length}/${picked.length} behaviour tests pass`);
    bad.forEach(b => console.error('  ✗ ' + b));
  }
  process.exit(failed ? 1 : 0);
})();
