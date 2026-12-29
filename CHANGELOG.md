# Changelog

## v0.10.0

### Docs and playground
- **Playground:** lists only the effects that work on the chosen base element, with two new bases (Number, Image in a box). Every color an effect or chart has gets a picker, and its CSS variables can be set too.
- **Docs:** no more sideways scrolling, the header text uses its half of the page, the loading screen demo stays in its box, and custom build imports point at the right folders.

### New: the extras add-on (`spark-extras.min.js` / `.css`)
- **`spark-preloader`:** a loading screen that lifts away once the page has loaded.
- **`spark-panels`:** pictures in a row; the one you point at grows wide.
- **`spark-coverflow`:** a 3D cover flow carousel.
- **`spark-status`:** a button that shows loading, then a tick or a cross.
- **`spark-fly`:** the product picture flies into the cart.
- **`spark-menu`:** a full-screen menu that opens from its button.
- **`spark-bgshift`** and **`spark-lean`:** background color per section, and a lean that follows scroll speed.
- **`spark-aurora`** and **`spark-beams`:** two quiet backgrounds in CSS.
- **`spark-fall`:** tags that drop and pile up.
- **`spark-fireworks`:** rockets and sparks.

### New
- **`spark-mark`:** a hand-drawn highlighter, underline, circle or strike that draws itself onto a phrase and follows line breaks.
- **`spark-story`:** a chart or picture stays in place while text steps scroll past, and changes with every step.
- **`spark-linked`:** words and the matching part of a chart light each other up. Charts now listen for `spark:highlight` and fire `spark:hover`.
- **`spark-glide`:** one highlight that slides between the items of a menu, tab bar or list.
- **`spark-theme`:** a light/dark switch where the new theme spreads out from the button.
- **`spark-flap`:** split-flap board letters.
- **`spark-expand`:** a picture or video that grows to full width as you scroll to it.
- **`spark-hold`:** a button that must be held until it fills, for actions that are hard to undo.
- **`spark-deck`:** a pile of cards to flick through.
- **`spark-scratch`:** a scratch card.
- **`spark-ring`:** text set around a circle.
- **`spark-grain`** and **`spark-edge`:** film grain, and a soft blurred edge.
- **`spark-reveal`:** `blinds`, `dots`, `slant` and `iris` for pictures.
- **`spark-marquee`:** `data-spark-boost` lets page scrolling push the strip.
- **`spark-tilt`:** `data-spark-foil` adds a holographic foil.

## v0.9.0

### New
- **`spark-pause`:** a button that stops and restarts everything that keeps moving on the page (marquees, typed text, feeds, backgrounds, carousels, videos that play by themselves), as WCAG 2.2.2 asks. From JS: `Spark.pause()` and `Spark.pause(false)`. In your own features, use `onLoop` instead of `onVisible` for movement that repeats.
- **Axis maximum:** `data-spark-max` on bar, line, scatter and combo charts (`data-spark-max2` for the right axis of a combo chart), and `data-spark-min` on scatter charts.
- **Log axis:** `data-spark-log` on bar, line and scatter charts.

### Changed
- **Line charts with dates as labels** (`2026-01-31`, `2026-01`, `2026-01-31 14:30`) space the points by date, not evenly. `data-spark-dates="false"` goes back to even spacing.
- Marquees on right-to-left pages move to the right unless `data-spark-direction` says otherwise.
- Axis values of a million and more are shortened (`1M`) when they don't fit beside the chart.

### Fixed
- **Printing:** content that was not scrolled to yet prints too: reveals, split text, timelines, counters, charts, diagrams, animated feeds and sideways-scrolling sections. Before, it was blank, or 0 for counters.
- **`spark-marquee` on right-to-left pages** no longer runs empty.
- **Windows high-contrast mode:** chart legends and tooltips keep the colors of the series, and axis texts, notes and target lines are readable.

## v0.8.0

### New
- **Target lines and notes on charts:** `data-spark-goals="500:Goal"` and `data-spark-notes="Wed:New advert"` on bar, line, combo, scatter, candlestick, box, waterfall and histogram charts. The axis always includes the goals, and labels never cover the data.
- **Download as image:** `data-spark-download` adds a button that saves any chart, diagram or visualisation as a PNG or SVG, with its legend and colors.
- **`spark-combobox`:** a searchable dropdown made from a real `<select>`, with groups, tags for several choices and full keyboard use.
- **`spark-upload`:** a file field as a drop box, with previews, remove buttons and checks on type, size and number of files.
- **`spark-tour`:** a guided tour that points at parts of the page, one step at a time.

