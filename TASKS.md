# Spark tasks

Open work, roughly in priority order. Tick items off (`- [x]`) as they land, and add new ones at the bottom of their section.

## 1. Quality and verification

- [x] **Code review of everything added since the last review pass** (about 60 files across effects, charts, diagrams, visualisations and the `src/ui` widgets; ~45 bugs fixed, December 2026).
- [x] **Intermittent smoke-test page error** `undefined is not iterable`: came from `shape.js` loop mode (negative first-frame time). Fixed.
- [x] Untested paths checked: `diagram-tree` resize, `diagram-sequence` reduced motion and `spark:data`, `chart-*` XSS probes, reel/kinetic off-screen pausing, gyro listener lifecycle (synthetic events).
- [ ] **Security: `ui/lottie`** loads `@lottiefiles/dotlottie-web@0` unpinned from jsDelivr, and `data-spark-lib` imports any module URL named in the markup. In a CMS where editors may not add scripts, that is a script-injection route. Pin the version and restrict or remove `data-spark-lib`. Lottie playback is also untested (CDN host blocked in the sandbox).
- [ ] tilt/mouse `gyro` on a real iPhone/Android; also handle landscape (`screen.orientation`), axes are wrong when rotated.
- [ ] Group legends for `viz-network`, `viz-arc`, `viz-pack` (`legend: true` renders no keys; they have no series). New feature, not a bug.
- [ ] `viz-network` (default) and `viz-map` (opt-in) wheel zoom call `preventDefault`, trapping page scroll over the chart. Require ctrl/cmd + wheel or a focus click.
- [ ] `media`: hover mode never plays on touch devices; cleanup does not pause videos it started.
- [ ] `transition` native mode injects `@view-transition` at JS time, possibly too late for the next page; test cross-document transitions in a real browser.
- [ ] `dim.css` sets `transition-property` on all children, clobbering their own transitions.
- [ ] `layout` watches descendant `class`/`style` changes, so effects animating inside items re-run the FLIP measurement.
- [ ] Reduced-motion `ascii` video still plays hidden behind the static art.
- [ ] `diagram-flow` animated flow dots (SMIL) keep running off-screen.
- [ ] `Math.max(...values)` spreads remain in line/bar charts (stack limit near ~100k points).

## 2. Docs and release

- [x] **README: document the `src/ui` data-widget add-on** (table, rating, calendar, steps, timeline, lottie) and how the auto-loader picks it up.
- [x] **Docs group order:** add `Data` and `Media` to `GROUPS` in `docs.js` (they currently sort last).
- [ ] **Repository About panel** still describes Effix: update description, website (`https://asticore.github.io/spark/docs/`) and topics.
- [ ] **Make the repository public** so search engines, GitHub topics and jsDelivr CDN links work.
- [ ] **Publish to npm as `@asticore/spark`.** Needs an npm token: add an `NPM_TOKEN` repository secret and a publish step, or run `npm publish --access public` by hand. Until then the README's `npm i` instructions don't work.
- [x] Check every docs example and the playground after the Effix → Spark rename (spot-check in a browser, light and dark).

## 3. Known limitations to fix

- [x] `diagram-flow`: edges that loop back now detour around the nodes they would cross.
- [ ] `diagram-flow`: `data-spark-layout="auto"` ignores nodes inside groups (they need manual `data-spark-cell`).
- [ ] `chart-venn`: 3-set centre overlap is approximate.
- [x] `toast`: `spark:toast` works without a template (with the auto-loader, call `Spark.load('toast')` first on a page with no toast markup).
- [x] `popout` no longer overrides Shine's card transitions.
- [ ] `audio`: no visual for cross-origin media without CORS, or before a user gesture (browser rules); document clearly in its docs box.
- [ ] Charts redraw instantly on `spark:data`; add animated transitions between datasets (tween bars, lines, arcs).
- [ ] Zoom/pan exists only on `viz-network` and `viz-map`; consider an optional brush/zoom for line, scatter and candlestick.

## 4. Candidates not built yet

- [ ] d3 gallery types skipped: hexbin map, cartogram, contour/density map, Voronoi, hierarchical edge bundling.
- [ ] Diagram types skipped (from diagram-design): Wardley map, story map, service blueprint, kanban, layers/nested, medallion, exploded/axonometric, IT-state, security matrix.
- [ ] Sortable drag-and-drop lists (the original plan's "phase 2").
- [ ] Read MotionSnippets' full catalogue (its data is served from a separate Supabase host that was not reachable) and compare.
- [ ] Deliberately out of scope unless asked: WebGL/three.js effects, smooth-scroll hijacking (Lenis-style), bundled world map data.
