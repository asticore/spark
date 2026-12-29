#!/usr/bin/env node
/* Spark build. Runtime has zero dependencies; esbuild is used only to bundle/minify.
   Three bundles, so pages only download what they use:
     spark.min.js / .css          core + effects            (window.Spark, auto-boots)
     spark-extras.min.js / .css   show pieces add-on  (needs spark.min.js on the page, any order)
     spark-charts.min.js / .css   chart add-on              (needs spark.min.js on the page, any order)
     spark.all.min.js / .css      core + effects + charts   (one file)
   Plus readable (non-.min) versions, ES modules (spark.esm.js, spark.all.esm.js) and
   dist/sizes.json (gzip bytes per feature) used by the docs.
   Usage:
     node build.js                               full build -> dist/
     node build.js --only=reveal,chart-bar       custom single bundle -> dist/custom/spark.min.js
     node build.js --exclude=cursor,popup        custom single bundle
     node build.js --only=reveal --out=public/js  choose output folder */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const esbuild = require('esbuild');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const pkg = require('./package.json');
const BUDGET = { // gzip bytes
  'spark.min.js': 70 * 1024, 'spark.min.css': 16 * 1024,
  'spark-ui.min.js': 24 * 1024, 'spark-ui.min.css': 8 * 1024,
  'spark-extras.min.js': 10 * 1024, 'spark-extras.min.css': 4 * 1024,
  'spark-charts.min.js': 45 * 1024, 'spark-charts.min.css': 5 * 1024,
  'spark-diagrams.min.js': 34 * 1024, 'spark-diagrams.min.css': 7 * 1024,
  'spark-viz.min.js': 33 * 1024, 'spark-viz.min.css': 4 * 1024,
};

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const [k, v = ''] = a.replace(/^--/, '').split('=');
  return [k, v];
}));
const list = v => (v ? v.split(',').map(s => s.trim()).filter(Boolean) : null);
const only = list(args.only);
const exclude = list(args.exclude);
const custom = !!(only || exclude);
const OUT = path.resolve(ROOT, args.out || (custom ? 'dist/custom' : 'dist'));

const scanDir = dir => fs.readdirSync(path.join(SRC, dir))
  .filter(f => /^[a-z][\w-]*\.js$/.test(f) && !f.endsWith('.meta.js'))
  .map(f => ({ name: f.slice(0, -3), dir })).sort((a, b) => a.name.localeCompare(b.name));
const EFFECTS = scanDir('features');
// ui/* = data widgets (table, rating, combobox, upload, calendar, steps, timeline, tour, lottie) in their own add-on
const UI = scanDir('ui');
// extras/* = show pieces (loading screen, cover flow, fireworks, …) in their own add-on
const EXTRAS = scanDir('extras');
const CHART_DIR = scanDir('charts');
// diagram-* ship as their own add-on so chart-only pages don't download them
const CHARTS = CHART_DIR.filter(f => !f.name.startsWith('diagram-') && !f.name.startsWith('viz-'));
// viz-* = advanced d3-style visualisations (network, chord, map, …) in their own add-on
const VIZ = CHART_DIR.filter(f => f.name.startsWith('viz-'));
const DIAGRAMS = CHART_DIR.filter(f => f.name.startsWith('diagram-'));
const ALL = [...EFFECTS, ...UI, ...EXTRAS, ...CHARTS, ...DIAGRAMS, ...VIZ];
const unknown = [...(only || []), ...(exclude || [])].filter(n => !ALL.some(f => f.name === n));
if (unknown.length) { console.error(`Unknown feature(s): ${unknown.join(', ')}\nAvailable: ${ALL.map(f => f.name).join(', ')}`); process.exit(1); }
const pick = fs0 => fs0.filter(f => (!only || only.includes(f.name)) && (!exclude || !exclude.includes(f.name)));

const gz = s => zlib.gzipSync(s, { level: 9 }).length;
const kb = n => (n / 1024).toFixed(1) + ' KB';
const ident = f => 'f_' + f.name.replace(/-/g, '_');
const TARGET = ['es2019', 'chrome90', 'firefox88', 'safari14'];