### Fixed
- **`spark-reveal`:** `wipe-up`, `wipe-left` and `wipe-right` show their content. Before, it stayed invisible.
- **Settings with odd values:** `<html data-spark-margin="200">` (no `px`) no longer stops Spark on the whole page. `data-spark-threshold` above 1 is read as a percentage, so `50` means `0.5`; before, the content stayed hidden. A negative `data-spark-offset` works on `spark-sticky` and `spark-scrollspy`, and `spark-calendar` accepts `en_US` and falls back when a locale does not exist.
- **Restarts:** `Spark.refresh()` keeps `data-spark-effect` on `spark-split`, `data-spark-mode` on `spark-typed` and `data-spark-anim` next to `spark-reveal`. Before, they went back to the default.
- **Charts:** the crosshair and highlight of the previous point are removed when the pointer moves on. `chart-histogram` draws its curve in the text colour, so it shows on top of the bars.
- **Labels that ran into each other**, mostly on phones: `chart-pie` (percentages alone when the names don't fit), `chart-pyramid`, `chart-venn`, `chart-waterfall`, `chart-sunburst`, `viz-rank`, `viz-cartogram`, `diagram-cycle` and `diagram-wardley`.
- **`diagram-flow`:** on narrow screens the diagram scrolls sideways instead of squashing nodes into each other. A connector that detours no longer pushes its neighbours off centre. **`diagram-tree`:** a tree wider than its box starts with the root in view.
- **`spark-beam`** lines stop at the edge of the boxes, not under their labels. **`spark-kenburns`** keeps the image's rounded corners.
- **`spark-table`:** one sort arrow per column with Shine, not two, and the columns menu stays on a phone screen. **`spark-steps`:** the current step's title is no longer cut off on phones. `diagram-storymap` row labels match the card.
- **Keyboard and screen readers:** the swipe row of `spark-hscroll` can be focused, and `diagram-flow` nodes with an `aria-label` have a role.
- **Docs:** corrected defaults for bullet, gauge, pie, rank, edge bundling and cartogram, and added options that were missing.

### Faster
- `chart-line` with thousands of points draws one shared crosshair instead of a node per point. Points less than 8px apart no longer show dots.
- The staggered entrance of large charts is capped at 1.2 seconds. Before, 1,000 bars took 40 seconds. Charts with more than 1,000 marks appear at once and don't dim the rest on hover.
- `viz-network` stops its simulation while it is off-screen, and settles about four times sooner on slow devices (500 nodes: 5 seconds instead of 22).
- Hundreds of charts that come into view at once start over several frames, so the page keeps responding (200 sparklines on a slow phone: no pause over 60 ms, before 1.3 seconds).

## v0.7.0

### New
- **Translatable labels:** `Spark.add('phrase', { 'No data': 'Keine Daten' })` translates the text Spark shows or announces. `dist/phrases.json` lists every label.
- **Pinch zoom** on touch screens for line, scatter and candlestick charts with `data-spark-zoom`, and for `viz-network` and `viz-map`. Two fingers also pan.
- `diagram-flow`: groups work with lanes, and an edge can point at a group's id.

### Fixed
- **`diagram-flow`:** group boxes no longer overlap each other or cover other nodes in auto layout. In lanes, two nodes with the same rank and lane are placed side by side instead of on top of each other.
- **`spark-media`** hover mode on touch screens: after tapping elsewhere, the next tap plays the video again. Before, it needed two taps.
- **`spark-sortable`, `diagram-kanban`:** the touch listener that stops the page from scrolling during a drag is in place before the finger goes down, because Safari can ignore one added later.
- The docs of `spark-audio` say when browsers give no sound data, and what to do about it.

## v0.6.0

### Changed
- **npm entries share one Spark.** `@asticore/spark`, its add-ons, per-feature imports and the React / Vue / Svelte helpers now use the same registry. Before, `useSpark` and friends saw a second, empty one, so components that mounted late never started. The package's main entry is now `src/entry/effects.js`; `dist/spark.esm.js` stays for `<script type="module">`.
- CDN links in the README, docs and playground name a release instead of `@main`, so pages that copy them don't change by themselves.

### New
- npm entries `@asticore/spark/diagrams` and `@asticore/spark/viz` (and their `.css`), TypeScript types, and add-on entries that can be imported on a server.
- Charts that limit how much data they draw (network, contour, Voronoi, hexbin, edge bundling, cartogram) say so in the console, and the screen-reader list says how many values it leaves out after 200.
- Tests for behaviour and for the npm package run in CI. A release is now created only after CI has passed in all three browsers, and it includes the UI and visualisation add-ons.

### Fixed
- **Loading:** `window.SparkConfig = { observe: true }` also works with the auto-loader. A feature file that failed to download is reported in the console and can be requested again; before, it stayed failed until a reload.
- **Cleanup:** `Spark.destroy(container)` also stops `data-spark-media` elements inside it that are waiting for their breakpoint, so they no longer start later.
- **Keyboard:** leaving a picked-up item in `spark-sortable` or `diagram-kanban` drops it where it is, and mouse dragging keeps working. Arrow keys in `spark-calendar` can cross unavailable days without losing focus. Charts with `data-spark-tooltip="false"` can be used with the keyboard. Cmd+wheel zooms charts on a Mac.
- **Contrast and names:** calendar days outside the month, inactive lyrics and kanban headings meet WCAG AA. Buttons made draggable keep their accessible name.
- **Charts:** missing values (`null`, empty CSV or table cells) are no longer drawn as 0. Lines break, bars are skipped, and tooltips and screen readers say "No data". The screen-reader list of `chart-line` and `chart-combo` now covers every series, not only the first.
- **Forms:** `spark-calendar` puts a preset `data-spark-value` in its form field straight away. Enter in a `spark-steps` field moves to the next step instead of submitting the form early.
- **`spark-table`:** keeps the original row elements, so their listeners keep working and `destroy` puts the same nodes back. Rows with missing cells or a `colspan` no longer break filtering. Listeners get one `change` event per selection, always with `detail`. Hidden columns stay hidden on every page.

## v0.5.0

129 features.

### Changed
- **Shape dividers animate in place** (like shapedividers.com and Premium Addons): the default animated mode now morphs the shape's outline instead of sliding it sideways. New modes `layers` (depth), `mirror`, `water` (rock/pulse, light/natural/strong), `breathe`, `scroll`, `hover`; `drift` kept for the old behaviour. New options: width, gradient colours, front, opacity, depth, motion. Ten new shapes.
- **Charts animate between datasets** on `spark:data` (bars, lines, points, arcs tween; others crossfade).
- **Lottie is locked down:** pinned `@lottiefiles/dotlottie-web@0.84.0`; the library URL can only be set from page JavaScript (`data-spark-lib` removed), and animation sources must be http(s) or relative.
- Wheel zoom on `viz-network` and `viz-map` needs Ctrl/Cmd (plain scrolling no longer gets trapped).

### New
- **Zoom** on line, scatter and candlestick charts (`data-spark-zoom`: brush, Ctrl+wheel, reset).
- **Group legends** on network, arc and pack visualisations; better 3-set Venn layout; grouped nodes in flow-diagram auto layout.
- **Visualisations:** hexbin, contour, Voronoi, hierarchical edge bundling, Dorling cartogram.
- **Diagrams:** Wardley map, kanban (drag cards, WIP limits), story map, service blueprint.
- **Sortable lists** (`spark-sortable`): drag or keyboard reorder, connected lists, touch long-press.

### Fixed
- `media` plays on tap for touch devices and pauses its videos on cleanup; `dim` no longer overrides children's transitions; `layout` ignores unrelated changes inside items; `ascii` pauses video under reduced motion; flow-diagram dots pause off-screen; tilt/mouse gyro handles landscape; `transition` injects its rule earlier; stack-safe min/max in large charts.

## v0.4.1

Review-and-fix release: about 45 bugs fixed across effects, charts, diagrams, visualisations and the data widgets. No new features.

- **Hangs fixed:** `layout` with a count target inside its grid looped forever; `viz-distribution` beeswarm on large samples; extreme options in `kinetic`, `audio`, `ascii`, `shape`, `feed`, `kenburns`, `draggable`, `viz-network`, `viz-wordcloud`.
- **Errors fixed:** the intermittent `undefined is not iterable` (from `shape`), NaN geometry in `chart-venn`, `chart-bullet`, `viz-pack`, `viz-parallel`, stack overflow on very large histogram/scatter data, `diagram-sequence` redraw with empty names, `diagram-fishbone` bad items.
- **Cleanup:** `path`, `diagram-tree`, `pixelate`, `lazyimg`, `media`, `kinetic`, `ui/calendar` now undo everything; `transition` curtain clears when navigation is cancelled; explicit `Spark.destroy(el)` stops `data-spark-media` re-mounting.
- **Behaviour:** `diagram-flow` back-edges route around nodes and `data-spark-tone` works; `viz-chord` legend toggles; `popout` keeps Shine card transitions; `toast` works without a template; `flip` and `spinner` names no longer collide with animation classes; Vue plugin registers `v-spark`.
- **Docs:** README covers the data-widget add-on; Data and Media docs groups.

## v0.4.0 — Effix is now Spark

The project and repository are renamed from **Effix** to **Spark** (github.com/asticore/spark). Nothing else changes in behaviour.

### Migration (breaking)
| Before | After |
|---|---|
| `effix.auto.min.js`, `effix.min.js`, `effix-charts.min.js` … | `spark.auto.min.js`, `spark.min.js`, `spark-charts.min.js` … |
| `class="efx-tilt"` | `class="spark-tilt"` |
| `data-efx-count="40"` | `data-spark-count="40"` |
| `--efx-color` | `--spark-color` |
| `window.Effix`, `window.EffixConfig` | `window.Spark`, `window.SparkConfig` |
| events `efx:data`, `efx:select`, `efx:ready` … | `spark:data`, `spark:select`, `spark:ready` … |
| npm `effix` (never published) | `@asticore/spark` |
| CSS layer `effix` | CSS layer `spark` |

Docs: https://asticore.github.io/spark/docs/

## Unreleased

Data widgets for the Engage builder (issues #1–#8). 119 features in total.

- **`spark-table`** — sort, search, per-column filter, paging, sticky header / scroll height, column visibility, row selection (`change` event), responsive stack, CSV download, empty state; data from markup, `data-spark-data` (JSON/CSV/URL) or `spark:data`.
- **Charts** — `data-spark-csv` (inline, `<script type="text/csv">` or URL) and `Spark.chartSource(name, (push, el) => …)` with `data-spark-live` for live data on every chart; `data-spark-stacked` on `chart-combo`. `Spark.parseCSV` added to the core.
- **`spark-chart-polar`** — polar area chart (`chart-pie` `data-spark-rose` stays the donut/rose variant).
- **`spark-rating`** — read-only or input, half stars, `change` event, hidden form field.
- **`spark-calendar`** — month view, JSON / ICS events, single-date or range picker, locale and first day of week.
- **`spark-steps`** — stepper with progress, validation hook, URL hash sync.
- **`spark-lottie`** — lazy dotLottie player: the player library is fetched only when an element nears the viewport; autoplay, loop, visible / hover / click / scroll triggers, reduced-motion still frame.
- **`spark-timeline`** — vertical, alternating and horizontal content timeline with icons and reveal on scroll.
- The data widgets (table, rating, calendar, steps, timeline, lottie) ship as their own **`spark-ui`** add-on (`src/ui/`, `spark-ui.min.js` + `.css`, budget 24 KB JS / 8 KB CSS) so the effects bundle stays within 60 / 14 KB. The auto-loader is unchanged.
- When Shine's optional widgets stylesheet (`shine-widgets.css`) is on the page, these widgets emit Shine's markup and ARIA hooks (`.dt`, `.stepper`/`.step`, `.timeline*`, `.calendar*`, `.rating`/`.rating-input`; `aria-sort`, `aria-selected`, `aria-current`) and leave the look to Shine; without it they use their own `spark-*` classes and CSS.

## v0.3.0

d3-gallery visualisations and a leaner loading model. 112 features in total.

### Loading
- The auto-loader (`spark.auto.min.js`) now fetches **one small file per chart, diagram or visualisation** instead of whole add-on bundles. Chart types share one toolkit file (`features/_chartkit.min.js`) fetched once.
- `build.js` fails if any single feature file exceeds 8 KB gzip (largest today: 5.6 KB). All-in-one bundles remain optional.

### New visualisations (`spark-viz-*`)
- **Network** — force-directed graph with drag, zoom/pan and neighbour highlighting.
- **Chord** and **arc** diagrams for relationships and flows.
- **Circle packing** with click-to-zoom.
- **Distribution** — density, violin, ridgeline or beeswarm from raw samples (KDE).
- **Parallel coordinates** with axis brushing.
- **Rank** — bump or slope charts.
- **Marimekko** mosaic.
- **Word cloud** from weighted words or raw text.
- **Map** — choropleth, bubbles and routes from your own GeoJSON (no map data bundled).

### New chart options
- Bar: `lollipop` style, `radial` (circular barplot), `normalize` (100% stacked), `diverging`.
- Line: `stream` (streamgraph). Scatter: `connected`.

## v0.2.0

Motion-video ideas (from AI motion-prompt galleries) turned into web features. 102 features in total.

### New
- **Reel** (`spark-reel`): an HTML scene sequencer for showreels and product explainers, with timed scenes, fade/slide/wipe/zoom/cut transitions, effects that replay per scene, play/pause, clickable progress segments and keyboard control.
- **Kinetic typography** (`spark-kinetic`): one word per beat with punch, slide, spin, blur or split transitions; the full sentence stays available to screen readers.
- **Lyrics & captions** (`spark-lyrics`): synced to `<audio>`/`<video>` from JSON or WebVTT tracks, with karaoke word fill, auto-scroll inside the box and click-to-seek.
- **Audio visualizer** (`spark-audio`): bars, wave, circle, scope or dots from the media's sound, plus a `--spark-level` CSS variable so any element can pulse to the beat. Custom visualizers via the `audio-viz` plugin.
- **ASCII art** (`spark-ascii`): renders images, video, canvas or big text as animated ASCII.
- **Popout** (`spark-popout`): "poster breaking its frame" — a cut-out spills past the card with layered depth on hover or scroll.

### Changed
- Full effects bundle guard raised to 60 KB JS / 14 KB CSS (the auto-loader still ships only what a page uses).

## v0.1.0 — first release

Spark is the JavaScript partner to [Shine CSS](https://github.com/asticore/shine): effects, charts and diagrams applied with classes, tuned with `data-spark-*` attributes and styled through Shine's tokens.

### Highlights
- **96 features** — 68 effects, 19 charts, 9 diagrams.
- **One-tag auto-loader** (`spark.auto.min.js`, 4.4 KB gzip) fetches only the features on the page; every effect is also a standalone file in `dist/features/`.
- **Separate add-ons** for charts (30.5 KB gzip) and diagrams (19.1 KB gzip), so effect-only pages never download them.
- **Accessible by default**: reduced motion gives static end states, pointer effects need a fine pointer, content is visible without JS, keyboard and ARIA on interactive pieces.
- **Plugin registry** (`Spark.add`) for particle/divider/confetti/trail/sparkle shapes, ambient modes, easings, chart number formats and SVG shapes; `Spark.define` for whole new features or chart types.
- **Responsive gating** with `data-spark-media`, live data with `Spark.setData`, DOM watching for SPAs and visual editors (`data-spark-observe`, `Spark.refresh`).
- **React, Vue and Svelte helpers** (`@asticore/spark/react`, `@asticore/spark/vue`, `@asticore/spark/svelte`).
- **Docs portal with live, editable demos** and an interactive **playground** that generates the HTML and `<head>` tags.

### Effects
Animations with hover/focus/active/click/load/scroll triggers and advanced stagger · reveal · parallax · scroll scrub (incl. centre peak) · pinned horizontal scroll · stacking cards · scroll image sequence · SVG draw · motion path · progress · sticky header · scrollspy · chapter indicator · back to top · counter · odometer · marquee · typed · split · scramble · morph · text fill · proximity · glitch · sparkles · animated borders (spin, trace, glow, gradient, wipe, pulse) · confetti · ripple · magnetic · tilt (+ gyro) · spotlight · mouse layers · cursor · trail · direction-aware fill · dim siblings · draggable · particles · ambient backgrounds (stars, warp, orbs, waves, snow, leaves, bubbles, grid, flicker, meteors, dots) · globe · shape dividers · beams · shape morph · image flip, distort, pixelate, mask, Ken Burns, zoom lens, lazy blur-up · carousel · lightbox · compare · popup · toast · nudge · feed · pricing toggle · shimmer/skeletons · spinners · collapse · copy · schedule · media · layout (FLIP filter/sort) · drag-scroll · page transitions.

### Charts
bar · line/area · combo · pie/donut/rose · funnel · gauge/ring · radar · sparkline · scatter/bubble · heatmap/calendar · treemap · sunburst · flow (Sankey) · progress · waterfall · candlestick · timeline/Gantt · box plot · histogram · bullet.

### Diagrams
quadrant · Venn · pyramid · cycle · tree/org chart/mind map · flow (flowchart, process, swimlane, architecture, state, ER/UML) · sequence · fishbone.
