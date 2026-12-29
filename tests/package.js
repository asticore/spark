// npm package test: packs Spark the way npm publish would, then uses it from a small app.
//   1. every entry point in package.json "exports" imports in Node (server rendering)
//   2. the shipped types compile
//   3. a bundled React app has one Spark registry, and effects start in components that mount late
// Usage: node tests/package.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');
const esbuild = require('esbuild');
const playwright = require('playwright');

const root = path.join(__dirname, '..');
const pkg = require('../package.json');
const app = path.join(root, 'tests', '.pkg'); // inside the repository, so react & co resolve from its node_modules
const run = (cmd, args) => { try { return execFileSync(cmd, args, { cwd: app, encoding: 'utf8', stdio: 'pipe' }); } catch (e) { throw new Error(`${cmd} ${args.join(' ')}\n${e.stdout}${e.stderr}`); } };
const write = (f, s) => fs.writeFileSync(path.join(app, f), s);

(async () => {
  fs.rmSync(app, { recursive: true, force: true });
  const dest = path.join(app, 'node_modules', '@asticore', 'spark');
  fs.mkdirSync(dest, { recursive: true });
  const tgz = path.join(app, JSON.parse(run('npm', ['pack', root, '--json', '--ignore-scripts']))[0].filename);
  run('tar', ['-xzf', tgz, '-C', dest, '--strip-components=1']);
  write('package.json', '{ "private": true, "type": "module" }');

  /* 1. server-side import of every JavaScript entry, and every other target exists */
  const js = [], sample = { './features/*': 'tilt', './charts/*': 'chart-line', './ui/*': 'table', './extras/*': 'panels' };
  for (const [key, v] of Object.entries(pkg.exports)) {
    const file = typeof v === 'string' ? v : v.default, name = sample[key];
    if (key.includes('*') && !name) continue;
    for (const f of [file, v.types].filter(Boolean)) assert(fs.existsSync(path.join(dest, f.replace('*', name))), `${key} -> ${f} is not in the package`);
    if (v.types) js.push(pkg.name + key.slice(1).replace('*', name));
  }
  write('ssr.mjs', `for (const id of ${JSON.stringify(js)}) await import(id).catch(e => { console.log(id + ': ' + e.message); });
const all = await import('${pkg.name}/all'), core = await import('${pkg.name}/core');
if (all.default !== core.default) console.log('two registries');
if (all.default.version !== '${pkg.version}') console.log('wrong version ' + all.default.version);`);
  const ssr = execFileSync(process.execPath, ['ssr.mjs'], { cwd: app, encoding: 'utf8' });
  assert.strictEqual(ssr, '', 'server-side import failed:\n' + ssr);
  console.log(`✓ ${js.length} entry points import in Node ${process.version}`);

  /* 2. types */
  write('types.tsx', `import Spark, { type ChartData, type Feature } from '${pkg.name}';
import { define, init, onVisible, type SparkApi } from '${pkg.name}/core';
import tilt from '${pkg.name}/features/tilt';
import line from '${pkg.name}/charts/chart-line';
import '${pkg.name}/charts'; import '${pkg.name}/diagrams'; import '${pkg.name}/viz'; import '${pkg.name}/ui'; import '${pkg.name}/extras';
import { useSpark } from '${pkg.name}/react';
import { vSpark } from '${pkg.name}/vue';
import { spark } from '${pkg.name}/svelte';
import { useRef } from 'react';
const mine: Feature = { name: 'mine', selector: '.mine', defaults: { max: 1 }, init(el, o) { return onVisible(el, v => void v); } };
define(tilt, line, mine); init();
const api: SparkApi = Spark.setData('#c', { labels: ['a'], series: [{ name: 'x', data: [1, null] }] } satisfies ChartData);
window.SparkConfig = { observe: true, extend(s) { s.add('format', 'x', (v: number) => String(v)); } };
export function C() { const r = useRef<HTMLDivElement>(null); useSpark(r, [api]); void [vSpark, spark]; return null; }
// @ts-expect-error init takes a node, not a number
Spark.init(5);
`);
  for (const [module, moduleResolution] of [['esnext', 'bundler'], ['nodenext', 'nodenext']])
    run(process.execPath, [require.resolve('typescript/lib/tsc.js'), 'types.tsx', '--noEmit', '--strict', '--jsx', 'react-jsx', '--target', 'es2022', '--module', module, '--moduleResolution', moduleResolution]);
  console.log('✓ types compile (bundler and nodenext)');

  /* 3. React app */
  write('app.jsx', `import { useRef, useState } from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom';
import Spark from '${pkg.name}'; import '${pkg.name}/charts'; import core from '${pkg.name}/core'; import { useSpark } from '${pkg.name}/react';
function Late() { const r = useRef(null); useSpark(r, []); return <div ref={r}><button id="late" className="spark-ripple">x</button><div id="chart" className="spark-chart-bar" data-spark-data="1,2" /></div>; }
function App() { const [on, set] = useState(false); window.toggle = v => flushSync(() => set(v)); return on ? <Late /> : null; }
createRoot(document.getElementById('root')).render(<App />);
window.same = core === Spark && window.Spark === Spark; window.isUp = el => Spark.isMounted(el, 'ripple');`);
  const js1 = (await esbuild.build({ entryPoints: [path.join(app, 'app.jsx')], bundle: true, write: false, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } })).outputFiles[0].text;
  const browser = await playwright.chromium.launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {});
  try {
    const p = await browser.newPage(), errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.setContent('<div id="root"></div>');
    await p.addScriptTag({ content: js1 });
    await p.waitForFunction(() => window.toggle);
    await p.evaluate(() => toggle(true));
    await p.waitForSelector('#late[data-spark-ready]', { timeout: 5000 });
    await p.waitForSelector('#chart[data-spark-ready]', { timeout: 5000 });
    assert.strictEqual(await p.evaluate(() => same), true, 'the helper and the bundle must share one Spark');
    assert.strictEqual(await p.evaluate(() => { const el = document.getElementById('late'); toggle(false); return isUp(el); }), false, 'unmount cleans up');
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); }
  console.log('✓ React app: one registry, late components start and clean up');
  fs.rmSync(app, { recursive: true, force: true });
})().catch(e => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