/* Entry for a standalone bundle (includes core). */
const entry = (feats, boot = true) => [
  `import api, { define, autoBoot } from './core.js';`,
  ...feats.map(f => `import ${ident(f)} from './${f.dir}/${f.name}.js';`),
  feats.length ? `define(${feats.map(ident).join(', ')});` : '',
  feats.some(f => f.dir === 'charts') ? `import * as chartKit from './charts/_lib.js'; api.charts = chartKit;` : '',
  `if (typeof window !== 'undefined') window.Spark = api;`,
  boot ? `autoBoot();` : '',
  `export default api;`,
].join('\n');

/* Entry for an add-on bundle: core is NOT included. Features import '../core.js',
   which the plugin below maps to thin wrappers around the page's window.Spark. */
const addonEntry = (feats, kit = true) => [
  ...feats.map(f => `import ${ident(f)} from './${f.dir}/${f.name}.js';`),
  kit ? `import * as chartKit from './charts/_lib.js';` : '',
  `const defs = [${feats.map(ident).join(', ')}];`,
  kit ? `if (window.Spark) window.Spark.charts = chartKit; else window.SparkChartKit = chartKit;` : '',
  `if (window.Spark) window.Spark.define(defs);`,
  `else (window.SparkPending = window.SparkPending || []).push(...defs);`,
].join('\n');
const CORE_API = ['define', 'init', 'destroy', 'refresh', 'observe', 'disconnect', 'options', 'isMounted', 'features', 'add', 'get', 'list', 'phrase', 'setData', 'parseCSV', 'chartSource',
  'motionOK', 'finePointer', 'cssVar', 'themeColor', 'on', 'rafThrottle', 'onVisible', 'onScroll', 'onLoop', 'pause'];
const useHostCore = {
  name: 'spark-host-core',
  setup(b) {
    b.onResolve({ filter: /(^|\/)core\.js$/ }, () => ({ path: 'spark-core', namespace: 'spark-host' }));
    b.onLoad({ filter: /.*/, namespace: 'spark-host' }, () => ({
      contents: CORE_API.map(n => `export const ${n} = (...a) => window.Spark.${n}(...a);`).join('\n') + '\nexport default window.Spark;',
      loader: 'js',
    }));
  },
};

/* Per-chart files: './_lib.js' resolves to the page's shared chart toolkit (features/_chartkit.min.js),
   loaded once by the auto-loader before the first chart file. */
const KIT_EXPORTS = [...fs.readFileSync(path.join(SRC, 'charts', '_lib.js'), 'utf8')
  .matchAll(/^export (?:function|const) (\w+)|^export \{ (?:\w+ as )?(\w+) \}/gm)].map(m => m[1] || m[2]);
