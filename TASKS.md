# Spark tasks

Open work, roughly in priority order. Tick items off (`- [x]`) as they land, and add new ones at the bottom of their section.

## 1. Quality and verification

- [x] **Code review of everything added since the last review pass** (about 60 files across effects, charts, diagrams, visualisations and the `src/ui` widgets; ~45 bugs fixed, December 2026).
- [x] **Intermittent smoke-test page error** `undefined is not iterable`: came from `shape.js` loop mode (negative first-frame time). Fixed.
- [x] Untested paths checked: `diagram-tree` resize, `diagram-sequence` reduced motion and `spark:data`, `chart-*` XSS probes, reel/kinetic off-screen pausing, gyro listener lifecycle (synthetic events).
- [x] **Security: `ui/lottie`** loads `@lottiefiles/dotlottie-web@0` unpinned from jsDelivr, and `data-spark-lib` imports any module URL named in the markup. In a CMS where editors may not add scripts, that is a script-injection route. Pin the version and restrict or remove `data-spark-lib`. Lottie playback is also untested (CDN host blocked in the sandbox).
- [x] tilt/mouse `gyro` handles landscape. - [ ] Still to test on a real iPhone/Android (only synthetic events so far).
- [x] Group legends for `viz-network`, `viz-arc`, `viz-pack` (`legend: true` renders no keys; they have no series). New feature, not a bug.
- [x] `viz-network` (default) and `viz-map` (opt-in) wheel zoom call `preventDefault`, trapping page scroll over the chart. Require ctrl/cmd + wheel or a focus click.
- [x] `media`: hover mode never plays on touch devices; cleanup does not pause videos it started.
- [x] `transition` native mode injects `@view-transition` at JS time, possibly too late for the next page; test cross-document transitions in a real browser.
- [x] `dim.css` sets `transition-property` on all children, clobbering their own transitions.
- [x] `layout` watches descendant `class`/`style` changes, so effects animating inside items re-run the FLIP measurement.
- [x] Reduced-motion `ascii` video still plays hidden behind the static art.
- [x] `diagram-flow` animated flow dots (SMIL) keep running off-screen.
- [x] `Math.max(...values)` spreads remain in line/bar charts (stack limit near ~100k points).

## 2. Docs and release

- [x] **README: document the `src/ui` data-widget add-on** (table, rating, calendar, steps, timeline, lottie) and how the auto-loader picks it up.
- [x] **Docs group order:** add `Data` and `Media` to `GROUPS` in `docs.js` (they currently sort last).
- [x] **Repository About panel** updated after the rename.
- [x] **Make the repository public** so search engines, GitHub topics and jsDelivr CDN links work.
- [ ] **Publish to npm as `@asticore/spark`.** Needs an npm token: add an `NPM_TOKEN` repository secret and a publish step, or run `npm publish --access public` by hand. Until then the README tells people to install from GitHub; change that line and the docs' npm card when it is published.
- [x] Check every docs example and the playground after the Effix → Spark rename (spot-check in a browser, light and dark).

## 3. Known limitations to fix

- [x] `diagram-flow`: edges that loop back now detour around the nodes they would cross.
- [x] `diagram-flow`: `data-spark-layout="auto"` ignores nodes inside groups (they need manual `data-spark-cell`).
- [x] `chart-venn`: 3-set centre overlap is approximate.
- [x] `toast`: `spark:toast` works without a template (with the auto-loader, call `Spark.load('toast')` first on a page with no toast markup).
- [x] `popout` no longer overrides Shine's card transitions.
- [x] `audio`: no visual for cross-origin media without CORS, or before a user gesture (browser rules); document clearly in its docs box.
- [x] Charts redraw instantly on `spark:data`; add animated transitions between datasets (tween bars, lines, arcs).
- [x] Zoom/pan exists only on `viz-network` and `viz-map`; consider an optional brush/zoom for line, scatter and candlestick.

## 4. Candidates not built yet

- [x] d3 gallery types skipped: hexbin map, cartogram, contour/density map, Voronoi, hierarchical edge bundling.
- [x] Diagram types: Wardley map, story map, service blueprint, kanban added. Still skipped: layers/nested (use Shine layout), medallion, exploded/axonometric, IT-state, security matrix.
- [x] Sortable drag-and-drop lists (the original plan's "phase 2").
- [ ] MotionSnippets' full catalogue: its data is behind a separate Supabase API that needs the site's own access key; skipped.
- [ ] Deliberately out of scope unless asked: WebGL/three.js effects, smooth-scroll hijacking (Lenis-style), bundled world map data.

## 5. Follow-ups from December 2026 work

- [x] Shape divider animations rebuilt to move in place (morph default; layers, mirror, water, breathe, scroll, hover; legacy drift) with 10 new shapes.
- [x] `diagram-flow` auto layout: group boxes no longer overlap; groups work with lanes.
- [x] Sortable/kanban long-press, media tap-to-toggle and keyboard moves between connected sortable lists are tested (touch in emulated Chromium). - [ ] Still to try on a real iPhone/Android, together with chart pinch zoom.
- [x] Lottie playback is tested with the real player (`tests/behaviour.js`), served from npm in place of the CDN.

## 6. Review of v0.5.0, December 2026

Done (see CHANGELOG): missing chart values, calendar / table / stepper form bugs, one registry for all npm entries, types, loader retries, media-query cleanup, keyboard traps, contrast, behaviour and package tests, release after CI, pinned CDN links.

- [x] Built-in labels are English only ("No data", "Reset zoom", "Previous", "Next", "Search…", screen-reader announcements). Add a way to translate them.
- [x] Chart zoom has no pinch gesture on touch screens.
- [x] **Full audit after v0.7.0** (every option, default, restart, phone layout and speed): see v0.8.0 in the changelog.
- [x] `viz-network` with 500 or more nodes takes several seconds to settle on a slow phone. Most of the time went into drawing, so it now takes several simulation steps per picture.
- [x] 200 or more sparklines on screen at once start in one long task on a slow phone; start them in batches.
- [x] **Gap check after v0.8.0:** printing, right-to-left marquees, a pause button, high-contrast legends, date spacing, axis maximum and log axis.
- [ ] Ideas to add when a site needs them: a "load more" helper, a Ctrl+K search menu.
