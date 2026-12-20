# Spark tasks

Open work, roughly in priority order. Tick items off (`- [x]`) as they land, and add new ones at the bottom of their section.

## 1. Quality and verification

- [ ] **Code review of everything added since the last review pass.** About 50 features have only had their author's own checks:
  - Images: `flip`, `distort`, `pixelate`, `mask`, `kenburns`
  - Components: `pricing`, `shimmer`, `nudge`, `toast`, `dim`, `chapter`, `spinner`, `layout`, `draggable`, `reel`, `kinetic`, `popout`, `lyrics`, `audio`, `ascii`
  - Scroll/animation: `animate` (+ triggers), `glitch`, `path`, `shape`, advanced stagger (`_stagger.js`), `scrub` centre peak, `direction` circle fill, `ambient` grid/flicker/meteors/dots modes
  - Charts: `chart-box`, `chart-histogram`, `chart-sunburst`, `chart-bullet`, `chart-quadrant`, `chart-venn`, `chart-pyramid`, new bar/line/scatter options
  - Diagrams: `diagram-cycle`, `diagram-tree`, `diagram-sequence`, `diagram-flow`, `diagram-fishbone`
  - Visualisations: all `viz-*` (network, chord, arc, pack, distribution, parallel, rank, marimekko, wordcloud, map)
  - The `src/ui` data widgets (table, rating, calendar, steps, timeline, lottie) and core `data-spark-media` gating
- [ ] **Intermittent smoke-test page error** `Uncaught TypeError: undefined is not iterable` (seen once in ~6 local runs, with motion on). The smoke test now logs stack traces; reproduce and fix.
- [ ] **Untested paths** (author reports):
  - `diagram-tree` resize recompute; `diagram-sequence` reduced motion and `spark:data` redraw
  - `ascii` tainted-image fallback and live video mode
  - `audio` custom `audio-viz` plugin
  - `reel` / `kinetic` pausing when off-screen or in a hidden tab
  - `chapter` swap animation, progress ring and reduced-motion fallback; `dim` preview image; `spinner` variant visuals
  - tilt/mouse `gyro` mode on a real iPhone/Android (only synthetic events tested)
  - legend toggle on `viz-network`, `viz-chord`, `viz-arc`, `viz-pack` (examples set `legend: false`)

## 2. Docs and release

- [ ] **README: document the `src/ui` data-widget add-on** (table, rating, calendar, steps, timeline, lottie) and how the auto-loader picks it up.
- [ ] **Docs group order:** add `Data` and `Media` to `GROUPS` in `docs.js` (they currently sort last).
- [ ] **Repository About panel** still describes Effix: update description, website (`https://asticore.github.io/spark/docs/`) and topics.
- [ ] **Make the repository public** so search engines, GitHub topics and jsDelivr CDN links work.
- [ ] **Publish to npm as `@asticore/spark`.** Needs an npm token: add an `NPM_TOKEN` repository secret and a publish step, or run `npm publish --access public` by hand. Until then the README's `npm i` instructions don't work.
- [ ] Check every docs example and the playground after the Effix → Spark rename (spot-check in a browser, light and dark).

## 3. Known limitations to fix

- [ ] `diagram-flow`: edges that loop back (e.g. a retry) can pass behind intermediate nodes; route around node boxes.
- [ ] `diagram-flow`: `data-spark-layout="auto"` ignores nodes inside groups (they need manual `data-spark-cell`).
- [ ] `chart-venn`: 3-set centre overlap is approximate.
- [ ] `toast`: the `spark:toast` event only works when the page has at least one `.spark-toast` template.
- [ ] `popout`: sets a `transition` on the card while active, overriding Shine's card transitions.
- [ ] `audio`: no visual for cross-origin media without CORS, or before a user gesture (browser rules); document clearly in its docs box.
- [ ] Charts redraw instantly on `spark:data`; add animated transitions between datasets (tween bars, lines, arcs).
- [ ] Zoom/pan exists only on `viz-network` and `viz-map`; consider an optional brush/zoom for line, scatter and candlestick.

## 4. Candidates not built yet

- [ ] d3 gallery types skipped: hexbin map, cartogram, contour/density map, Voronoi, hierarchical edge bundling.
- [ ] Diagram types skipped (from diagram-design): Wardley map, story map, service blueprint, kanban, layers/nested, medallion, exploded/axonometric, IT-state, security matrix.
- [ ] Sortable drag-and-drop lists (the original plan's "phase 2").
- [ ] Read MotionSnippets' full catalogue (its data is served from a separate Supabase host that was not reachable) and compare.
- [ ] Deliberately out of scope unless asked: WebGL/three.js effects, smooth-scroll hijacking (Lenis-style), bundled world map data.