const useHostKit = {
  name: 'spark-host-kit',
  setup(b) {
    b.onResolve({ filter: /(^|\/)_lib\.js$/ }, () => ({ path: 'spark-kit', namespace: 'spark-kit' }));
    b.onLoad({ filter: /.*/, namespace: 'spark-kit' }, () => ({
      contents: 'const K = window.SparkChartKit;\n' + KIT_EXPORTS.map(n => `export const ${n} = K.${n};`).join('\n'),
      loader: 'js',
    }));
  },
};
/* dist/phrases.json: every built-in label, as a template for translators. Read from the phrase('…') calls and the label defaults. */
const phrases = () => {
  const out = new Set();
  for (const f of ALL.concat({ dir: 'charts', name: '_lib' })) {
    const src = fs.readFileSync(path.join(SRC, f.dir, f.name + '.js'), 'utf8');
    for (const [, first] of src.matchAll(/\bphrase\((?!labels)((?:[^(),'`]|'[^']*')*)/g)) for (const [, s] of first.replace(/=== '[^']*'/g, '').matchAll(/'([^']+)'/g)) out.add(s);
    const defs = (src.match(/^  defaults: \{[\s\S]*?\},$/m) || [''])[0];
    if (/\bphrase\((o\.|labels|x\)|i === n)/.test(src)) for (const [, s] of defs.matchAll(/'([A-Z][^']*)'/g)) if (!/^(TB|LR)$/.test(s)) out.add(s);
  }
  ['day', 'hour', 'minute', 'second', 'item'].forEach(n => out.add(`{0} ${n}`).add(`{0} ${n}s`)); // countdown, layout
  return Object.fromEntries([...out].sort().map(s => [s, s]));
};
const FILE_BUDGET = 8 * 1024; // gzip bytes per individual feature file (what pages actually download)
const fileLimit = f => (f.includes('_chartkit') ? 9.25 * 1024 : FILE_BUDGET); // the toolkit is one shared file, fetched once for all charts

const bundle = (contents, { format = 'iife', minify = true, plugins = [] } = {}) => esbuild.build({
  stdin: { contents, resolveDir: SRC, sourcefile: 'spark-entry.js', loader: 'js' },
  bundle: true, write: false, format, minify, target: TARGET, plugins, legalComments: 'none',
}).then(r => r.outputFiles[0].text);

const cssOf = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '');
const cssFor = feats => feats.map(f => cssOf(path.join(SRC, f.dir, f.name + '.css'))).filter(Boolean);
// `@layer shine, spark;` pins spark above Shine whatever order the stylesheets load in.
const wrapCss = (banner, parts) => `${banner}@layer shine, spark;\n@layer spark {\n${parts.join('\n\n')}\n}\n`;
const minCss = css => esbuild.transformSync(css, { loader: 'css', minify: true, target: ['chrome90', 'firefox88', 'safari14'] }).code;

const BASE_CSS = cssOf(path.join(SRC, 'css', 'base.css'));
const CHART_CSS = cssOf(path.join(SRC, 'charts', '_lib.css'));
const banner = (what, feats) => `/*! Spark${what} v${pkg.version} | MIT | https://github.com/asticore/spark${custom ? ` | ${feats.map(f => f.name).join(',')}` : ''} */\n`;

/* npm entry modules (src/entry/*.js) and src/version.js, committed. They import the same src/core.js as the
   per-feature imports and the React/Vue/Svelte helpers, so a bundled app has one Spark registry. */
const npmEntry = feats => [
  '// Generated by build.js: do not edit.',
  `import api, { define, autoBoot } from '../core.js';`,
  ...feats.map(f => `import ${ident(f)} from '../${f.dir}/${f.name}.js';`),
  ...(feats.some(f => f.dir === 'charts') ? [`import * as chartKit from '../charts/_lib.js';`, '', 'api.charts = chartKit;'] : ['']),
  `define(${feats.map(ident).join(', ')});`,
  `if (typeof window !== 'undefined') window.Spark = api;`,
  'autoBoot();',
  'export default api;',
  '',
].join('\n');
if (!custom) {
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(SRC, f)), { recursive: true }); fs.writeFileSync(path.join(SRC, f), s); };
  put('version.js', `// Generated by build.js from package.json: do not edit.\nexport const version = '${pkg.version}';\n`);
  for (const [n, feats] of Object.entries({ effects: EFFECTS, ui: UI, extras: EXTRAS, charts: CHARTS, diagrams: DIAGRAMS, viz: VIZ, all: ALL })) put(`entry/${n}.js`, npmEntry(feats));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const written = {};
  const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); written[f] = s; };

  if (custom) {
    const feats = pick(ALL);
    const hasCharts = feats.some(f => f.dir === 'charts');
    const b = banner('', feats);
    write('spark.js', b + await bundle(entry(feats), { minify: false }));
    write('spark.min.js', b + await bundle(entry(feats)));
    write('spark.esm.js', b + await bundle(entry(feats), { format: 'esm' }));
    const css = wrapCss(b, [BASE_CSS, ...(hasCharts ? [CHART_CSS] : []), ...cssFor(feats)]);
    write('spark.css', css);
    write('spark.min.css', b + minCss(css));
  } else {
    // effects
    const bE = banner('', EFFECTS);
    write('spark.js', bE + await bundle(entry(EFFECTS), { minify: false }));
    write('spark.min.js', bE + await bundle(entry(EFFECTS)));
    write('spark.esm.js', bE + await bundle(entry(EFFECTS), { format: 'esm' }));
    const cssE = wrapCss(bE, [BASE_CSS, ...cssFor(EFFECTS)]);
    write('spark.css', cssE);
    write('spark.min.css', bE + minCss(cssE));
    // charts add-on
    const bC = banner(' Charts', CHARTS);
    write('spark-charts.js', bC + await bundle(addonEntry(CHARTS), { minify: false, plugins: [useHostCore] }));
    write('spark-charts.min.js', bC + await bundle(addonEntry(CHARTS), { plugins: [useHostCore] }));
    const cssC = wrapCss(bC, [CHART_CSS, ...cssFor(CHARTS)]);
    write('spark-charts.css', cssC);
    write('spark-charts.min.css', bC + minCss(cssC));
    // diagrams add-on (tree, flow, sequence, cycle, fishbone)
    const bD = banner(' Diagrams', DIAGRAMS);
    write('spark-diagrams.js', bD + await bundle(addonEntry(DIAGRAMS), { minify: false, plugins: [useHostCore] }));
    write('spark-diagrams.min.js', bD + await bundle(addonEntry(DIAGRAMS), { plugins: [useHostCore] }));
    const cssD = wrapCss(bD, [CHART_CSS, ...cssFor(DIAGRAMS)]);
    write('spark-diagrams.css', cssD);
    write('spark-diagrams.min.css', bD + minCss(cssD));
    if (VIZ.length) {
      const bV = banner(' Viz', VIZ);
      write('spark-viz.js', bV + await bundle(addonEntry(VIZ), { minify: false, plugins: [useHostCore] }));
      write('spark-viz.min.js', bV + await bundle(addonEntry(VIZ), { plugins: [useHostCore] }));
      const cssV = wrapCss(bV, [CHART_CSS, ...cssFor(VIZ)]);
      write('spark-viz.css', cssV);
      write('spark-viz.min.css', bV + minCss(cssV));
    }
    // ui add-on (table, rating, combobox, upload, calendar, steps, timeline, tour, lottie)
    const bU = banner(' UI', UI);
    write('spark-ui.js', bU + await bundle(addonEntry(UI, false), { minify: false, plugins: [useHostCore] }));
    write('spark-ui.min.js', bU + await bundle(addonEntry(UI, false), { plugins: [useHostCore] }));
    const cssU = wrapCss(bU, cssFor(UI));
    write('spark-ui.css', cssU);
    write('spark-ui.min.css', bU + minCss(cssU));
    // extras add-on (show pieces)
    const bX = banner(' Extras', EXTRAS);
    write('spark-extras.js', bX + await bundle(addonEntry(EXTRAS, false), { minify: false, plugins: [useHostCore] }));
    write('spark-extras.min.js', bX + await bundle(addonEntry(EXTRAS, false), { plugins: [useHostCore] }));
    const cssX = wrapCss(bX, cssFor(EXTRAS));
    write('spark-extras.css', cssX);
    write('spark-extras.min.css', bX + minCss(cssX));
    // core only + auto-loader (plain pages: load just the feature files the page uses)
    const bK = banner(' core', []);
    write('spark.core.min.js', bK + await bundle(entry([])));
    write('spark.core.min.css', bK + minCss(wrapCss(bK, [BASE_CSS])));
    const manifest = {
      effects: Object.fromEntries([...EFFECTS, ...UI, ...EXTRAS, ...CHARTS, ...DIAGRAMS, ...VIZ].map(f => {
        const sel = (fs.readFileSync(path.join(SRC, f.dir, f.name + '.js'), 'utf8').match(/selector:\s*(['"`])([\s\S]*?)\1/) || [])[2] || `.spark-${f.name}`;
        // Also match every documented class (CSS-only ones like spark-bounce spark-hover), so their CSS loads too.
        const metaFile = path.join(SRC, f.dir, f.name + '.meta.js');
        const extra = fs.existsSync(metaFile) ? (require(metaFile).classes || [])
          .map(c => String(Array.isArray(c) ? c[0] : c.name || '').trim()).filter(c => /^spark-[\w-]+$/.test(c)).map(c => '.' + c) : [];
        // plus every top-level spark-* class the feature's CSS styles (not injected __parts or -pending states)
        for (const m of cssOf(path.join(SRC, f.dir, f.name + '.css')).matchAll(/\.(spark-[a-z0-9-]+)(?![\w-])/g))
          if (!m[1].includes('__') && !/-(pending|on|active)$/.test(m[1]) && m[1] !== 'spark-chart') extra.push('.' + m[1]);
        return [f.name, [[...new Set([...sel.split(',').map(x => x.trim()), ...extra])].join(','), !!cssOf(path.join(SRC, f.dir, f.name + '.css')), f.dir === 'charts' ? 1 : 0]];
      })),
    };
    const autoEntry = `import api, { autoBoot } from './core.js';\nimport { autoload } from './loader.js';\nwindow.Spark = api;\nautoload(api, ${JSON.stringify(manifest)});\nautoBoot();\nexport default api;`;
    write('spark.auto.min.js', banner(' auto-loader', []) + await bundle(autoEntry));
    // one file per feature, for <script> tags or the auto-loader (registers into window.Spark).
    // Charts, diagrams and viz share the chart toolkit file instead of each bundling it.
    const bK2 = banner(' chart toolkit', []);
    write('features/_chartkit.min.js', bK2 + await bundle(`import * as kit from './charts/_lib.js';\nwindow.SparkChartKit = kit;\nif (window.Spark) window.Spark.charts = kit;`, { plugins: [useHostCore] }));
    write('features/_chartkit.min.css', bK2 + minCss(wrapCss(bK2, [CHART_CSS])));
    for (const f of ALL) {
      const b = banner(` ${f.name}`, []);
      const kit = f.dir === 'charts';
      write(`features/${f.name}.min.js`, b + await bundle(addonEntry([f], false), { plugins: kit ? [useHostCore, useHostKit] : [useHostCore] }));
      const c = cssOf(path.join(SRC, f.dir, f.name + '.css'));
      if (c) write(`features/${f.name}.min.css`, b + minCss(wrapCss(b, [c])));
    }
    write('phrases.json', JSON.stringify(phrases(), null, 2) + '\n');
    // everything
    const bA = banner(' (all)', ALL);
    write('spark.all.min.js', bA + await bundle(entry(ALL)));
    write('spark.all.esm.js', bA + await bundle(entry(ALL), { format: 'esm' }));
    write('spark.all.min.css', bA + minCss(wrapCss(bA, [BASE_CSS, CHART_CSS, ...cssFor(ALL)])));

    // per-feature sizes (JS on top of core; charts include their share of the chart toolkit once)
    const core = gz(await bundle(entry([])));
    const chartLib = gz(await bundle(`import { chart } from './charts/_lib.js'; window.x = chart;`)) + gz(minCss(CHART_CSS));
    const sizes = {
      version: pkg.version, core, chartLib,
      bundles: Object.fromEntries(Object.entries(written).filter(([f]) => f.includes('.min.') && !f.startsWith('features/')).map(([f, s]) => [f, gz(s)])),
      features: {},
    };
    for (const f of ALL) {
      let js;
      if (f.dir === 'charts') js = Math.max(0, gz(await bundle(addonEntry([f]), { plugins: [useHostCore] })) - (chartLib - gz(minCss(CHART_CSS))));
      else js = Math.max(0, gz(await bundle(entry([f]))) - core);
      const c = cssOf(path.join(SRC, f.dir, f.name + '.css'));
      sizes.features[f.name] = { js, css: c ? gz(minCss(c)) : 0, kind: f.dir === 'charts' ? 'chart' : 'effect' };
    }
    write('sizes.json', JSON.stringify(sizes, null, 2) + '\n');
  }

  const feats = custom ? pick(ALL) : ALL;
  console.log(`Spark v${pkg.version}  ${feats.length} feature(s)  -> ${path.relative(ROOT, OUT) || '.'}`);
  let over = false;
  for (const [f, s] of Object.entries(written)) {
    if (f.startsWith('features/') && f.endsWith('.js') && gz(s) > fileLimit(f)) { console.error(`  ${f} ${kb(gz(s))} gzip is over the per-file budget of ${kb(fileLimit(f))}`); over = true; }
    if (!f.includes('.min.') || f.startsWith('features/')) continue;
    const z = gz(s);
    const limit = !custom && BUDGET[f];
    console.log(`  ${f.padEnd(22)} ${kb(s.length).padStart(8)}  ${kb(z).padStart(8)} gzip${limit ? `  (budget ${kb(limit)})` : ''}`);
    if (limit && z > limit) { console.error(`  ^ over budget`); over = true; }
  }
  if (over) process.exit(1);
})().catch(err => { console.error(err.message || err); process.exit(1); });
