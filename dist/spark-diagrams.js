/*! Spark Diagrams v0.10.0 | MIT | https://github.com/asticore/spark */
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/charts/_lib.js
  var lib_exports = {};
  __export(lib_exports, {
    COMMON: () => COMMON,
    arcPath: () => arcPath,
    axes: () => axes,
    band: () => band,
    cap: () => cap,
    chart: () => chart,
    clipTo: () => clipTo,
    dateSpots: () => dateSpots,
    esc: () => esc,
    formatter: () => formatter,
    goalList: () => goalList,
    groupLegend: () => groupLegend,
    idxRange: () => idxRange,
    labelSpots: () => labelSpots,
    linePath: () => linePath,
    linear: () => linear,
    mn: () => mn,
    mx: () => mx,
    nice: () => nice,
    palette: () => palette,
    parseData: () => parseData,
    pinch: () => pinch,
    polar: () => pt,
    runs: () => runs,
    s: () => s,
    tickStep: () => tickStep,
    toNum: () => toNum,
    valueAxis: () => valueAxis,
    withGoals: () => withGoals
  });

  // spark-host:spark-core
  var get = (...a) => window.Spark.get(...a);
  var phrase = (...a) => window.Spark.phrase(...a);
  var parseCSV = (...a) => window.Spark.parseCSV(...a);
  var motionOK = (...a) => window.Spark.motionOK(...a);
  var on = (...a) => window.Spark.on(...a);
  var rafThrottle = (...a) => window.Spark.rafThrottle(...a);
  var onVisible = (...a) => window.Spark.onVisible(...a);
  var onLoop = (...a) => window.Spark.onLoop(...a);
  var spark_core_default = window.Spark;

  // src/charts/_lib.js
  var NS = "http://www.w3.org/2000/svg";
  var COMMON = {
    data: "",
    // "12,19,7"  or JSON [[..],[..]] / [{name,data}]
    labels: [],
    // "Mon|Tue|Wed"
    names: [],
    // series names "2025|2026"
    source: "",
    // CSS selector of a <table> (e.g. a Shine .table) to read data from
    colors: [],
    // "#f43f5e|#8b5cf6" (default: Shine tone palette)
    height: 260,
    // px (0 = use the element's CSS height)
    background: false,
    // decorative mode: fills the element, no axes/legend/tooltip, aria-hidden
    legend: true,
    tooltip: true,
    animate: true,
    prefix: "",
    suffix: "",
    decimals: -1,
    // -1 = auto
    compact: false,
    // 12.3k
    format: "",
    // name of a registered formatter: Spark.add('format', 'gbp', v => '£' + v.toFixed(2))
    csv: "",
    // CSV text or URL: header row = names, first column = labels (or inline <script type="text/csv">)
    live: "",
    // name of a source registered with Spark.chartSource(name, (push, el) => …)
    goals: "",
    // target lines on the value axis: "500:Goal|300"
    notes: "",
    // notes pinned to a label: "Wed:New advert|Sun:Sale"
    title: ""
    // accessible name (falls back to aria-label / first heading)
  };
  var num = (v) => {
    const n = parseFloat(String(v).replace(/[^\d.eE+-]/g, ""));
    return Number.isFinite(n) ? n : null;
  };
  var cap = (a, n, what) => {
    if (a.length > n) console.warn(`[spark] ${what}: using the first ${n} of ${a.length}`);
    return a.slice(0, n);
  };
  var toNum = (v) => v == null || v === "" ? NaN : +v;
  function fromCSV(text) {
    const rows = parseCSV(text);
    if (!rows.length) return null;
    const head = rows[0].slice(1).some((c) => c.trim() !== "" && Number.isNaN(parseFloat(c)));
    const body = head ? rows.slice(1) : rows, names = head ? rows[0].slice(1) : [];
    return { labels: body.map((r) => r[0]), series: Array.from({ length: Math.max(0, mx(rows.map((r) => r.length), 0) - 1) }, (_, i) => ({ name: names[i] || phrase("Series {0}", i + 1), values: body.map((r) => num(r[i + 1])) })) };
  }
  var isUrl = (t) => !/[\n,]/.test(t) && /^(https?:\/\/|\/|\.\.?\/)\S+|\.csv(\?\S*)?$/i.test(t.trim());
  function fromTable(table) {
    const head = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    const rows = [...table.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((td) => td.textContent.trim()));
    return {
      labels: rows.map((r) => r[0]),
      series: head.slice(1).map((name, i) => ({ name, values: rows.map((r) => num(r[i + 1])) }))
    };
  }
  function parseData(el, o) {
    let out = null;
    const json = el.querySelector(':scope > script[type="application/json"]');
    try {
      if (o.update) out = o.update;
      if (!out && o.source) {
        const t = document.querySelector(o.source);
        if (t) out = fromTable(t);
      }
      if (!out && o.csv && !isUrl(o.csv)) out = fromCSV(o.csv);
      const csvTag = el.querySelector(':scope > script[type="text/csv"]');
      if (!out && csvTag) out = fromCSV(csvTag.textContent);
      if (!out && o.data) {
        const raw = String(o.data).trim();
        if (raw[0] === "[" || raw[0] === "{") out = JSON.parse(raw);
        else out = { series: raw.split("|").map((s2) => ({ values: s2.split(",").map(num) })) };
      }
      if (!out && json) out = JSON.parse(json.textContent);
    } catch (err) {
      console.warn("[spark] chart data", err);
    }
    if (!out || typeof out !== "object") out = {};
    const arr = (v) => Array.isArray(v) ? v : [];
    if (Array.isArray(out)) {
      if (out.length && out.every((d) => d == null || typeof d !== "object" || !Array.isArray(d) && !("data" in d) && !("values" in d))) out = { data: out };
      else out = { series: out };
    }
    let series = arr(out.series || out.datasets).filter((x) => x != null).map((s0, i) => {
      var _a, _b, _c;
      const sr = Array.isArray(s0) ? { values: s0 } : typeof s0 === "object" ? s0 : { values: [s0] };
      const values = arr(sr.values || sr.data).map((v) => num(v && typeof v === "object" ? v.value : v));
      return { name: String((_c = (_b = (_a = sr.name) != null ? _a : sr.label) != null ? _b : o.names[i]) != null ? _c : phrase("Series {0}", i + 1)), values, color: typeof sr.color === "string" ? sr.color : void 0 };
    });
    const flat = arr(out.data);
    if (!series.length && flat.length) series = [{ name: String(o.names[0] || ""), values: flat.map((d) => num(d && typeof d === "object" ? d.value : d)) }];
    const n = mx(series.map((s0) => s0.values.length), 0);
    const labels = (o.labels.length ? o.labels : arr(out.labels).length ? arr(out.labels) : flat.map((d) => d && typeof d === "object" ? d.label : void 0)).slice(0, Math.max(n, o.labels.length));
    for (let i = 0; i < n; i++) if (labels[i] == null) labels[i] = String(i + 1);
    return { labels: labels.map(String), series };
  }
  var TOKENS = ["--sh-primary", "--sh-accent", "--sh-success", "--sh-warning", "--sh-info", "--sh-danger", "--sh-secondary"];
  var FALLBACK = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#0ea5e9", "#ef4444", "#8b5cf6"];
  function palette(el, o, n) {
    const cs = getComputedStyle(el);
    const base = o.colors.length ? o.colors : TOKENS.map((t, i) => cs.getPropertyValue(`--spark-chart-${i + 1}`).trim() || cs.getPropertyValue(t).trim() || FALLBACK[i]);
    return Array.from({ length: Math.max(n, 1) }, (_, i) => base[i % base.length]);
  }
  var mx = (a, init = -Infinity) => {
    let m = init;
    for (let i = 0; i < a.length; i++) if (a[i] != null && a[i] > m) m = a[i];
    return m;
  };
  var mn = (a, init = Infinity) => {
    let m = init;
    for (let i = 0; i < a.length; i++) if (a[i] != null && a[i] < m) m = a[i];
    return m;
  };
  var idxRange = (view, n, at) => {
    if (!view || n < 3) return [0, Math.max(0, n - 1)];
    if (at) {
      const z = at.findIndex((p) => p >= view[1] - 1e-9), y = at.findIndex((p) => p > view[0] + 1e-9);
      view = [Math.max(0, y - 1) / (n - 1), (z < 0 ? n - 1 : z) / (n - 1)];
    }
    let a = Math.max(0, Math.floor(view[0] * (n - 1) + 1e-9)), b = Math.min(n - 1, Math.ceil(view[1] * (n - 1) - 1e-9));
    if (b - a < 1) {
      a = Math.min(a, n - 2);
      b = a + 1;
    }
    return [a, b];
  };
  function tickStep(start, stop, count) {
    const step0 = Math.abs(stop - start) / Math.max(1, count);
    let step1 = Math.pow(10, Math.floor(Math.log10(step0 || 1)));
    const err = step0 / step1;
    if (err >= 7.07) step1 *= 10;
    else if (err >= 3.16) step1 *= 5;
    else if (err >= 1.41) step1 *= 2;
    return step1;
  }
  function nice(min, max, count = 5) {
    if (min === max) {
      max = min + 1;
      if (min > 0) min = 0;
    }
    const step = tickStep(min, max, count);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = [];
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(step > 0)) return { min: min || 0, max: max || 1, ticks: [min || 0, max || 1] };
    for (let i = 0, v = lo; v <= hi + step / 2 && i < 100; v = lo + ++i * step) ticks.push(+v.toFixed(10));
    return { min: lo, max: hi, ticks };
  }
  function linear([d0, d1], [r0, r1]) {
    const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
    const f2 = (v) => r0 + (v - d0) * k;
    f2.invert = (r) => d0 + (r - r0) / (k || 1);
    return f2;
  }
  function valueAxis(o, lo, hi, count, vals = [], bars) {
    const top = o.max === "" || o.max == null ? NaN : +o.max;
    if (o.log) {
      const v = vals.concat(goalList(o).map((g) => g.v)), a = o.min > 0 ? +o.min : mn(v.map((x) => x > 0 ? x : null)), b = top > 0 ? top : mx(v);
      if (b > 0 && a < Infinity && !(mn(v) < 0)) {
        let e0 = Math.floor(Math.log10(a) + 1e-9), e1 = Math.ceil(Math.log10(b) - 1e-9);
        if (e1 <= e0) e1 = e0 + 1;
        const pow = (e) => +Math.pow(10, e).toPrecision(12);
        if (bars && !(o.min > 0) && a <= pow(e0) * 1.0001) e0--;
        const min = o.min > 0 ? a : pow(e0), max2 = top > min ? top : [2, 5, 10].map((k) => +(k * pow(e1 - 1)).toPrecision(12)).find((t) => t >= b * (1 - 1e-9)) || pow(e1), every = Math.max(1, Math.ceil((e1 - e0) / Math.max(2, count))), ticks = [];
        for (let e = e0; e <= e1; e += every) for (const k of e1 - e0 < 3 ? [1, 2, 5] : [1]) {
          const t = +(k * pow(e)).toPrecision(12);
          if (t >= min && t <= max2) ticks.push(t);
        }
        return { min, max: max2, ticks, log: true, cut: top > min || o.min > 0, f: (r0, r1) => {
          const q = linear([Math.log10(min), Math.log10(max2)], [r0, r1]);
          return (x) => x > 0 ? q(Math.log10(x)) : r0;
        } };
      }
      console.warn("[spark] chart: a log axis needs values above 0");
    }
    const cap2 = top > lo, n = nice(lo, cap2 ? top : hi, count), max = cap2 ? top : n.max, cut = cap2 || mn(vals) < n.min;
    return { min: n.min, max, ticks: n.ticks.filter((t) => t <= max), cut, f: (r0, r1) => linear([n.min, max], [r0, r1]) };
  }
  function clipTo(g, sc, x0, y0, x1, y1) {
    if (!sc.cut) return g;
    const id = "spark-clip" + ++uid, box = s("clipPath", { id }, s("defs", {}, g));
    s("rect", { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0) }, box);
    return s("g", { "clip-path": `url(#${id})` }, g);
  }
  var ISO = /^\d{4}-\d\d(-\d\d([T ]\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?)?$/;
  function dateSpots(labels) {
    if (labels.length < 3 || !labels.every((l) => ISO.test(l))) return null;
    const t = labels.map((l) => Date.parse(l.replace(" ", "T"))), a = t[0], z = t[t.length - 1];
    return t.every((v, i) => v === v && (!i || v > t[i - 1])) ? t.map((v) => (v - a) / (z - a)) : null;
  }
  function band(n, [r0, r1], padding = 0.25) {
    const step = (r1 - r0) / Math.max(1, n);
    const bw = step * (1 - padding);
    return { x: (i) => r0 + i * step + (step - bw) / 2, bw, step };
  }
  var runs = (pts) => pts.reduce((a, p) => {
    if (p[1] == null) a.push([]);
    else a[a.length - 1].push(p);
    return a;
  }, [[]]).filter((r) => r.length);
  function linePath(pts, smooth = true) {
    if (!pts.length) return "";
    if (pts.some((p) => p[1] == null)) return runs(pts).map((r) => linePath(r, smooth)).join("");
    if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}h0`;
    if (!smooth || pts.length < 3) return "M" + pts.map((p) => `${p[0]},${p[1]}`).join("L");
    const n = pts.length, dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1][0] - pts[i][0];
      m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1);
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
    }
    return d;
  }
  var pt = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  function arcPath(cx, cy, r0, r1, a0, a1) {
    if (a1 - a0 >= Math.PI * 2 - 1e-6) a1 = a0 + Math.PI * 2 - 1e-4;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = pt(cx, cy, r1, a0), [x1, y1] = pt(cx, cy, r1, a1);
    let d = `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}`;
    if (r0 > 0) {
      const [x2, y2] = pt(cx, cy, r0, a1), [x3, y3] = pt(cx, cy, r0, a0);
      d += `L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
    } else d += `L${cx},${cy}Z`;
    return d;
  }
  function formatter(o) {
    const f2 = numberFormat(o), all = (v) => v == null ? phrase("No data") : f2(v);
    if (!o.format) all.short = numberFormat({ ...o, compact: true, decimals: -1 });
    return all;
  }
  function numberFormat(o) {
    const custom = o.format && get("format", o.format);
    if (typeof custom === "function") return (v) => String(custom(v, o));
    const opts = o.compact ? { notation: "compact", maximumFractionDigits: 1 } : {};
    if (o.decimals >= 0) {
      opts.minimumFractionDigits = o.decimals;
      opts.maximumFractionDigits = o.decimals;
    }
    let nf;
    try {
      nf = new Intl.NumberFormat(void 0, opts);
    } catch (e) {
      nf = { format: (v) => String(v) };
    }
    return (v) => o.prefix + nf.format(v) + o.suffix;
  }
  function s(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  var esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function axes(g, ax0) {
    const { w, h, pad, y, ticks, labels, x, fmt, grid = true, rotate = false, uneven } = g.ax = ax0;
    const ax = s("g", { class: "spark-chart__axis", "aria-hidden": "true" }, g);
    const tf = fmt.short && ticks.some((t) => fmt(t).length > 8) ? fmt.short : fmt;
    for (const t of ticks) {
      const yy = y(t);
      if (grid) s("line", { x1: pad.l, x2: w - pad.r, y1: yy, y2: yy, class: "spark-chart__grid" }, ax);
      s("text", { x: pad.l - 8, y: yy, "text-anchor": "end", "dominant-baseline": "middle" }, ax).textContent = tf(t);
    }
    if (labels && x && uneven) {
      const put = (l, i, half = l.length * 3.4) => {
        s("text", { x: Math.max(half, Math.min(w - half, x(i))), y: h - pad.b + 18, "text-anchor": "middle" }, ax).textContent = l;
      };
      const n = labels.length - 1, wide = (l) => l.length * 6.8 + 12;
      let end = x(0) + wide(labels[0]) / 2 + 12;
      const stop = w - wide(labels[n]);
      put(labels[0], 0);
      if (n) put(labels[n], n);
      labels.forEach((l, i) => {
        if (!i || i === n || x(i) - wide(l) / 2 < end - 12 || x(i) + wide(l) / 2 > Math.min(stop, x(n) - wide(labels[n]) / 2)) return;
        put(l, i);
        end = x(i) + wide(l) / 2 + 12;
      });
    } else if (labels && x) {
      const every = Math.ceil(labels.length / Math.max(1, Math.floor((w - pad.l - pad.r) / 56)));
      labels.forEach((l, i) => {
        if (i % every) return;
        const t = s("text", { x: x(i), y: h - pad.b + 18, "text-anchor": rotate ? "end" : "middle" }, ax);
        if (rotate) t.setAttribute("transform", `rotate(-35 ${x(i)} ${h - pad.b + 18})`);
        t.textContent = l;
      });
    }
  }
  var goalList = (o) => o.background || !o.goals ? [] : String(o.goals).split("|").map((g) => {
    const [v, ...t] = g.split(":");
    return { v: num(v), t: t.join(":").trim() };
  }).filter((g) => g.v != null);
  var withGoals = (o, lo, hi) => {
    const v = goalList(o).map((g) => g.v);
    return [mn(v, lo), mx(v, hi)];
  };
  var labelSpots = (ch = 6.8, lh = 13) => {
    const taken = [];
    return (x, y, text) => {
      const r = String(text).length * ch / 2 + 2;
      if (taken.some((q) => Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - y) < lh)) return false;
      taken.push([x, y, r]);
      return true;
    };
  };
  var GEO = { rect: ["x", "y", "width", "height"], circle: ["cx", "cy", "r"], line: ["x1", "y1", "x2", "y2"], path: ["d"] };
  var SKIP = ".spark-chart__axis,defs,clipPath,.spark-chart__brush";
  var marksOf = (root) => [...root.querySelectorAll("rect,circle,line,path")].filter((n) => !n.closest(SKIP));
  function snapshot(root) {
    const all = marksOf(root);
    if (!all.length || all.length > 1500) return null;
    const cnt = {}, out = /* @__PURE__ */ new Map();
    all.forEach((n) => {
      const t = n.localName;
      out.set(t + (cnt[t] = (cnt[t] || 0) + 1), GEO[t].map((a) => n.getAttribute(a)));
    });
    return out;
  }
  var TOK = /-?\d*\.?\d+(?:[eE][-+]?\d+)?|[a-zA-Z]/g;
  var isCmd = (t) => /[a-zA-Z]/.test(t);
  function pathMix(a, b) {
    const A = (a || "").match(TOK) || [], B = (b || "").match(TOK) || [];
    if (!A.length || A.length !== B.length) return null;
    let cmd = "", ai = 0;
    const plan = [];
    for (let i = 0; i < A.length; i++) {
      if (isCmd(A[i]) !== isCmd(B[i]) || isCmd(A[i]) && A[i] !== B[i]) return null;
      if (isCmd(A[i])) {
        cmd = A[i];
        ai = 0;
        plan.push(A[i]);
        continue;
      }
      const flag = (cmd === "A" || cmd === "a") && (ai % 7 === 3 || ai % 7 === 4);
      plan.push(flag ? B[i] : [+A[i], +B[i]]);
      ai++;
    }
    return (u) => plan.map((p) => typeof p === "string" ? p : +(p[0] + (p[1] - p[0]) * u).toFixed(3)).join(" ");
  }
  function tweenFrom(root, prev, ms = 450) {
    const jobs = [], fades = [], cnt = {};
    marksOf(root).forEach((n) => {
      const t = n.localName, k = t + (cnt[t] = (cnt[t] || 0) + 1), from = prev.get(k), A = GEO[t];
      if (!from) {
        fades.push(n);
        return;
      }
      const to = A.map((a) => n.getAttribute(a));
      if (t === "path") {
        if (from[0] === to[0]) return;
        const mix = pathMix(from[0], to[0]);
        if (!mix) fades.push(n);
        else jobs.push((u) => n.setAttribute("d", u >= 1 ? to[0] : mix(u)));
      } else {
        const f2 = from.map(Number), e = to.map(Number);
        if (f2.some((v) => !Number.isFinite(v)) || e.some((v) => !Number.isFinite(v))) return;
        if (f2.every((v, i) => v === e[i])) return;
        jobs.push((u) => A.forEach((a, i) => n.setAttribute(a, u >= 1 ? to[i] : f2[i] + (e[i] - f2[i]) * u)));
      }
    });
    fades.forEach((n) => {
      try {
        n.animate({ opacity: [0, 1] }, { duration: ms, easing: "ease-out" });
      } catch (e) {
      }
    });
    if (!jobs.length) return () => {
    };
    jobs.forEach((j) => j(0));
    let id = 0, t0 = 0;
    const step = (now) => {
      t0 = t0 || now;
      const p = Math.min(1, (now - t0) / ms), u = 1 - Math.pow(1 - p, 3);
      jobs.forEach((j) => j(u));
      id = p < 1 ? requestAnimationFrame(step) : 0;
    };
    id = requestAnimationFrame(step);
    return () => {
      if (id) {
        cancelAnimationFrame(id);
        id = 0;
        jobs.forEach((j) => j(1));
      }
    };
  }
  function groupLegend(el, o, onToggle) {
    const box = document.createElement("div");
    box.className = "spark-chart__legend spark-chart__legend--groups";
    const hidden = /* @__PURE__ */ new Set();
    let sig = "";
    return {
      off: (key) => hidden.has(String(key)),
      set(items) {
        if (!o.legend || o.background || items.length < 2) {
          box.remove();
          sig = "";
          return;
        }
        const next = JSON.stringify(items);
        if (next === sig) return;
        sig = next;
        box.innerHTML = "";
        items.forEach((it) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "spark-chart__key";
          b.setAttribute("aria-pressed", String(!hidden.has(String(it.key))));
          b.style.setProperty("--spark-key", it.color);
          b.textContent = it.label;
          b.addEventListener("click", () => {
            const k = String(it.key);
            hidden.has(k) ? hidden.delete(k) : hidden.add(k);
            if (hidden.size >= items.length) hidden.delete(k);
            b.setAttribute("aria-pressed", String(!hidden.has(k)));
            onToggle();
          });
          box.appendChild(b);
        });
        el.appendChild(box);
      },
      destroy() {
        box.remove();
      }
    };
  }
  var uid = 0;
  function pinch(el, start, move) {
    const P = /* @__PURE__ */ new Map();
    let last;
    const read = () => {
      const [a, b] = [...P.values()];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))];
    };
    const hold = (id) => {
      try {
        el.setPointerCapture(id);
      } catch (e) {
      }
    };
    const drop = (e) => {
      P.delete(e.pointerId);
    };
    const offs = [
      on(el, "pointerdown", (e) => {
        if (e.pointerType !== "touch") return;
        if (e.isPrimary) P.clear();
        if (P.size > 1) return e.stopImmediatePropagation();
        P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size < 2) return;
        e.stopImmediatePropagation();
        [...P.keys()].forEach(hold);
        last = read();
        start();
      }, true),
      on(el, "pointermove", (e) => {
        if (!P.has(e.pointerId)) return;
        P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size < 2) return;
        e.stopImmediatePropagation();
        const n = read(), was = last;
        last = n;
        move(was, n, n[2] / was[2]);
      }, true),
      on(window, "pointerup", drop),
      on(window, "pointercancel", drop),
      on(el, "touchmove", (e) => {
        if (P.size > 1 && e.cancelable) e.preventDefault();
      }, { passive: false })
      // not a page scroll or page zoom
    ];
    return () => offs.forEach((f2) => f2());
  }
  function chart(el, o, draw) {
    const id = "spark-c" + ++uid;
    const restore = { pos: el.style.position, iso: el.style.isolation };
    const deco = o.background;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    if (deco) el.style.isolation = "isolate";
    const wrap3 = document.createElement("div");
    wrap3.className = "spark-chart__wrap" + (deco ? " spark-chart__wrap--bg" : "");
    if (deco) wrap3.setAttribute("aria-hidden", "true");
    const svg = s("svg", { class: "spark-chart__svg", role: deco ? null : "img", "aria-labelledby": deco ? null : id + "-t", focusable: "false" });
    const title = s("title", { id: id + "-t" }, svg);
    wrap3.appendChild(svg);
    const tip = document.createElement("div");
    tip.className = "spark-chart__tip";
    tip.setAttribute("role", "status");
    tip.hidden = true;
    const legend = document.createElement("div");
    legend.className = "spark-chart__legend";
    const sr = document.createElement("ul");
    sr.className = "spark-chart__sr";
    if (deco) el.prepend(wrap3);
    else el.append(wrap3, tip, legend, sr);
    el.classList.add("spark-chart");
    let data = parseData(el, o);
    const hidden = /* @__PURE__ */ new Set();
    let view = null, drag = null, swallow = false, endTween = () => {
    };
    let head = 0, tail = 0;
    let marks = [], active = -1, w = 0, h = 0, played = !o.animate || !motionOK();
    const fmt = formatter(o);
    const zoomOn = !!o.zoom && !deco && !!draw.zoomable;
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "spark-chart__reset";
    reset.hidden = true;
    reset.textContent = phrase("Reset zoom");
    if (zoomOn) {
      wrap3.appendChild(reset);
      el.classList.add("spark-chart--zoom");
    }
    const name = () => o.title || el.getAttribute("aria-label") || (el.querySelector("h1,h2,h3,h4,h5,h6,figcaption") || {}).textContent || phrase("Chart");
    let lit = null;
    const light = () => {
      if (lit === null) return;
      const has = (m) => m.label === lit || m.series === lit, any = marks.some(has);
      marks.forEach((m) => {
        if (m.node) {
          m.node.classList.toggle("is-dim", any && !has(m));
          m.node.classList.toggle("is-active", any && has(m));
        }
      });
    };
    const tell = (d) => el.dispatchEvent(new CustomEvent("spark:hover", { bubbles: true, detail: d }));
    function render(again) {
      endTween();
      if (again !== 2) head = tail = 0;
      w = Math.max(16, el.clientWidth);
      h = deco ? Math.max(20, el.clientHeight) : draw.height && draw.height(w, data) || o.height || el.clientHeight || 260;
      svg.setAttribute("viewBox", `0 ${-head} ${w} ${h}`);
      svg.setAttribute("width", w);
      svg.setAttribute("height", h);
      w -= tail;
      h -= head;
      [...svg.childNodes].forEach((n) => n !== title && n.remove());
      title.textContent = name();
      const visible = draw.legendByLabel ? data.series.map((s0, i) => ({ ...s0, index: i })) : data.series.map((s0, i) => ({ ...s0, index: i })).filter((x) => !hidden.has(x.index));
      const colors = palette(el, o, data.series.length).map((c, i) => data.series[i] && data.series[i].color || c);
      const g = s("g", { class: "spark-chart__plot" + (played ? " is-in" : "") }, svg);
      marks = draw({ el, svg, g, w, h, o, data, visible, hidden, colors, fmt, deco, again, view }) || [];
      const over = g.ax && (o.goals || o.notes) && get("chart-part", "over");
      const [up, side, goals] = over ? over({ g, o, marks, full: w + tail, view }) : [0, 0, ""];
      if (again !== 2 && (up > 0 || side > 0)) {
        head = Math.max(0, up);
        tail = Math.max(0, side);
        return render(2);
      }
      if (marks.length > 1e3) g.classList.add("is-in");
      reset.hidden = !view;
      if (!deco) {
        sr.innerHTML = marks.slice(0, 200).map((m) => {
          var _a;
          return `<li>${esc(m.label)}${m.series ? " (" + esc(m.series) + ")" : ""}: ${esc((_a = m.valueText) != null ? _a : fmt(m.value))}${m.note ? ". " + esc(m.note) : ""}</li>`;
        }).join("") + goals + (marks.length > 200 ? `<li>${esc(phrase("{0} more values not listed", marks.length - 200))}</li>` : "");
        svg.setAttribute("tabindex", marks.length ? "0" : "-1");
      }
      light();
    }
    function renderLegend() {
      legend.innerHTML = "";
      if (deco || !o.legend || data.series.length < 2 && !draw.legendByLabel) return;
      const colors = palette(el, o, Math.max(data.series.length, data.labels.length));
      const items = draw.legendByLabel ? data.labels : data.series.map((x) => x.name);
      items.forEach((label, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "spark-chart__key";
        b.setAttribute("aria-pressed", String(!hidden.has(i)));
        b.style.setProperty("--spark-key", data.series[i] && data.series[i].color || colors[i]);
        b.textContent = label;
        b.addEventListener("click", () => {
          hidden.has(i) ? hidden.delete(i) : hidden.add(i);
          if (hidden.size >= items.length) hidden.delete(i);
          b.setAttribute("aria-pressed", String(!hidden.has(i)));
          render(true);
        });
        legend.appendChild(b);
      });
    }
    function show(i) {
      var _a;
      if (deco) return;
      const m = marks[i], was = marks[active];
      if (!m) return hide();
      active = i;
      if (was && was.node) was.node.classList.remove("is-active");
      const rel = new Set(m.rel || []);
      if (marks.length <= 1e3) marks.forEach((k, j) => k.node && k.node.classList.toggle("is-dim", j !== i && !rel.has(j) && (m.group == null || k.group !== m.group)));
      if (m.node) m.node.classList.add("is-active");
      if (draw.onShow) draw.onShow(m);
      tell({ label: m.label, series: m.series, value: m.value });
      if (!o.tooltip) return;
      tip.innerHTML = m.html || `<strong>${esc(m.label)}</strong>${m.series ? `<span>${esc(m.series)}</span>` : ""}<b>${esc((_a = m.valueText) != null ? _a : fmt(m.value))}</b>`;
      if (m.note) tip.innerHTML += `<em>${esc(m.note)}</em>`;
      tip.hidden = false;
      const r = el.getBoundingClientRect(), sv = svg.getBoundingClientRect();
      const x = sv.left - r.left + m.x * (sv.width / (w + tail)), y = sv.top - r.top + (m.y + head) * (sv.height / (h + head));
      tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, x - tip.offsetWidth / 2)) + "px";
      const above = r.top + y - tip.offsetHeight - 10 > 0;
      tip.style.top = (above ? y - tip.offsetHeight - 10 : y + 14) + "px";
    }
    function hide() {
      if (active >= 0) tell(null);
      active = -1;
      tip.hidden = true;
      marks.forEach((k) => k.node && k.node.classList.remove("is-dim", "is-active"));
      if (draw.onShow) draw.onShow(null);
      light();
    }
    const nearest = (px, py) => {
      let best = -1, bd = Infinity;
      marks.forEach((m, i) => {
        if (m.skip) return;
        if (m.hit && m.hit(px, py)) {
          bd = -1;
          best = i;
          return;
        }
        if (bd < 0) return;
        const d = m.xOnly ? Math.abs(m.x - px) : Math.hypot(m.x - px, m.y - py);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return bd === -1 || bd < (draw.radius || 48) ? best : -1;
    };
    const pos = (e) => {
      const r = svg.getBoundingClientRect();
      return [(e.clientX - r.left) * ((w + tail) / r.width), (e.clientY - r.top) * ((h + head) / r.height) - head];
    };
    const offs = [];
    if (!deco) {
      const move = rafThrottle((e) => {
        if (drag && drag.rect) return;
        const i = nearest(...pos(e));
        if (i < 0) hide();
        else if (i !== active) show(i);
      });
      offs.push(
        on(svg, "pointermove", move),
        on(svg, "pointerleave", () => {
          move.cancel();
          hide();
        }),
        () => move.cancel(),
        on(svg, "click", (e) => {
          if (swallow) {
            swallow = false;
            return;
          }
          const i = nearest(...pos(e));
          if (i >= 0) select(i);
        }),
        on(svg, "keydown", (e) => {
          if (!marks.length) return;
          const k = e.key;
          const nxt = (i, d) => {
            for (let q = 0; q < marks.length; q++) {
              i = (i + d + marks.length) % marks.length;
              if (!marks[i].skip) return i;
            }
            return -1;
          };
          if (k === "ArrowRight" || k === "ArrowDown") show(nxt(active, 1));
          else if (k === "ArrowLeft" || k === "ArrowUp") show(nxt(Math.max(active, 0), -1));
          else if (k === "Home") show(nxt(-1, 1));
          else if (k === "End") show(nxt(marks.length, -1));
          else if ((k === "Enter" || k === " ") && active >= 0) select(active);
          else if (k === "Escape") {
            hide();
            if (view) setView(null);
          } else return;
          e.preventDefault();
        }),
        on(svg, "blur", hide)
      );
    }
    function setView(v) {
      if (v && v[1] - v[0] > 0.999) v = null;
      view = v;
      hide();
      render(true);
    }
    const frac = (px) => {
      const p = draw.plot, a = view ? view[0] : 0, b = view ? view[1] : 1;
      return a + (px - p.l) / (p.r - p.l) * (b - a);
    };
    if (zoomOn) {
      const clampX = (px) => Math.max(draw.plot.l, Math.min(draw.plot.r, px));
      const stop = () => {
        if (drag && drag.rect) drag.rect.remove();
        drag = null;
      };
      const zoomAt = (px0, px1, k) => {
        const p = draw.plot, a = view ? view[0] : 0, b = view ? view[1] : 1, span = Math.max(0.01, Math.min(1, (b - a) / k));
        const a2 = Math.max(0, Math.min(1 - span, frac(clampX(px0)) - (clampX(px1) - p.l) / (p.r - p.l) * span));
        setView([a2, a2 + span]);
      };
      const at = (q) => pos({ clientX: q[0], clientY: q[1] })[0];
      offs.push(
        pinch(svg, () => {
          stop();
          hide();
        }, (q0, q1, k) => {
          if (draw.plot) zoomAt(at(q0), at(q1), k);
        }),
        on(reset, "click", () => setView(null)),
        on(svg, "dblclick", () => view && setView(null)),
        on(svg, "pointerdown", (e) => {
          const p = draw.plot;
          if (e.button || !p || !(p.r > p.l)) return;
          const [px, py] = pos(e);
          if (px < p.l || px > p.r || py < p.t || py > p.b) return;
          swallow = false;
          drag = { x: px, rect: null };
          try {
            svg.setPointerCapture(e.pointerId);
          } catch (err) {
          }
        }),
        on(svg, "pointermove", (e) => {
          if (!drag) return;
          const x = clampX(pos(e)[0]), p = draw.plot;
          if (!drag.rect) {
            if (Math.abs(x - drag.x) < 6) return;
            drag.rect = s("rect", { class: "spark-chart__brush", y: p.t, height: Math.max(0, p.b - p.t) }, svg);
            hide();
          }
          drag.rect.setAttribute("x", Math.min(x, drag.x));
          drag.rect.setAttribute("width", Math.abs(x - drag.x));
        }),
        on(svg, "pointerup", (e) => {
          if (!drag) return;
          const d = drag, x = clampX(pos(e)[0]);
          stop();
          if (d.rect && Math.abs(x - d.x) >= 6) {
            swallow = true;
            const a = frac(Math.min(x, d.x)), b = frac(Math.max(x, d.x));
            setView([a, Math.max(b, a + 0.01)]);
          }
        }),
        on(svg, "pointercancel", stop),
        on(svg, "wheel", (e) => {
          if (!(e.ctrlKey || e.metaKey) || !draw.plot) return;
          e.preventDefault();
          const x = pos(e)[0];
          zoomAt(x, x, Math.pow(1.005, -Math.max(-100, Math.min(100, e.deltaY))));
        }, { passive: false })
      );
    }
    function select(i) {
      var _a;
      const m = marks[i];
      el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { index: (_a = m.index) != null ? _a : i, label: m.label, value: m.value, series: m.series } }));
    }
    offs.push(on(el, "spark:redraw", () => render(true)));
    offs.push(on(el, "spark:highlight", (e) => {
      lit = e.detail == null ? null : String(e.detail);
      hide();
    }));
    offs.push(on(el, "spark:data", (e) => {
      const d = e.detail || {};
      data = parseData(el, { ...o, update: d, labels: Array.isArray(d.labels) ? d.labels : [] });
      hidden.clear();
      view = null;
      const plot = svg.querySelector(".spark-chart__plot"), prev = o.animate && played && motionOK() && plot ? snapshot(plot) : null;
      renderLegend();
      render(true);
      if (prev) endTween = tweenFrom(svg.querySelector(".spark-chart__plot"), prev);
    }));
    const onResize = rafThrottle(() => {
      if (Math.abs(el.clientWidth - w - tail) > 1 || deco && Math.abs(el.clientHeight - h) > 1) render(true);
    });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(el);
    const feed = (d) => el.dispatchEvent(new CustomEvent("spark:data", { detail: d }));
    let gone = false;
    if (o.csv && isUrl(o.csv)) fetch(o.csv).then((r) => r.text()).then((t) => {
      const d = !gone && fromCSV(t);
      if (d) feed(d);
    }).catch((e) => console.warn("[spark] chart csv", e));
    const src = o.live && get("chart-source", o.live);
    if (typeof src === "function") {
      try {
        const c = src((d) => {
          if (!gone) feed(d);
        }, el);
        if (typeof c === "function") offs.push(c);
      } catch (e) {
        console.warn("[spark] chart source", e);
      }
    }
    renderLegend();
    render(false);
    let stopVis = () => {
    };
    const play = () => {
      played = true;
      svg.querySelectorAll(".spark-chart__plot").forEach((p) => p.classList.add("is-in"));
      stopVis();
    };
    offs.push(on(document, "spark:print", play));
    if (!played) stopVis = onVisible(el, (vis, e) => {
      if (vis && (e.intersectionRatio >= 0.25 || e.intersectionRect.height >= innerHeight * 0.25)) play();
    }, "0px", [0, 0.01, 0.05, 0.1, 0.25]);
    return () => {
      gone = true;
      offs.forEach((f2) => f2());
      stopVis();
      onResize.cancel();
      endTween();
      el.classList.remove("spark-chart--zoom");
      if (ro) ro.disconnect();
      wrap3.remove();
      tip.remove();
      legend.remove();
      sr.remove();
      el.classList.remove("spark-chart");
      el.style.position = restore.pos;
      el.style.isolation = restore.iso;
    };
  }

  // src/charts/diagram-blueprint.js
  var LANES = ["Evidence", "Customer actions", "Frontstage", "Backstage", "Support"];
  var LINES = ["1:Line of interaction", "2:Line of visibility", "3:Line of internal interaction"];
  var OP = /^([\w-]+)\s*(~?>)\s*([\w-]+)$/;
  var uid2 = 0;
  var diagram_blueprint_default = {
    name: "diagram-blueprint",
    selector: ".spark-diagram-blueprint",
    lazy: true,
    defaults: { lanes: [], steps: [], lines: [], edges: "", title: "" },
    init(el, o) {
      const cards = [...el.querySelectorAll(":scope > [data-spark-lane]")];
      if (!cards.length) return;
      const custom = o.lanes.length > 0;
      const lanes = custom ? o.lanes : LANES;
      const lines = (o.lines.length || custom ? o.lines : LINES).map((l) => {
        const m = String(l).match(/^(\d+)\s*:\s*(.*)$/);
        return m && [+m[1], m[2]];
      }).filter(Boolean);
      const laneOf = (c) => {
        const v = c.getAttribute("data-spark-lane").trim(), i = lanes.findIndex((n) => n.toLowerCase() === v.toLowerCase());
        return i >= 0 ? i : Math.min(lanes.length, Math.max(1, parseInt(v, 10) || 1)) - 1;
      };
      const raw = (c) => (c.getAttribute("data-spark-step") || "1").trim();
      let steps = o.steps.slice();
      if (!steps.length) {
        const n = Math.max(1, ...cards.map((c) => parseInt(raw(c), 10) || 1));
        steps = Array.from({ length: Math.min(n, 60) }, (_, i) => String(i + 1));
      }
      const stepOf = (c) => {
        const v = raw(c), i = steps.findIndex((n) => n.toLowerCase() === v.toLowerCase());
        return i >= 0 ? i : Math.min(steps.length, Math.max(1, parseInt(v, 10) || 1)) - 1;
      };
      const pos = cards.map((c) => [laneOf(c), stepOf(c)]);
      const used = /* @__PURE__ */ new Map(), sub = cards.map((_, i) => {
        const k = pos[i].join();
        const n = used.get(k) || 0;
        used.set(k, n + 1);
        return n;
      });
      const rows = lanes.map((_, l) => Math.max(1, ...cards.map((_c, i) => pos[i][0] === l ? sub[i] + 1 : 0)));
      const r0 = [];
      rows.reduce((a, n, l) => {
        r0[l] = a;
        return a + n;
      }, 2);
      const made = [];
      const mk = (cls, text, area) => {
        const n = document.createElement("div");
        n.className = cls;
        n.style.gridArea = area;
        if (text != null) n.textContent = text;
        el.appendChild(n);
        made.push(n);
        return n;
      };
      const S = steps.length;
      steps.forEach((t, i) => mk("spark-bp__step", t, `1 / ${i + 2}`));
      lanes.forEach((t, l) => {
        mk("spark-bp__band" + (l % 2 ? " is-alt" : ""), null, `${r0[l]} / 1 / span ${rows[l]} / -1`);
        mk("spark-bp__lane", t, `${r0[l]} / 1 / span ${rows[l]} / 2`);
      });
      lines.forEach(([after, text]) => {
        if (after < 1 || after >= lanes.length) return;
        const r = mk("spark-bp__rule", null, `${r0[after]} / 1 / span 1 / -1`);
        r.setAttribute("aria-hidden", "true");
        r.appendChild(document.createElement("span")).textContent = text;
      });
      const saved = cards.map((c) => c.style.gridArea);
      cards.forEach((c, i) => {
        c.classList.add("spark-bp__card");
        c.style.gridArea = `${r0[pos[i][0]] + sub[i]} / ${pos[i][1] + 2}`;
      });
      el.style.setProperty("--spark-bp-cols", S);
      const label = o.title || el.getAttribute("aria-label");
      const wasRole = el.getAttribute("role"), wasLabel = el.getAttribute("aria-label");
      if (!wasRole) el.setAttribute("role", "group");
      if (label) el.setAttribute("aria-label", label);
      const pos0 = getComputedStyle(el).position === "static" ? el.style.position || "" : null;
      if (pos0 !== null) el.style.position = "relative";
      el.classList.add("spark-blueprint-on");
      const byId = new Map(cards.filter((c) => c.id).map((c) => [c.id, c]));
      const E = String(o.edges).split("|").map((p) => p.trim().match(OP)).filter((m) => m && byId.has(m[1]) && byId.has(m[3]) && m[1] !== m[3]);
      const mid = "spark-bp" + ++uid2;
      let svg = null, sr = null;
      if (E.length) {
        svg = s("svg", { class: "spark-bp__links", "aria-hidden": "true", focusable: "false" });
        const mrk = s("marker", { id: mid, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, s("defs", {}, svg));
        s("path", { d: "M0,1 L10,5 L0,9 z", fill: "currentColor" }, mrk);
        const paths = E.map((m) => s("path", { class: "spark-bp__edge", fill: "none", "marker-end": `url(#${mid})`, "stroke-dasharray": m[2] === "~>" ? "5 4" : null }, svg));
        el.prepend(svg);
        sr = document.createElement("ul");
        sr.className = "spark-bp__sr";
        E.forEach((m) => {
          const li = document.createElement("li");
          li.textContent = `${byId.get(m[1]).textContent.trim()} \u2192 ${byId.get(m[3]).textContent.trim()}`;
          sr.appendChild(li);
        });
        el.appendChild(sr);
        var draw = () => {
          const W = el.scrollWidth, H = el.scrollHeight;
          svg.setAttribute("width", W);
          svg.setAttribute("height", H);
          svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
          const R = (n) => ({ l: n.offsetLeft, t: n.offsetTop, r: n.offsetLeft + n.offsetWidth, b: n.offsetTop + n.offsetHeight });
          E.forEach((m, i) => {
            const a = R(byId.get(m[1])), b = R(byId.get(m[3])), ay = (a.t + a.b) / 2, by = (b.t + b.b) / 2, ax = (a.l + a.r) / 2, bx = (b.l + b.r) / 2;
            let d;
            if (Math.abs(ax - bx) < 6) d = b.t >= a.b ? `M${ax},${a.b}V${b.t}` : `M${ax},${a.t}V${b.b}`;
            else if (b.l >= a.r) {
              const x = a.r + 12;
              d = Math.abs(ay - by) < 2 ? `M${a.r},${ay}H${b.l}` : `M${a.r},${ay}H${x}V${by}H${b.l}`;
            } else if (b.r <= a.l) {
              const x = a.l - 12;
              d = Math.abs(ay - by) < 2 ? `M${a.l},${ay}H${b.r}` : `M${a.l},${ay}H${x}V${by}H${b.r}`;
            } else d = `M${ax},${a.b}V${b.t}`;
            paths[i].setAttribute("d", d);
          });
        };
        var rs = rafThrottle(draw);
        draw();
      }
      const ro = svg && typeof ResizeObserver !== "undefined" ? new ResizeObserver(rs) : null;
      ro && ro.observe(el);
      return () => {
        ro && ro.disconnect();
        rs && rs.cancel();
        made.forEach((n) => n.remove());
        svg && svg.remove();
        sr && sr.remove();
        cards.forEach((c, i) => {
          c.style.gridArea = saved[i];
          c.classList.remove("spark-bp__card");
        });
        el.style.removeProperty("--spark-bp-cols");
        if (pos0 !== null) el.style.position = pos0;
        if (!wasRole) el.removeAttribute("role");
        if (wasLabel == null) el.removeAttribute("aria-label");
        else el.setAttribute("aria-label", wasLabel);
        el.classList.remove("spark-blueprint-on");
      };
    }
  };

  // src/charts/diagram-cycle.js
  var wrap = (t, n) => {
    const out = [];
    let l = "";
    String(t).split(/\s+/).forEach((wd) => {
      if (l && (l + " " + wd).length > n) {
        out.push(l);
        l = wd;
      } else l = l ? l + " " + wd : wd;
    });
    if (l) out.push(l);
    return out.slice(0, 3);
  };
  var descs = (d) => {
    const a = Array.isArray(d) ? d : d && (d.items || d.descriptions);
    return Array.isArray(a) ? a.map((q) => {
      var _a, _b;
      return (_b = q && typeof q === "object" ? (_a = q.desc) != null ? _a : q.description : q) != null ? _b : "";
    }) : [];
  };
  var diagram_cycle_default = {
    name: "diagram-cycle",
    selector: ".spark-diagram-cycle",
    lazy: true,
    defaults: { ...COMMON, height: 340, legend: false, descriptions: [], center: "", numbers: true, flow: true, start: 0 },
    init(el, o) {
      let raw = null;
      try {
        const j = el.querySelector(':scope > script[type="application/json"]');
        const t = (o.data || "").trim() || (j ? j.textContent : "");
        if (t && /^[[{]/.test(t)) raw = JSON.parse(t);
      } catch (e) {
      }
      const off = on(el, "spark:data", (e) => {
        raw = e.detail;
      });
      const draw = ({ g, w, h, data, deco }) => {
        const L = data.labels, n = L.length;
        if (!n) return [];
        const D = descs(raw), pal = palette(el, o, n), small = !deco && w < 360, nr = deco ? 12 : small ? 15 : 20;
        const lw = deco ? 0 : Math.min(120, w * (small ? 0.2 : 0.24)), top = deco ? 0 : 22;
        const R = Math.max(24, Math.min(w / 2 - nr - lw - 6, h / 2 - nr - top));
        const cx = w / 2, cy = h / 2, a0 = o.start * Math.PI / 180, step = Math.PI * 2 / n;
        const ang = (i) => a0 + i * step;
        const P = (i) => pt(cx, cy, R, ang(i));
        if (!deco) {
          s("circle", { cx, cy, r: R, fill: "none", class: "spark-chart__grid spark-chart__fade" }, g);
          if (o.center) {
            const ls = String(o.center).split("|").flatMap((l) => wrap(l.trim(), Math.max(6, Math.floor((R - nr - 6) * 2 / 8.2))));
            const room = (R - nr - 4) * 2, fits = ls.length * 18 <= room && Math.max(...ls.map((l) => l.length)) * 7.6 <= room;
            const t = fits && s("text", { x: cx, y: cy - (ls.length - 1) * 9, "text-anchor": "middle", class: "spark-chart__value spark-cyc__c spark-chart__fade" }, g);
            if (fits) ls.forEach((l, q) => {
              const sp = s("tspan", { x: cx, dy: q ? 18 : 0, "dominant-baseline": "middle" }, t);
              sp.textContent = l.trim();
            });
          }
        }
        if (n > 1) for (let i = 0; i < n; i++) {
          const gapA = (nr + 7) / R, s0 = ang(i) + gapA, s1 = ang(i + 1) - gapA;
          if (s1 <= s0) continue;
          const [x0, y0] = pt(cx, cy, R, s0), [x1, y1] = pt(cx, cy, R, s1);
          const col = "var(--spark-chart-text)";
          s("path", { d: `M${x0},${y0}A${R},${R} 0 ${s1 - s0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`, fill: "none", stroke: col, "stroke-width": 1.75, "stroke-linecap": "round", class: "spark-cyc__a spark-chart__fade" + (o.flow && !deco ? " spark-cyc__flow" : ""), style: `--i:${i + n}` }, g);
          const tx = Math.cos(s1), ty = Math.sin(s1), px = -ty, py = tx, k = 5;
          s("path", { d: `M${x1 + tx * 2},${y1 + ty * 2}L${x1 - tx * k + px * k * 0.8},${y1 - ty * k + py * k * 0.8}M${x1 + tx * 2},${y1 + ty * 2}L${x1 - tx * k - px * k * 0.8},${y1 - ty * k - py * k * 0.8}`, fill: "none", stroke: col, "stroke-width": 1.75, "stroke-linecap": "round", class: "spark-chart__fade", style: `--i:${i + n}` }, g);
        }
        return L.map((label, i) => {
          const [x, y] = P(i), sn = Math.sin(ang(i)), cs = -Math.cos(ang(i));
          const node = s("circle", { cx: x, cy: y, r: nr, fill: pal[i], stroke: "var(--sh-surface,#fff)", "stroke-width": 2, class: "spark-chart__mark spark-chart__fade", style: `--i:${i}` }, g);
          if (!deco) {
            const t = s("text", { x, y, "text-anchor": "middle", "dominant-baseline": "central", class: "spark-cyc__num spark-chart__fade", style: `--i:${i}` }, g);
            t.textContent = o.numbers ? i + 1 : "";
            const anchor = sn > 0.3 ? "start" : sn < -0.3 ? "end" : "middle", ox = x + sn * (nr + 8) * (anchor === "middle" ? 0 : 1);
            const ls = wrap(label, Math.max(8, Math.floor(lw / 6.6))), lh = 14;
            const ly = cs < -0.3 ? y - nr - 10 - (ls.length - 1) * lh : cs > 0.3 ? y + nr + 14 : y - (ls.length - 1) * lh / 2;
            const e = s("text", { x: ox, y: ly, "text-anchor": anchor, "dominant-baseline": "middle", class: "spark-cyc__l spark-chart__fade", style: `--i:${i + 1}` }, g);
            ls.forEach((l, q) => {
              const sp = s("tspan", { x: ox, dy: q ? lh : 0 }, e);
              sp.textContent = l;
            });
          }
          const d = D[i] ? String(D[i]) : o.descriptions[i] || "";
          return {
            x,
            y,
            label,
            value: i + 1,
            valueText: d || phrase("Step {0} of {1}", i + 1, n),
            node,
            index: i,
            hit: (px, py) => Math.hypot(px - x, py - y) <= nr + 8,
            html: `<strong>${i + 1}. ${esc(label)}</strong>` + (d ? `<span style="white-space:normal;max-inline-size:16rem">${esc(d)}</span>` : "")
          };
        });
      };
      draw.radius = 1e-3;
      const stop = chart(el, o, draw);
      return () => {
        off();
        stop();
      };
    }
  };

  // src/charts/diagram-fishbone.js
  var own = (li) => [...li.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
  var norm = (d) => {
    d = d && typeof d === "object" ? d : {};
    return { problem: d.problem != null ? String(d.problem) : "", causes: (Array.isArray(d.causes) ? d.causes : []).map((c) => ({ name: String(c && c.name != null ? c.name : c || ""), items: (c && Array.isArray(c.items) ? c.items : []).map(String) })) };
  };
  var wrap2 = (t, n) => {
    const out = [];
    let cur = "";
    String(t).split(/\s+/).forEach((w) => {
      if (cur && (cur + " " + w).length > n) {
        out.push(cur);
        cur = w;
      } else cur = (cur + " " + w).trim();
    });
    out.push(cur);
    return out.slice(0, 3);
  };
  var diagram_fishbone_default = {
    name: "diagram-fishbone",
    selector: ".spark-diagram-fishbone",
    lazy: true,
    defaults: { problem: "", data: "", colors: [], title: "" },
    init(el, o) {
      const ul = el.querySelector(":scope > ul");
      const read = () => {
        try {
          const j = el.querySelector(':scope > script[type="application/json"]');
          if (o.data.trim() || j) return norm(JSON.parse(o.data.trim() || j.textContent));
        } catch (e) {
          console.warn("[spark] fishbone data", e);
        }
        return { problem: "", causes: ul ? [...ul.children].map((li) => ({ name: own(li), items: [...li.querySelectorAll("li")].map(own).filter(Boolean) })) : [] };
      };
      let d = read();
      if (o.problem) d.problem = o.problem;
      let hidden = false;
      if (ul && !ul.hidden) {
        ul.hidden = true;
        hidden = true;
      }
      const prevRole = el.getAttribute("role"), prevLabel = el.getAttribute("aria-label");
      if (prevRole == null) el.setAttribute("role", "group");
      if (prevLabel == null) el.setAttribute("aria-label", o.title || phrase("Cause and effect diagram: {0}", d.problem));
      el.classList.add("spark-diagram");
      const svg = s("svg", { class: "spark-diagram__fish" });
      const sr = document.createElement("ul");
      sr.className = "spark-chart__sr spark-diagram__sr";
      el.append(svg, sr);
      let lastW = 0;
      const render = () => {
        const { problem, causes } = d, n = causes.length, k = Math.max(1, Math.ceil(n / 2)), HW = 150;
        lastW = el.clientWidth || 720;
        const LW = Math.max(lastW, 40 + HW + k * 165), slot = (LW - HW - 50) / k;
        const M = Math.max(2, ...causes.map((c) => c.items.length)), bh = Math.max(120, M * 25 + 46), dx = bh * 0.42, sy = bh + 46, H = sy * 2;
        const colors = palette(el, o, Math.max(n, 1)), maxC = Math.max(8, Math.floor((slot - 34) / 6.3));
        svg.setAttribute("viewBox", `0 0 ${LW} ${H}`);
        svg.textContent = "";
        s("line", { class: "spark-diagram__spine", x1: 16, y1: sy, x2: LW - HW, y2: sy }, svg);
        const head = s("g", { class: "spark-diagram__head" }, svg);
        s("rect", { x: LW - HW, y: sy - 36, width: HW, height: 72, rx: 14 }, head);
        const lines = wrap2(problem, 17), t = s("text", { x: LW - HW / 2, y: sy - (lines.length - 1) * 8 }, head);
        lines.forEach((ln, i) => {
          const sp = s("tspan", { x: LW - HW / 2, dy: i ? 16 : 0 }, t);
          sp.textContent = ln;
        });
        causes.forEach((c, i) => {
          const top = i % 2 === 0, j = i >> 1, sg = top ? -1 : 1, xa = LW - HW - 14 - j * slot, xe = xa - dx, ye = sy + sg * bh;
          const g = s("g", { class: "spark-diagram__bone", "data-i": i, tabindex: 0, role: "img", "aria-label": `${c.name}: ${c.items.join(", ")}`, style: `--c:${colors[i]};--i:${i}` }, svg);
          s("path", { class: "spark-diagram__hit", d: `M${xa},${sy}L${xe},${ye}` }, g);
          s("path", { class: "spark-diagram__bone-line", d: `M${xa},${sy}L${xe},${ye}` }, g);
          c.items.forEach((it, m) => {
            const tt = (m + 1) / (c.items.length + 1), bx = xa - dx * tt, by = sy + sg * bh * tt;
            s("line", { class: "spark-diagram__tick", x1: bx - 9, y1: by, x2: bx, y2: by }, g);
            const tx = s("text", { class: "spark-diagram__item", x: bx - 12, y: by }, g);
            tx.textContent = it.length > maxC ? it.slice(0, maxC - 1) + "\u2026" : it;
            if (it.length > maxC) s("title", {}, tx).textContent = it;
          });
          const w = Math.min(slot - 12, c.name.length * 7.6 + 26);
          const lb = s("g", { class: "spark-diagram__cat" }, g);
          s("rect", { x: xe - w / 2, y: ye - 14 + sg * 14, width: w, height: 28, rx: 14 }, lb);
          const ct = s("text", { x: xe, y: ye + sg * 14 }, lb);
          ct.textContent = c.name;
        });
        sr.innerHTML = `<li>${esc(problem)}</li>` + causes.map((c) => `<li>${esc(c.name)}: ${esc(c.items.join(", "))}</li>`).join("");
      };
      render();
      const nodeOf = (t) => t.closest && t.closest(".spark-diagram__bone");
      const hl = (g) => {
        svg.classList.toggle("is-focus", !!g);
        svg.querySelectorAll(".spark-diagram__bone").forEach((b) => b.classList.toggle("is-hl", b === g));
      };
      const select = (g) => {
        const c = d.causes[+g.dataset.i];
        el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { index: +g.dataset.i, label: c.name, items: c.items, problem: d.problem } }));
      };
      const resize = rafThrottle(() => {
        if (Math.abs(el.clientWidth - lastW) > 1) render();
      });
      const offs = [
        on(svg, "pointerover", (e) => hl(nodeOf(e.target))),
        on(svg, "pointerleave", () => hl(null)),
        on(svg, "focusin", (e) => hl(nodeOf(e.target))),
        on(svg, "focusout", () => hl(null)),
        on(svg, "click", (e) => {
          const g = nodeOf(e.target);
          g && select(g);
        }),
        on(svg, "keydown", (e) => {
          const g = nodeOf(e.target);
          if (g && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            select(g);
          }
        }),
        on(el, "spark:data", (e) => {
          d = norm(e.detail);
          render();
        })
      ];
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
      ro && ro.observe(el);
      return () => {
        resize.cancel();
        ro && ro.disconnect();
        offs.forEach((f2) => f2());
        svg.remove();
        sr.remove();
        if (hidden) ul.hidden = false;
        if (prevRole == null) el.removeAttribute("role");
        if (prevLabel == null) el.removeAttribute("aria-label");
        el.classList.remove("spark-diagram");
      };
    }
  };

  // src/charts/diagram-flow.js
  var OPS = /^([^<~=>:\s][^<~=>:]*?)\s*(<>|~>|=>|>)\s*([^:]+?)\s*(?::(.*))?$/;
  var CARD = /^(1|n|m|\*|0n|01)$/i;
  var NORM = { r: [1, 0], l: [-1, 0], b: [0, 1], t: [0, -1] };
  var OPP = { r: "l", l: "r", t: "b", b: "t" };
  var f = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  var dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  var uid3 = 0;
  function rounded(P, rad = 10) {
    let d = "M" + f(P[0]);
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1], l1 = dist(a, b), l2 = dist(b, c), r = Math.min(rad, l1 / 2, l2 / 2);
      if (!l1 || !l2) continue;
      d += "L" + f([b[0] + (a[0] - b[0]) * r / l1, b[1] + (a[1] - b[1]) * r / l1]) + "Q" + f(b) + " " + f([b[0] + (c[0] - b[0]) * r / l2, b[1] + (c[1] - b[1]) * r / l2]);
    }
    return d + "L" + f(P[P.length - 1]);
  }
  function rankOf(ids, edges) {
    const out = new Map(ids.map((i) => [i, []])), st = /* @__PURE__ */ new Map(), order = [], back = /* @__PURE__ */ new Set();
    edges.forEach((e) => out.has(e.a) && out.has(e.b) && out.get(e.a).push(e.b));
    const dfs = (u) => {
      st.set(u, 1);
      for (const v of out.get(u)) {
        if (st.get(v) === 1) back.add(u + ">" + v);
        else if (!st.get(v)) dfs(v);
      }
      st.set(u, 2);
      order.push(u);
    };
    ids.forEach((u) => st.get(u) || dfs(u));
    const r = new Map(ids.map((i) => [i, 0]));
    order.reverse().forEach((u) => out.get(u).forEach((v) => back.has(u + ">" + v) || r.set(v, Math.max(r.get(v), r.get(u) + 1))));
    return { r, back };
  }
  var diagram_flow_default = {
    name: "diagram-flow",
    selector: ".spark-diagram-flow",
    lazy: true,
    defaults: { edges: "", layout: "", direction: "TB", cols: 0, lanes: [], route: "orth", flow: false, colors: [], title: "" },
    init(el, o) {
      const undo = [];
      const put = (n, k, v) => k[0] === "-" ? v ? n.style.setProperty(k, v) : n.style.removeProperty(k) : n.style[k] = v;
      const set = (n, k, v) => {
        undo.push([n, k, k[0] === "-" ? n.style.getPropertyValue(k) : n.style[k]]);
        put(n, k, v);
      };
      const find = (id) => {
        try {
          return el.querySelector("#" + CSS.escape(id));
        } catch (e) {
          return null;
        }
      };
      const nameOf = (n) => (n.getAttribute("aria-label") || (n.querySelector(":scope > b") || n).textContent).replace(/\s+/g, " ").trim();
      const E = String(o.edges).split("|").map((p) => {
        const m = p.trim().match(OPS);
        return m && { a: m[1], b: m[3], op: m[2], label: (m[4] || "").trim() };
      }).filter(Boolean);
      const byId = /* @__PURE__ */ new Map(), nodes = /* @__PURE__ */ new Set();
      E.forEach((e) => [e.a, e.b].forEach((id) => {
        const n = find(id);
        if (n) {
          byId.set(id, n);
          nodes.add(n);
        }
      }));
      el.querySelectorAll("[data-spark-shape],[data-spark-lane]").forEach((n) => {
        nodes.add(n);
        if (n.id) byId.set(n.id, n);
      });
      const edges = E.filter((e) => byId.has(e.a) && byId.has(e.b) && e.a !== e.b);
      let restore = false;
      if (getComputedStyle(el).position === "static") {
        el.style.position = "relative";
        restore = true;
      }
      const iso0 = el.style.isolation;
      el.style.isolation = "isolate";
      const added = [];
      const addCls = (n, c) => {
        if (!n.classList.contains(c)) {
          n.classList.add(c);
          added.push([n, c]);
        }
      };
      addCls(el, "spark-diagram");
      const gridify = (c, cols) => {
        set(c, "display", "grid");
        set(c, "gridTemplateColumns", `repeat(${cols},minmax(min-content,1fr))`);
        set(c, "justifyItems", "center");
        set(c, "alignItems", "center");
      };
      const cell = (n, c, r, cs = 1, rs = 1) => {
        set(n, "gridColumn", `${c} / span ${cs}`);
        set(n, "gridRow", `${r} / span ${rs}`);
      };
      const lanes = o.lanes;
      if (lanes.length || o.layout === "auto") {
        const all = [...byId.keys()], boxes = [...el.querySelectorAll("[data-spark-group]")];
        const inside = new Map(boxes.map((W) => [W, all.filter((id) => byId.get(id) !== W && W.contains(byId.get(id)) && !byId.get(id).hasAttribute("data-spark-group"))]).filter((x) => x[1].length));
        const ids = all.filter((id) => !inside.has(byId.get(id)));
        const ends = (id) => inside.get(byId.get(id)) || [id];
        const links = edges.flatMap((e) => ends(e.a).flatMap((a) => ends(e.b).filter((x) => x !== a && !(ends(e.a).includes(x) || ends(e.b).includes(a))).map((x) => ({ a, b: x }))));
        const owner = (n) => {
          const p = n.parentElement.closest("[data-spark-group]");
          return inside.has(p) ? p : el;
        };
        const { r, back } = rankOf(ids, links);
        const R = Math.max(0, ...r.values());
        const layers = Array.from({ length: R + 1 }, () => []);
        ids.forEach((i) => layers[r.get(i)].push(i));
        const pos = /* @__PURE__ */ new Map(), fw = links.filter((e) => !back.has(e.a + ">" + e.b));
        const order = (li, down) => {
          const L = layers[li], b = new Map(L.map((id) => {
            const ns = fw.map((e) => down ? e.b === id ? e.a : null : e.a === id ? e.b : null).filter((x) => x != null);
            return [id, ns.length ? ns.reduce((a, x) => a + pos.get(x), 0) / ns.length : pos.get(id)];
          }));
          L.sort((x, y) => b.get(x) - b.get(y));
          L.forEach((id, k) => pos.set(id, k));
        };
        layers.forEach((L) => L.forEach((id, k) => pos.set(id, k)));
        for (let i = 0; i < 3; i++) {
          for (let l = 1; l <= R; l++) order(l, true);
          for (let l = R - 1; l >= 0; l--) order(l, false);
        }
        const unitsOf = (X) => [...ids.filter((id) => owner(byId.get(id)) === X).map((id) => ({ n: byId.get(id), ids: [id] })), ...[...inside].filter(([W]) => owner(W) === X).map(([W, m]) => ({ n: W, ids: m, box: true }))];
        const range = (L, m) => {
          const v = L.map((id) => m.get(id));
          return [Math.min(...v), Math.max(...v)];
        };
        const boxed = (W, cols, rows) => {
          set(W, "justifySelf", "stretch");
          set(W, "alignSelf", "stretch");
          gridify(W, cols);
          set(W, "gridTemplateRows", rows);
        };
        if (lanes.length) {
          const laneOf = (n) => {
            const h = n.closest("[data-spark-lane]"), v = h && el.contains(h) ? h.dataset.sparkLane : "", i = lanes.indexOf(v);
            return Math.min(lanes.length - 1, i >= 0 ? i : Math.max(0, (parseInt(v, 10) || 1) - 1));
          };
          const own3 = (id) => parseInt(byId.get(id).dataset.sparkCell, 10) || 0;
          const lane = new Map(ids.map((id) => [id, laneOf(byId.get(id))])), col = new Map(ids.map((id) => [id, own3(id) || r.get(id) + 1]));
          const settle = (X) => {
            const U = unitsOf(X), done = [];
            U.forEach((u) => {
              if (u.box) settle(u.n);
              u.fixed = !u.box && own3(u.ids[0]);
              u.l = range(u.ids, lane);
              u.c = range(u.ids, col);
              u.p = pos.get(u.ids[0]);
            });
            U.sort((a, b) => !!b.fixed - !!a.fixed || a.c[0] - b.c[0] || a.p - b.p).forEach((u) => {
              let d = 0;
              if (!u.fixed) {
                fw.forEach((e) => {
                  if (u.ids.includes(e.b) && !own3(e.a) && done.some((v) => v.ids.includes(e.a))) d = Math.max(d, col.get(e.a) + 1 - col.get(e.b));
                });
                while (done.some((v) => u.c[0] + d <= v.c[1] && u.c[1] + d >= v.c[0] && u.l[0] <= v.l[1] && u.l[1] >= v.l[0])) d++;
              }
              u.ids.forEach((id) => col.set(id, col.get(id) + d));
              u.c = [u.c[0] + d, u.c[1] + d];
              done.push(u);
            });
          };
          settle(el);
          const fill = (X, c0, l0) => unitsOf(X).forEach((u) => {
            if (u.n.parentElement !== X) return;
            const c = range(u.ids, col), l = range(u.ids, lane), cs = c[1] - c[0] + 1, rs = l[1] - l[0] + 1;
            cell(u.n, c[0] - c0 + 1, l[0] - l0 + 1, cs, rs);
            if (!u.box) return;
            boxed(u.n, cs, `repeat(${rs},minmax(0,1fr))`);
            set(u.n, "gridTemplateColumns", "subgrid");
            set(u.n, "gridTemplateRows", "subgrid");
            fill(u.n, c[0], l[0]);
          });
          fill(el, 1, 0);
          gridify(el, Math.max(R + 1, ...col.values()));
          set(el, "gridTemplateRows", `repeat(${lanes.length},minmax(var(--spark-lane-h,5.5rem),auto))`);
          addCls(el, "spark-diagram--lanes");
        } else {
          const LR = /^l/i.test(o.direction), rel = (id) => (pos.get(id) + 0.5) / layers[r.get(id)].length;
          const pack = (X) => {
            const U = unitsOf(X);
            U.forEach((u) => {
              u.in = u.box && pack(u.n);
              u.w = u.box ? u.in.w : 2;
              u.r = range(u.ids, r);
              u.k = u.ids.reduce((a, id) => a + rel(id), 0) / u.ids.length;
            });
            U.sort((a, b) => a.k - b.k);
            const hit = (a, b) => a.r[0] <= b.r[1] && a.r[1] >= b.r[0];
            U.forEach((u, i) => {
              u.lo = Math.max(0, ...U.slice(0, i).filter((v) => hit(u, v)).map((v) => v.lo + v.w));
            });
            const w = Math.max(0, ...U.map((u) => u.lo + u.w));
            for (let i = U.length - 1; i >= 0; i--) U[i].hi = Math.min(w, ...U.slice(i + 1).filter((v) => hit(U[i], v)).map((v) => v.hi)) - U[i].w;
            return { U, w };
          };
          const fill = (X, { U }, r0) => U.forEach((u) => {
            if (u.n.parentElement !== X) return;
            const at = (u.lo + u.hi) / 2 + 1, k = u.r[0] - r0 + 1, len = u.r[1] - u.r[0] + 1;
            if (LR) cell(u.n, k, at, len, u.w);
            else cell(u.n, at, k, u.w, len);
            if (!u.box) return;
            boxed(u.n, LR ? len : u.w, `repeat(${LR ? u.w : len},auto)`);
            fill(u.n, u.in, u.r[0]);
          });
          const P = pack(el);
          fill(el, P, 0);
          gridify(el, LR ? R + 1 : P.w);
          if (LR) set(el, "gridTemplateRows", `repeat(${P.w},auto)`);
        }
      } else {
        [el, ...el.querySelectorAll("[data-spark-group]")].forEach((c) => {
          const kids2 = [...c.children].filter((k) => k.dataset.sparkCell);
          let cols = parseInt(c.dataset.sparkCols, 10) || o.cols * (c === el) || 0;
          kids2.forEach((k) => {
            const m = k.dataset.sparkCell.split(",").map((x) => parseInt(x, 10));
            cell(k, m[0] || 1, m[1] || 1, m[2] || 1, m[3] || 1);
            cols = Math.max(cols, (m[0] || 1) + (m[2] || 1) - 1);
          });
          if (cols) gridify(c, cols);
        });
      }
      const colors = palette(el, o, 7);
      nodes.forEach((n) => {
        addCls(n, "spark-diagram__node");
        const t = n.dataset.sparkTone;
        if (t && /^[1-7]$/.test(t)) set(n, "--spark-n", colors[t - 1]);
        if (!n.hasAttribute("tabindex") && !n.matches("a[href],button,input,select,textarea,[contenteditable]")) {
          n.setAttribute("tabindex", "0");
          undo.push([n, "tabindex", null]);
        }
      });
      const attrs = [];
      const setAttr = (n, k, v) => {
        if (!n.hasAttribute(k)) {
          n.setAttribute(k, v);
          attrs.push([n, k]);
        }
      };
      nodes.forEach((n) => n.hasAttribute("aria-label") && n.matches("div,span,p") && setAttr(n, "role", "group"));
      setAttr(el, "role", "group");
      setAttr(el, "aria-label", o.title || phrase("Diagram"));
      const svg = s("svg", { class: "spark-diagram__svg", "aria-hidden": "true" });
      const mid = "spark-dg-" + ++uid3;
      el.appendChild(svg);
      const sr = document.createElement("ul");
      sr.className = "spark-chart__sr spark-diagram__sr";
      sr.innerHTML = edges.map((e) => `<li>${esc(nameOf(byId.get(e.a)))} \u2192 ${esc(nameOf(byId.get(e.b)))}${e.label ? " (" + esc(e.label) + ")" : ""}</li>`).join("");
      el.appendChild(sr);
      const ed = [];
      let hl = null;
      const apply = () => {
        el.classList.toggle("is-focus", !!hl);
        nodes.forEach((n) => n.classList.toggle("is-hl", !!hl && hl.n.has(n)));
        ed.forEach((x) => x.g.classList.toggle("is-hl", !!hl && hl.e.has(x.i)));
      };
      const focusNode = (n) => {
        const hn = /* @__PURE__ */ new Set([n]), he = /* @__PURE__ */ new Set();
        edges.forEach((e, i) => {
          if (byId.get(e.a) === n || byId.get(e.b) === n) {
            he.add(i);
            hn.add(byId.get(e.a));
            hn.add(byId.get(e.b));
          }
        });
        hl = { n: hn, e: he };
        apply();
      };
      const clear = () => {
        if (hl) {
          hl = null;
          apply();
        }
      };
      const draw = () => {
        svg.style.inlineSize = "";
        el.classList.remove("spark-diagram--wide");
        if (el.scrollWidth > el.clientWidth + 1) el.classList.add("spark-diagram--wide");
        const wide = el.classList.contains("spark-diagram--wide");
        const r = el.getBoundingClientRect(), ox = r.left + el.clientLeft - el.scrollLeft, oy = r.top + el.clientTop, W = wide ? el.scrollWidth : el.clientWidth, H = el.clientHeight;
        if (wide) svg.style.inlineSize = W + "px";
        const rc = /* @__PURE__ */ new Map();
        byId.forEach((n, id) => {
          const q = n.getBoundingClientRect();
          rc.set(id, { l: q.left - ox, t: q.top - oy, r: q.right - ox, b: q.bottom - oy, cx: (q.left + q.right) / 2 - ox, cy: (q.top + q.bottom) / 2 - oy });
        });
        const cs = getComputedStyle(el);
        const tracks = lanes.length ? cs.gridTemplateRows.split(" ").map(parseFloat) : [];
        const gap = parseFloat(cs.rowGap) || 0, pt2 = parseFloat(cs.paddingTop) || 0, pl = parseFloat(cs.paddingLeft) || 0;
        const tone = edges.map((e) => getComputedStyle(byId.get(e.a)).getPropertyValue("--spark-n").trim());
        const sides = edges.map((e) => {
          const a = rc.get(e.a), b = rc.get(e.b), gx = Math.max(b.l - a.r, a.l - b.r), gy = Math.max(b.t - a.b, a.t - b.b);
          const h = gx > 0 && gx >= gy ? true : gy > 0 ? false : Math.abs(b.cx - a.cx) > Math.abs(b.cy - a.cy);
          const sa = h ? b.cx >= a.cx ? "r" : "l" : b.cy >= a.cy ? "b" : "t";
          return [sa, OPP[sa]];
        });
        const route = String(o.route).toLowerCase();
        const port = (n, side, d) => side === "r" ? [n.r, n.cy + d] : side === "l" ? [n.l, n.cy + d] : side === "b" ? [n.cx + d, n.b] : [n.cx + d, n.t];
        const elbow = (p1, p2, hz) => {
          const m = hz ? (p1[0] + p2[0]) / 2 : (p1[1] + p2[1]) / 2;
          return Math.abs(hz ? p1[1] - p2[1] : p1[0] - p2[0]) < 1 ? [p1, p2] : hz ? [p1, [m, p1[1]], [m, p2[1]], p2] : [p1, [p1[0], m], [p2[0], m], p2];
        };
        const blocked = (P, ia, ib) => {
          const A = rc.get(ia), B = rc.get(ib), within = (q, c) => c.cx > q.l && c.cx < q.r && c.cy > q.t && c.cy < q.b;
          for (let k = 1; k < P.length; k++) {
            const x0 = Math.min(P[k - 1][0], P[k][0]), x1 = Math.max(P[k - 1][0], P[k][0]), y0 = Math.min(P[k - 1][1], P[k][1]), y1 = Math.max(P[k - 1][1], P[k][1]);
            for (const [id, q] of rc) if (id !== ia && id !== ib && !within(q, A) && !within(q, B) && x1 > q.l + 2 && x0 < q.r - 2 && y1 > q.t + 2 && y0 < q.b - 2) return true;
          }
          return false;
        };
        const away = edges.map((e, i) => route !== "straight" && route !== "curve" && blocked(elbow(port(rc.get(e.a), sides[i][0], 0), port(rc.get(e.b), sides[i][1], 0), /[rl]/.test(sides[i][0])), e.a, e.b));
        const ports = /* @__PURE__ */ new Map();
        edges.forEach((e, i) => away[i] || [[e.a, 0, e.b], [e.b, 1, e.a]].forEach(([id, end, other]) => {
          const k = id + ":" + sides[i][end], o2 = rc.get(other), v = /[rl]/.test(sides[i][end]) ? o2.cy : o2.cx;
          (ports.get(k) || ports.set(k, []).get(k)).push([i, end, v]);
        }));
        const off = edges.map(() => [0, 0]);
        ports.forEach((L) => {
          L.sort((x, y) => x[2] - y[2]);
          L.forEach(([i, end], k) => {
            off[i][end] = (k - (L.length - 1) / 2) * Math.min(14, 60 / L.length);
          });
        });
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.textContent = "";
        const defs2 = s("defs", {}, svg);
        const mk = s("marker", { id: mid, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 10, markerHeight: 10, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" }, defs2);
        s("path", { d: "M0,1 L9,5 L0,9 z", fill: "context-stroke" }, mk);
        if (tracks.length) {
          const g = s("g", { class: "spark-diagram__lanes" }, svg);
          let y = pt2;
          tracks.forEach((h, i) => {
            const y0 = i ? y - gap / 2 : 0, y1 = i === tracks.length - 1 ? H : y + h + gap / 2;
            s("rect", { class: "spark-diagram__lane", x: 0, y: y0, width: W, height: y1 - y0 }, g);
            const words = String(lanes[i]).split(/\s+/), lines = [];
            let cur = "";
            words.forEach((w) => {
              if ((cur + " " + w).trim().length > 13 && cur) {
                lines.push(cur);
                cur = w;
              } else cur = (cur + " " + w).trim();
            });
            lines.push(cur);
            const t = s("text", { class: "spark-diagram__lane-label", x: 14, y: (y0 + y1) / 2 - (lines.length - 1) * 8 }, g);
            lines.forEach((ln, k) => {
              const sp = s("tspan", { x: 14, dy: k ? 16 : 0 }, t);
              sp.textContent = ln;
            });
            y += h + gap;
          });
          s("line", { class: "spark-diagram__lane-sep", x1: pl - 14, x2: pl - 14, y1: 0, y2: H }, g);
        }
        ed.length = 0;
        let lanesUsed = 0;
        edges.forEach((e, i) => {
          const a = rc.get(e.a), b = rc.get(e.b);
          let [sa, sb] = sides[i];
          let p1 = port(a, sa, off[i][0]), p2 = port(b, sb, off[i][1]), hz = /[rl]/.test(sa);
          let d;
          if (route === "straight") d = "M" + f(p1) + "L" + f(p2);
          else if (route === "curve") {
            const k = Math.max(30, dist(p1, p2) / 2), n1 = NORM[sa], n2 = NORM[sb];
            d = `M${f(p1)}C${f([p1[0] + n1[0] * k, p1[1] + n1[1] * k])} ${f([p2[0] + n2[0] * k, p2[1] + n2[1] * k])} ${f(p2)}`;
          } else {
            let P = elbow(p1, p2, hz);
            if (away[i] || blocked(P, e.a, e.b)) {
              const lo = hz ? Math.min(a.l, b.l) : Math.min(a.t, b.t), hi = hz ? Math.max(a.r, b.r) : Math.max(a.b, b.b);
              const span = [...rc.values()].filter((q) => hz ? q.r > lo && q.l < hi : q.b > lo && q.t < hi);
              const far = Math.max(...span.map((q) => hz ? q.b : q.r)), near = Math.min(...span.map((q) => hz ? q.t : q.l)), room = hz ? H : W, lane = 16 + 9 * lanesUsed++;
              const after = far + lane <= room - 2 || near - lane < 2, out = after ? far + lane : near - lane;
              sa = sb = hz ? after ? "b" : "t" : after ? "r" : "l";
              p1 = port(a, sa, 0);
              p2 = port(b, sb, 0);
              P = hz ? [p1, [p1[0], out], [p2[0], out], p2] : [p1, [out, p1[1]], [out, p2[1]], p2];
            }
            d = P.length === 2 ? "M" + f(p1) + "L" + f(p2) : rounded(P);
          }
          const g = s("g", { class: "spark-diagram__edge", "data-i": i }, svg);
          if (tone[i]) g.style.setProperty("--c", tone[i]);
          s("path", { class: "spark-diagram__hit", d }, g);
          const er = e.label.split("..");
          const isER = er.length === 2 && CARD.test(er[0]) && CARD.test(er[1]);
          const line = s("path", { class: "spark-diagram__line", d }, g);
          if (e.op === "~>") line.setAttribute("stroke-dasharray", "6 5");
          if (e.op === "=>") line.setAttribute("stroke-width", 3.4);
          if (!isER) {
            line.setAttribute("marker-end", `url(#${mid})`);
            if (e.op === "<>") line.setAttribute("marker-start", `url(#${mid})`);
          } else [[p1, sa, er[0]], [p2, sb, er[1]]].forEach(([p, sd, tk]) => {
            const n = NORM[sd], pp = [-n[1], n[0]], at = (u, v = 0) => [p[0] + n[0] * u + pp[0] * v, p[1] + n[1] * u + pp[1] * v];
            const t = tk.toLowerCase(), many = /[nm*]/.test(t), zero = t[0] === "0";
            let m = "";
            if (many) m += `M${f(at(11, 0))}L${f(at(0, 6))}M${f(at(11, 0))}L${f(at(0, -6))}M${f(at(11, 0))}L${f(at(0, 0))}`;
            else m += `M${f(at(8, 6))}L${f(at(8, -6))}`;
            if (t === "1") m += `M${f(at(12, 6))}L${f(at(12, -6))}`;
            s("path", { class: "spark-diagram__er", d: m }, g);
            if (zero) {
              const c = at(many ? 17 : 15);
              s("circle", { class: "spark-diagram__er spark-diagram__er--o", cx: c[0], cy: c[1], r: 4 }, g);
            }
          });
          let len = 0;
          try {
            len = line.getTotalLength();
          } catch (x) {
          }
          if (e.label && !isER && len) {
            const m = line.getPointAtLength(len / 2), w = e.label.length * 6.4 + 14;
            const lx = Math.max(m.x - w / 2 + 8, Math.min(W - w / 2, m.x));
            const lb = s("g", { class: "spark-diagram__lbl" }, g);
            s("rect", { x: lx - w / 2, y: m.y - 9, width: w, height: 18, rx: 9 }, lb);
            s("text", { x: lx, y: m.y }, lb).textContent = e.label;
          }
          if (o.flow && motionOK() && len) {
            const c = s("circle", { class: "spark-diagram__dot", r: 3 }, g);
            const am = s("animateMotion", { dur: Math.max(1.6, len / 80) + "s", repeatCount: "indefinite", begin: -(i * 0.7) + "s", path: d }, c);
            am.setAttribute("rotate", "0");
          }
          ed.push({ g, i });
        });
        apply();
      };
      const lay = rafThrottle(draw);
      draw();
      const nodeOf = (t) => {
        const n = t.closest && t.closest(".spark-diagram__node");
        return n && el.contains(n) ? n : null;
      };
      const select = (n) => el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { id: n.id, label: nameOf(n), index: [...nodes].indexOf(n) } }));
      const offs = [
        on(el, "pointerover", (e) => {
          const n = nodeOf(e.target);
          if (n) return focusNode(n);
          const g = e.target.closest && e.target.closest(".spark-diagram__edge");
          if (g) {
            const i = +g.dataset.i, x = edges[i];
            hl = { n: /* @__PURE__ */ new Set([byId.get(x.a), byId.get(x.b)]), e: /* @__PURE__ */ new Set([i]) };
            apply();
          } else clear();
        }),
        on(el, "pointerleave", clear),
        on(el, "focusin", (e) => {
          const n = nodeOf(e.target);
          n ? focusNode(n) : clear();
        }),
        on(el, "focusout", clear),
        on(el, "click", (e) => {
          const n = nodeOf(e.target);
          if (n) select(n);
        }),
        on(el, "keydown", (e) => {
          const n = nodeOf(e.target);
          if (n && n === e.target && (e.key === "Enter" || e.key === " ") && !n.matches("a,button")) {
            e.preventDefault();
            select(n);
          }
        }),
        on(window, "resize", lay)
      ];
      offs.push(onLoop(el, (v) => {
        try {
          v ? svg.unpauseAnimations() : svg.pauseAnimations();
        } catch (_) {
        }
      }));
      let ro;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(lay);
        ro.observe(el);
        nodes.forEach((n) => ro.observe(n));
      }
      return () => {
        lay.cancel();
        ro && ro.disconnect();
        offs.forEach((x) => x());
        svg.remove();
        sr.remove();
        attrs.forEach(([n, k]) => n.removeAttribute(k));
        undo.reverse().forEach(([n, k, v]) => k === "tabindex" ? n.removeAttribute("tabindex") : put(n, k, v));
        added.forEach(([n, c]) => n.classList.remove(c));
        nodes.forEach((n) => n.classList.remove("is-hl"));
        el.classList.remove("is-focus", "spark-diagram--wide");
        el.style.isolation = iso0;
        if (restore) el.style.position = "";
      };
    }
  };

  // src/charts/diagram-kanban.js
  var NOPICK = "a,button,input,select,textarea,label,summary,[contenteditable]";
  var diagram_kanban_default = {
    name: "diagram-kanban",
    selector: ".spark-diagram-kanban",
    defaults: { delay: 200, animate: true, title: "" },
    init(el, o) {
      const undo = [];
      const attr = (n, k, v) => {
        undo.push([n, k, n.getAttribute(k)]);
        n.setAttribute(k, v);
      };
      const cols = [...el.querySelectorAll(":scope > [data-spark-col]")].map((c) => ({
        el: c,
        title: c.getAttribute("data-spark-col") || "",
        limit: Math.max(0, parseInt(c.getAttribute("data-spark-limit"), 10) || 0)
      }));
      if (!cols.length) return;
      const colOf = (n) => cols.find((c) => c.el === n);
      const live = document.createElement("div");
      live.className = "spark-kanban__live";
      live.setAttribute("role", "status");
      live.setAttribute("aria-live", "polite");
      el.appendChild(live);
      const say = (t) => {
        live.textContent = t;
      };
      el.classList.add("spark-kanban-on");
      if (o.title) attr(el, "aria-label", o.title);
      const isCard = (c) => !c.classList.contains("spark-kanban__head") && !c.classList.contains("spark-kanban__ph") && !/^H[1-6]$/.test(c.tagName);
      const cards = (c) => [...c.el.children].filter(isCard);
      cols.forEach((c) => {
        attr(c.el, "role", "group");
        attr(c.el, "aria-label", c.title);
        c.head = c.el.querySelector(":scope > .spark-kanban__head, :scope > h1,:scope > h2,:scope > h3,:scope > h4");
        if (!c.head) {
          c.head = document.createElement("div");
          c.head.className = "spark-kanban__head";
          const h = document.createElement("h3");
          h.textContent = c.title;
          c.head.appendChild(h);
          c.el.prepend(c.head);
          undo.push([c.head, 0]);
        }
        c.count = document.createElement("span");
        c.count.className = "spark-kanban__count";
        c.head.appendChild(c.count);
        undo.push([c.count, 0]);
      });
      const added = /* @__PURE__ */ new Set();
      const prep = () => cols.forEach((c) => {
        cards(c).forEach((k) => {
          k.classList.add("spark-kanban__card");
          if (!k.hasAttribute("tabindex")) {
            k.tabIndex = 0;
            added.add(k);
          }
        });
        const n = cards(c).length;
        const tx = String(c.limit ? `${n}/${c.limit}` : n);
        if (c.count.textContent !== tx) c.count.textContent = tx;
        c.el.classList.toggle("is-over", !!c.limit && n > c.limit);
      });
      prep();
      const mo = new MutationObserver(prep);
      cols.forEach((c) => mo.observe(c.el, { childList: true }));
      const full = (c, k) => c.limit && k.parentNode !== c.el && cards(c).length >= c.limit;
      const flip = (fn) => {
        const first = new Map(cols.flatMap((c) => cards(c)).map((i) => [i, i.getBoundingClientRect()]));
        fn();
        if (!o.animate || !motionOK()) return;
        first.forEach((a, i) => {
          const b = i.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
          if ((dx || dy) && i.animate) i.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 180, easing: "ease" });
        });
      };
      const put = (c, k, idx) => {
        const its = cards(c).filter((x) => x !== k), ref = its[idx];
        if (ref) c.el.insertBefore(k, ref);
        else if (its.length) its[its.length - 1].after(k);
        else c.el.appendChild(k);
      };
      const emit = (card, from, to, fromIndex) => {
        const index = cards(to).indexOf(card);
        if (from === to && fromIndex === index) return;
        el.dispatchEvent(new CustomEvent("spark:move", { bubbles: true, detail: { card, from: from.el, to: to.el, index, fromIndex } }));
      };
      const mark = (k) => cols.forEach((c) => {
        c.el.classList.toggle("is-full", !!k && !!full(c, k));
        if (!k) c.el.classList.remove("is-target");
      });
      let d = null, kb = null, offDoc = [];
      function place(x, y) {
        const hit = document.elementFromPoint(x, y), t = hit && colOf(hit.closest("[data-spark-col]"));
        cols.forEach((c) => c.el.classList.toggle("is-target", c === t && !full(c, d.card)));
        if (!t || full(t, d.card)) return;
        const its = cards(t).filter((i) => i !== d.card);
        const ref = its.find((i) => {
          const r = i.getBoundingClientRect();
          return y < r.top + r.height / 2;
        });
        const sk = (n, f2) => n === d.card ? n[f2] : n, last = its[its.length - 1];
        if (d.ph.parentNode === t.el && (ref ? sk(d.ph.nextElementSibling, "nextElementSibling") === ref : !last || sk(d.ph.previousElementSibling, "previousElementSibling") === last)) return;
        flip(() => ref ? t.el.insertBefore(d.ph, ref) : last ? last.after(d.ph) : t.el.appendChild(d.ph));
      }
      function start() {
        const k = d.card, r = k.getBoundingClientRect();
        d.started = true;
        d.from = colOf(k.parentNode);
        d.fromIndex = cards(d.from).indexOf(k);
        d.css = k.style.cssText;
        d.gx = d.x - r.left;
        d.gy = d.y - r.top;
        const ph = d.ph = document.createElement("div");
        ph.className = "spark-kanban__ph";
        ph.setAttribute("aria-hidden", "true");
        ph.style.height = r.height + "px";
        k.before(ph);
        k.classList.add("is-dragging");
        k.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:9999`;
        mark(k);
        say(phrase("Dragging {0}", k.textContent.trim().slice(0, 40)));
      }
      function end(commit) {
        clearTimeout(d.timer);
        offDoc.forEach((f2) => f2());
        offDoc = [];
        const x = d, k = x.card;
        d = null;
        if (!x.started) return;
        const r = k.getBoundingClientRect(), to = colOf(x.ph.parentNode) || x.from;
        k.classList.remove("is-dragging");
        k.style.cssText = x.css;
        mark(null);
        if (!commit) return x.ph.remove();
        x.ph.replaceWith(k);
        if (o.animate && motionOK() && k.animate) {
          const b = k.getBoundingClientRect();
          k.animate([{ transform: `translate(${r.left - b.left}px,${r.top - b.top}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" });
        }
        emit(k, x.from, to, x.fromIndex);
        say(phrase("Dropped in {0}, position {1}", to.title, cards(to).indexOf(k) + 1));
      }
      const track = () => {
        const mv = (e) => {
          if (!d || e.pointerId !== d.id) return;
          d.x = e.clientX;
          d.y = e.clientY;
          const dist2 = Math.hypot(d.x - d.x0, d.y - d.y0);
          if (!d.started) {
            if (d.touch) {
              if (dist2 > 8) end(false);
              return;
            }
            if (dist2 > 4) start();
            else return;
          }
          d.card.style.left = d.x - d.gx + "px";
          d.card.style.top = d.y - d.gy + "px";
          const b = el.getBoundingClientRect();
          if (d.x < b.left + 40) el.scrollLeft -= 14;
          else if (d.x > b.right - 40) el.scrollLeft += 14;
          if (d.y < 40) scrollBy(0, -14);
          else if (d.y > innerHeight - 40) scrollBy(0, 14);
          place(d.x, d.y);
        };
        const up = (e) => {
          if (d && e.pointerId === d.id) end(e.type === "pointerup");
        };
        offDoc.push(
          on(document, "pointermove", mv),
          on(document, "pointerup", up),
          on(document, "pointercancel", up),
          on(document, "selectstart", (e) => e.preventDefault()),
          on(document, "contextmenu", (e) => {
            if (d && d.touch) e.preventDefault();
          }),
          on(document, "keydown", (e) => {
            if (e.key === "Escape") end(false);
          })
        );
      };
      const cardOf = (n) => {
        const k = n && n.closest(".spark-kanban__card");
        return k && el.contains(k) && colOf(k.parentNode) ? k : null;
      };
      const release = (cancel) => {
        const { card: k, from, fromIndex } = kb, to = colOf(k.parentNode);
        kb = null;
        mark(null);
        k.classList.remove("is-picked");
        k.removeAttribute("aria-pressed");
        if (!to) return;
        if (cancel) {
          flip(() => put(from, k, fromIndex));
          say(phrase("Cancelled"));
          k.focus();
          return;
        }
        emit(k, from, to, fromIndex);
        say(phrase("Dropped in {0}, position {1}", to.title, cards(to).indexOf(k) + 1));
      };
      const offs = [
        // always on: Safari ignores a touchmove listener added while the finger is already down
        on(el, "touchmove", (e) => {
          if (d && d.started) e.preventDefault();
        }, { passive: false }),
        on(el, "pointerdown", (e) => {
          const k = cardOf(e.target);
          if (kb) release();
          if (!k || d || e.button > 0 && e.pointerType === "mouse") return;
          const own3 = e.target.closest(NOPICK);
          if (own3 && k.contains(own3)) return;
          d = { card: k, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
          if (d.touch) d.timer = setTimeout(() => d && start(), o.delay);
          track();
        }),
        // activeElement is still the card when only the window lost focus: keep it picked up then
        on(el, "focusout", (e) => {
          if (kb && e.target === kb.card && !kb.moving && document.activeElement !== kb.card) release();
        }),
        on(el, "dragstart", (e) => {
          if (cardOf(e.target)) e.preventDefault();
        }),
        /* --------------------------------------------------------- keyboard */
        on(el, "keydown", (e) => {
          const k = e.target;
          if (kb && !kb.card.isConnected) {
            kb = null;
            mark(null);
          }
          if (e.altKey || e.ctrlKey || e.metaKey || !k.classList || !k.classList.contains("spark-kanban__card") || !colOf(k.parentNode)) return;
          const key = e.key;
          if (!kb) {
            if (key !== " " && key !== "Enter") return;
            kb = { card: k, from: colOf(k.parentNode), fromIndex: cards(colOf(k.parentNode)).indexOf(k) };
            k.classList.add("is-picked");
            k.setAttribute("aria-pressed", "true");
            mark(k);
            say(phrase("Picked up card in {0}. Arrows move, Space drops, Escape cancels.", kb.from.title));
          } else if (kb.card !== k) return;
          else if (key === " " || key === "Enter" || key === "Escape") release(key === "Escape");
          else {
            const c = colOf(k.parentNode), i = cards(c).indexOf(k), n = cards(c).length;
            kb.moving = true;
            if (key === "ArrowUp" || key === "ArrowDown") {
              const j = i + (key === "ArrowUp" ? -1 : 1);
              if (j >= 0 && j < n) flip(() => put(c, k, j));
            } else if (key === "ArrowLeft" || key === "ArrowRight") {
              const t = cols[cols.indexOf(c) + (key === "ArrowLeft" ? -1 : 1)];
              if (t && full(t, k)) say(phrase("{0} is full (limit {1})", t.title, t.limit));
              else if (t) flip(() => put(t, k, i));
            } else {
              kb.moving = false;
              return;
            }
            k.focus();
            kb.moving = false;
            const cc = colOf(k.parentNode);
            if (cc !== c || key.startsWith("ArrowU") || key.startsWith("ArrowD")) say(phrase("{0}, position {1} of {2}", cc.title, cards(cc).indexOf(k) + 1, cards(cc).length));
          }
          e.preventDefault();
        })
      ];
      return () => {
        if (d) end(false);
        if (kb) {
          kb.card.classList.remove("is-picked");
          kb.card.removeAttribute("aria-pressed");
          put(kb.from, kb.card, kb.fromIndex);
          kb = null;
          mark(null);
        }
        offs.forEach((f2) => f2());
        mo.disconnect();
        live.remove();
        undo.reverse().forEach(([n, k, v]) => {
          if (k === 0) n.remove();
          else if (v == null) n.removeAttribute(k);
          else n.setAttribute(k, v);
        });
        cols.forEach((c) => {
          c.el.classList.remove("is-over", "is-full", "is-target");
          cards(c).forEach((k) => k.classList.remove("spark-kanban__card"));
        });
        added.forEach((k) => k.removeAttribute("tabindex"));
        el.classList.remove("spark-kanban-on");
      };
    }
  };

  // src/charts/diagram-sequence.js
  var ARROW = /^(.+?)\s*(-->>|->>|-->|->)([+-]?)\s*(.+?)\s*(?::\s*(.*))?$/;
  var unq = (v) => String(v == null ? "" : v).trim().replace(/^"(.*)"$/, "$1");
  var KIND = { "->": "sync", "->>": "async", "-->": "return", "-->>": "return" };
  var FRAMES = "loop|alt|opt|par|critical|break|rect";
  function parseText(src) {
    const parts = [], ev = [];
    let title = "", numbers = false;
    const add = (id, label) => {
      id = unq(id);
      if (id && !parts.some((p) => p.id === id)) parts.push({ id, label: unq(label) || id });
      return id;
    };
    String(src).split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      let m;
      if (!line || /^(#|\/\/|%%)/.test(line)) return;
      if (m = line.match(/^(?:participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/i)) add(m[1], m[2]);
      else if (m = line.match(/^title\s*:?\s*(.+)$/i)) title = m[1];
      else if (/^autonumber$/i.test(line)) numbers = true;
      else if (m = line.match(/^note\s+(over|left of|right of)\s+([^:]+?)\s*:\s*(.*)$/i)) ev.push({ t: "note", pos: m[1].toLowerCase().split(" ")[0], on: m[2].split(",").map((x) => add(x)), text: m[3] });
      else if (m = line.match(new RegExp("^(" + FRAMES + ")\\b\\s*(.*)$", "i"))) ev.push({ t: "open", kind: m[1].toLowerCase(), text: m[2] });
      else if (m = line.match(/^else\b\s*(.*)$/i)) ev.push({ t: "else", text: m[1] });
      else if (/^end$/i.test(line)) ev.push({ t: "end" });
      else if (m = line.match(/^(activate|deactivate)\s+(.+)$/i)) ev.push({ t: m[1].toLowerCase(), who: add(m[2]) });
      else if (m = line.match(ARROW)) ev.push({ t: "msg", from: add(m[1]), to: add(m[4]), text: m[5] || "", kind: KIND[m[2]], dashed: m[2][1] === "-", act: m[3] });
    });
    return { parts, ev, title, numbers };
  }
  function parseJSON(d) {
    const parts = [], ev = [];
    const add = (p) => {
      var _a;
      const o = p && typeof p === "object" ? p : { id: p };
      const id = unq((_a = o.id) != null ? _a : o.name);
      if (id && !parts.some((x) => x.id === id)) parts.push({ id, label: unq(o.label) || id });
      return id;
    };
    (Array.isArray(d.participants) ? d.participants : []).forEach(add);
    (Array.isArray(d.messages) ? d.messages : Array.isArray(d.steps) ? d.steps : Array.isArray(d) ? d : []).forEach((m) => {
      var _a, _b, _c, _d, _e, _f;
      if (!m || typeof m !== "object") return;
      if (m.note != null) ev.push({ t: "note", pos: m.left ? "left" : m.right ? "right" : "over", on: [].concat((_d = (_c = (_b = (_a = m.over) != null ? _a : m.left) != null ? _b : m.right) != null ? _c : m.on) != null ? _d : []).map(add), text: String(m.note) });
      else if (m.frame) ev.push({ t: "open", kind: String(m.frame).toLowerCase(), text: m.label || "" });
      else if (m.else != null) ev.push({ t: "else", text: m.else === true ? "" : String(m.else) });
      else if (m.end) ev.push({ t: "end" });
      else if (m.from != null && m.to != null) {
        const k = String(m.kind || m.type || "sync").toLowerCase();
        ev.push({ t: "msg", from: add(m.from), to: add(m.to), text: String((_f = (_e = m.text) != null ? _e : m.label) != null ? _f : ""), kind: k === "return" ? "return" : k === "async" ? "async" : "sync", dashed: k === "return", act: m.act || "" });
      }
    });
    return { parts, ev, title: String(d.title || ""), numbers: !!d.numbers };
  }
  var diagram_sequence_default = {
    name: "diagram-sequence",
    selector: ".spark-diagram-sequence",
    lazy: true,
    defaults: { data: "", play: false, step: 420, activations: false, numbers: false, bottom: false, gap: 0, colors: [], title: "", tooltip: true },
    init(el, o) {
      const src0 = () => {
        const raw = String(o.data || "").trim();
        if (raw) return raw;
        const n = el.querySelector(':scope > script[type="text/plain"], :scope > script[type="text/x-sequence"], :scope > pre');
        return n ? n.textContent : "";
      };
      let src = src0();
      const pre = el.querySelector(":scope > pre");
      const preHidden = pre && pre.hidden;
      if (pre) pre.hidden = true;
      const restore = { pos: el.style.position };
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.classList.add("spark-seq");
      const wrap3 = document.createElement("div");
      wrap3.className = "spark-seq__wrap";
      const svg = s("svg", { class: "spark-seq__svg", role: "img", focusable: "false", tabindex: "0" });
      const tip = document.createElement("div");
      tip.className = "spark-seq__tip";
      tip.setAttribute("role", "status");
      tip.hidden = true;
      const sr = document.createElement("ol");
      sr.className = "spark-seq__sr";
      wrap3.appendChild(svg);
      el.append(wrap3, tip, sr);
      let msgs = [], active = -1, W = 0, H = 0, played = !(o.play && motionOK());
      const playing = !played;
      const cache = /* @__PURE__ */ new Map();
      let meas = null;
      const tw = (str) => {
        if (cache.has(str)) return cache.get(str);
        meas.textContent = str;
        let w = 0;
        try {
          w = meas.getComputedTextLength();
        } catch (e) {
        }
        if (!w) w = str.length * 7;
        cache.set(str, w);
        return w;
      };
      const wrapText = (str, max) => {
        const lines = [];
        let cur = "";
        String(str).split(/\\n|\n/).forEach((seg) => {
          cur = "";
          seg.split(/\s+/).filter(Boolean).forEach((w) => {
            const t = cur ? cur + " " + w : w;
            if (cur && tw(t) > max) {
              lines.push(cur);
              cur = w;
            } else cur = t;
          });
          lines.push(cur);
        });
        return lines;
      };
      function render() {
        let json = null;
        if (/^[[{]/.test(src.trim())) {
          try {
            json = JSON.parse(src);
          } catch (e) {
            json = null;
          }
        }
        const model = json ? parseJSON(json) : parseText(src);
        const { parts, ev } = model;
        const showNum = o.numbers || model.numbers;
        [...svg.childNodes].forEach((n2) => n2.remove());
        cache.clear();
        msgs = [];
        active = -1;
        tip.hidden = true;
        const label = o.title || model.title || el.getAttribute("aria-label") || phrase("Sequence diagram");
        svg.setAttribute("aria-label", label + (o.tooltip ? ". " + phrase("Use arrow keys to step through the messages.") : ""));
        sr.innerHTML = "";
        if (!parts.length) {
          svg.setAttribute("viewBox", "0 0 10 10");
          return;
        }
        meas = s("text", { class: "spark-seq__m", x: 0, y: 0, "aria-hidden": "true" }, svg);
        const idx = Object.fromEntries(parts.map((p, i) => [p.id, i]));
        const n = parts.length, colors = palette(el, o, n);
        const HH = 34, Y0 = 8 + HH + 12;
        let y = Y0, lastY = y, k = 0;
        const items = [], stack = [], frames = [], bars = [], open = Array.from({ length: n }, () => []);
        const push = (it) => {
          items.push(it);
          stack.forEach((f2) => f2.items.push(it));
          return it;
        };
        ev.forEach((e) => {
          var _a, _b;
          if (e.t === "msg") {
            const a = idx[e.from], b = idx[e.to], self = a === b;
            if (a == null || b == null) return;
            const up = e.act === "+" || o.activations && !e.dashed && e.kind !== "return";
            const down = e.act === "-" || o.activations && e.kind === "return";
            const my = y + 24;
            if (up) open[b].push(my);
            const off = (i) => open[i].length ? 5 + 4 * (open[i].length - 1) : 0;
            const it = push({ t: "msg", e, a, b, self, y: my, oa: off(a), ob: off(b), step: k++, num: msgs.length + 1 });
            if (down && open[a].length) bars.push({ c: a, d: open[a].length - 1, y0: open[a].pop(), y1: my });
            msgs.push(it);
            y = my + (self ? 34 : 14);
            lastY = my;
          } else if (e.t === "note") {
            const cols = e.on.map((i) => idx[i]).filter((i) => i != null).sort((p, q) => p - q);
            const lines = wrapText(e.text, cols.length > 1 ? 220 : 170);
            const h = lines.length * 16 + 12;
            push({ t: "note", e, a: (_a = cols[0]) != null ? _a : 0, b: (_b = cols[cols.length - 1]) != null ? _b : 0, lines, h, y, step: k++, w: Math.max(60, Math.max(...lines.map(tw)) + 24) });
            y += h + 14;
          } else if (e.t === "open") {
            const f2 = { kind: e.kind, text: e.text, y0: y, elses: [], items: [], depth: stack.length, step: k++ };
            stack.push(f2);
            frames.push(f2);
            y += 28;
          } else if (e.t === "else" && stack.length) {
            const f2 = stack[stack.length - 1];
            y += 6;
            f2.elses.push({ y, text: e.text, step: k++ });
            y += 24;
          } else if (e.t === "end" && stack.length) {
            const f2 = stack.pop();
            f2.y1 = y;
            y += 10;
          } else if (e.t === "activate" && idx[e.who] != null) open[idx[e.who]].push(lastY + 12);
          else if (e.t === "deactivate" && idx[e.who] != null && open[idx[e.who]].length) bars.push({ c: idx[e.who], d: open[idx[e.who]].length - 1, y0: open[idx[e.who]].pop(), y1: lastY + 12 });
        });
        while (stack.length) {
          const f2 = stack.pop();
          f2.y1 = y;
          y += 10;
        }
        open.forEach((st, c) => st.forEach((y0, d) => bars.push({ c, d, y0, y1: y + 2 })));
        const bottom = y + 16;
        H = bottom + (o.bottom ? HH + 8 : 0) + 8;
        frames.slice().sort((p, q) => q.depth - p.depth).forEach((f2) => {
          f2.h = 1 + Math.max(0, ...frames.filter((g) => g.depth > f2.depth && g.y0 >= f2.y0 && g.y1 <= f2.y1).map((g) => g.h));
          f2.pad = 12 + 9 * (f2.h - 1);
        });
        const hw = parts.map((p) => Math.max(70, tw(p.label) + 28));
        const minGap = o.gap > 0 ? o.gap : 130;
        const gap = Array.from({ length: Math.max(0, n - 1) }, (_, i) => Math.max(minGap, (hw[i] + hw[i + 1]) / 2 + 18));
        let mL = hw[0] / 2 + 10, mR = hw[n - 1] / 2 + 10;
        const need = [];
        items.forEach((it) => {
          if (it.t === "msg") {
            const t = tw((showNum ? it.num + ". " : "") + it.e.text) + 40;
            if (it.self) {
              const w = tw(it.e.text) + 64;
              if (it.a < n - 1) need.push([it.a, it.a + 1, w]);
              else mR = Math.max(mR, w);
            } else need.push([Math.min(it.a, it.b), Math.max(it.a, it.b), t]);
          } else {
            const w = it.w;
            if (it.e.pos === "left") {
              if (it.a > 0) need.push([it.a - 1, it.a, w + 24]);
              else mL = Math.max(mL, w + 24);
            } else if (it.e.pos === "right") {
              if (it.a < n - 1) need.push([it.a, it.a + 1, w + 24]);
              else mR = Math.max(mR, w + 24);
            } else if (it.a !== it.b) need.push([it.a, it.b, w - 30]);
            else {
              mL = Math.max(mL, it.a === 0 ? w / 2 + 12 : 0);
              mR = Math.max(mR, it.a === n - 1 ? w / 2 + 12 : 0);
            }
          }
        });
        need.sort((p, q) => p[1] - p[0] - (q[1] - q[0]));
        for (let pass = 0; pass < 2; pass++) need.forEach(([i, j, w]) => {
          let have = 0;
          for (let g = i; g < j; g++) have += gap[g];
          if (have < w) for (let g = i; g < j; g++) gap[g] += (w - have) / (j - i);
        });
        const fpad = frames.length ? 12 + 9 * Math.max(...frames.map((f2) => f2.h - 1)) : 0;
        mL += fpad;
        mR += fpad;
        const X = [];
        let xx = mL;
        for (let i = 0; i < n; i++) {
          X.push(xx);
          xx += gap[i] || 0;
        }
        W = Math.ceil(X[n - 1] + mR);
        meas.remove();
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("width", W);
        svg.setAttribute("height", H);
        svg.style.maxWidth = W + "px";
        const plot = s("g", { class: "spark-seq__plot" + (played ? " is-in" : "") }, svg);
        const step = (i) => `--i:${i}`;
        const ext = (it) => {
          if (it.t === "msg") return it.self ? [X[it.a] - 8, X[it.a] + 50 + tw(it.e.text)] : [Math.min(X[it.a], X[it.b]), Math.max(X[it.a], X[it.b])];
          if (it.e.pos === "left") return [X[it.a] - 10 - it.w, X[it.a] - 10];
          if (it.e.pos === "right") return [X[it.a] + 10, X[it.a] + 10 + it.w];
          const c = (X[it.a] + X[it.b]) / 2, w = Math.max(it.w, X[it.b] - X[it.a] + 36);
          return [c - w / 2, c + w / 2];
        };
        frames.slice().sort((p, q) => p.depth - q.depth).forEach((f2) => {
          const xs = f2.items.length ? f2.items.map(ext) : [[X[0], X[n - 1]]];
          const x0 = Math.min(...xs.map((v) => v[0])) - f2.pad, x1 = Math.max(...xs.map((v) => v[1])) + f2.pad;
          const g = s("g", { class: "spark-seq__frame spark-seq__step", style: step(f2.step) }, plot);
          s("rect", { x: x0, y: f2.y0, width: x1 - x0, height: f2.y1 - f2.y0, rx: 4, class: "spark-seq__frame-box" }, g);
          const tgw = tw(f2.kind) + 18;
          s("path", { d: `M${x0},${f2.y0}h${tgw}v10l-8,8h${-tgw + 8}z`, class: "spark-seq__tag" }, g);
          s("text", { x: x0 + 9, y: f2.y0 + 13, class: "spark-seq__tag-t" }, g).textContent = f2.kind;
          if (f2.text) s("text", { x: x0 + tgw + 8, y: f2.y0 + 14, class: "spark-seq__frame-t" }, g).textContent = "[" + f2.text + "]";
          f2.elses.forEach((l) => {
            s("line", { x1: x0, x2: x1, y1: l.y, y2: l.y, class: "spark-seq__else" }, g);
            if (l.text) s("text", { x: x0 + 9, y: l.y + 15, class: "spark-seq__frame-t" }, g).textContent = "[" + l.text + "]";
          });
        });
        const life = [], head = [];
        parts.forEach((p, i) => {
          const g = s("g", { class: "spark-seq__p", style: `--c:${colors[i]}` }, plot);
          life.push(g);
          s("line", { x1: X[i], x2: X[i], y1: 8 + HH, y2: bottom, class: "spark-seq__life" }, g);
          const box = (yy) => {
            s("rect", { x: X[i] - hw[i] / 2, y: yy, width: hw[i], height: HH, rx: 6, class: "spark-seq__head" }, g);
            s("text", { x: X[i], y: yy + HH / 2, "text-anchor": "middle", "dominant-baseline": "central", class: "spark-seq__head-t" }, g).textContent = p.label;
          };
          box(8);
          if (o.bottom) box(bottom);
          head.push(g);
        });
        bars.forEach((b) => s("rect", { x: X[b.c] - 5 + b.d * 4, y: b.y0, width: 10, height: Math.max(8, b.y1 - b.y0), class: "spark-seq__bar", style: `--c:${colors[b.c]}` }, plot));
        const nodeFor = /* @__PURE__ */ new Map();
        items.forEach((it) => {
          if (it.t === "note") {
            const [x0, x1] = ext(it);
            const g = s("g", { class: "spark-seq__note spark-seq__step", style: step(it.step) }, plot);
            s("rect", { x: x0, y: it.y, width: x1 - x0, height: it.h, rx: 3, class: "spark-seq__note-box" }, g);
            it.lines.forEach((l, i) => s("text", { x: (x0 + x1) / 2, y: it.y + 6 + 16 * i + 8, "text-anchor": "middle", "dominant-baseline": "central", class: "spark-seq__note-t" }, g).textContent = l);
          } else {
            const { e } = it, dir = X[it.b] >= X[it.a] ? 1 : -1;
            const g = s("g", { class: `spark-seq__msg spark-seq__step is-${e.kind}${it.self ? " is-self" : ""} ${it.self || dir > 0 ? "to-r" : "to-l"}`, style: `${step(it.step)};--c:${colors[it.a]}`, "data-i": msgs.indexOf(it) }, plot);
            const text = (showNum ? it.num + ". " : "") + e.text;
            let d, ax, ay, adir, lx, ly, anchor = "middle";
            if (it.self) {
              const x = X[it.a] + it.oa, r = x + 36;
              d = `M${x},${it.y}H${r}V${it.y + 18}H${x + it.ob + 1}`;
              ax = x + it.ob + 1;
              ay = it.y + 18;
              adir = -1;
              lx = r + 8;
              ly = it.y + 9;
              anchor = "start";
            } else {
              const x0 = X[it.a] + dir * it.oa, x1 = X[it.b] - dir * it.ob;
              d = `M${x0},${it.y}H${x1}`;
              ax = x1;
              ay = it.y;
              adir = dir;
              lx = (x0 + x1) / 2;
              ly = it.y - 7;
            }
            s("path", { d, class: "spark-seq__hit" }, g);
            s("path", { d, class: "spark-seq__line" + (e.dashed ? " is-dashed" : "") }, g);
            const sz = 8;
            if (e.kind === "sync") s("path", { d: `M${ax},${ay}l${-adir * sz},-4.5v9z`, class: "spark-seq__arrow is-fill" }, g);
            else s("path", { d: `M${ax - adir * sz},${ay - 4.5}L${ax},${ay}L${ax - adir * sz},${ay + 4.5}`, class: "spark-seq__arrow", fill: "none" }, g);
            if (text) s("text", { x: lx, y: ly, "text-anchor": anchor, class: "spark-seq__label" }, g).textContent = text;
            it.node = g;
            it.from = parts[it.a], it.to = parts[it.b];
            it.mx = it.self ? X[it.a] + 36 : (X[it.a] + X[it.b]) / 2;
            nodeFor.set(g, it);
          }
        });
        const stk = [];
        ev.forEach((e) => {
          let t = "";
          if (e.t === "msg") t = phrase(e.kind === "return" ? "{0} replies to {1}" : e.kind === "async" ? "{0} sends asynchronously to {1}" : "{0} calls {1}", unq(e.from), unq(e.to)) + (e.text ? ": " + e.text : "");
          else if (e.t === "note") t = `${phrase(e.pos === "over" ? "Note over {0}" : e.pos === "left" ? "Note left of {0}" : "Note right of {0}", e.on.join(", "))}: ${e.text}`;
          else if (e.t === "open") {
            stk.push(e.kind);
            t = phrase("Start {0}", e.kind) + (e.text ? ": " + e.text : "");
          } else if (e.t === "else") t = phrase("Else") + (e.text ? ": " + e.text : "");
          else if (e.t === "end" && stk.length) t = phrase("End {0}", stk.pop());
          if (t) sr.appendChild(Object.assign(document.createElement("li"), { textContent: t }));
        });
        render.parts = parts;
        render.life = life;
        render.nodeFor = nodeFor;
        render.plot = plot;
      }
      const clear = () => {
        active = -1;
        tip.hidden = true;
        svg.classList.remove("has-hot");
        svg.querySelectorAll(".is-hot").forEach((n) => n.classList.remove("is-hot"));
      };
      function hot(i, withTip) {
        clear();
        const it = msgs[i];
        if (!it) return;
        active = i;
        svg.classList.add("has-hot");
        it.node.classList.add("is-hot");
        render.life[it.a].classList.add("is-hot");
        render.life[it.b].classList.add("is-hot");
        if (!withTip || !o.tooltip) return;
        tip.textContent = "";
        const b = document.createElement("strong");
        b.textContent = `${it.num}. ${it.from.label} \u2192 ${it.to.label}`;
        tip.appendChild(b);
        if (it.e.text) {
          const sp = document.createElement("span");
          sp.textContent = it.e.text;
          tip.appendChild(sp);
        }
        tip.hidden = false;
        const r = el.getBoundingClientRect(), sv = svg.getBoundingClientRect(), sc = sv.width / W;
        const x = sv.left - r.left + it.mx * sc, yy = sv.top - r.top + it.y * sc;
        tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, x - tip.offsetWidth / 2)) + "px";
        tip.style.top = yy + 12 + "px";
      }
      const at = (e) => {
        const g = e.target.closest && e.target.closest(".spark-seq__msg");
        return g ? +g.getAttribute("data-i") : -1;
      };
      const offs = [
        on(svg, "pointerover", (e) => {
          const i = at(e);
          if (i >= 0) {
            if (i !== active) hot(i, false);
          } else if (active >= 0) clear();
        }),
        on(svg, "pointerleave", clear),
        on(svg, "click", (e) => {
          const i = at(e);
          if (i >= 0) {
            const it = msgs[i];
            el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { index: i, label: it.e.text, from: it.from.id, to: it.to.id } }));
          }
        }),
        on(svg, "keydown", (e) => {
          if (!msgs.length) return;
          const k = e.key;
          if (k === "ArrowRight" || k === "ArrowDown") hot(active < msgs.length - 1 ? active + 1 : 0, true);
          else if (k === "ArrowLeft" || k === "ArrowUp") hot(active > 0 ? active - 1 : msgs.length - 1, true);
          else if (k === "Home") hot(0, true);
          else if (k === "End") hot(msgs.length - 1, true);
          else if (k === "Escape") clear();
          else return;
          e.preventDefault();
        }),
        on(svg, "blur", clear),
        on(el, "spark:data", (e) => {
          const d = e.detail;
          if (d != null) {
            src = typeof d === "string" ? d : JSON.stringify(d);
            render();
          }
        })
      ];
      render();
      let stopVis = () => {
      };
      if (playing) {
        svg.classList.add("is-play");
        svg.style.setProperty("--spark-seq-step", o.step + "ms");
        const play = () => {
          played = true;
          stopVis();
          svg.querySelectorAll(".spark-seq__plot").forEach((p) => p.classList.add("is-in"));
        };
        offs.push(on(document, "spark:print", play));
        stopVis = onVisible(el, (vis, e) => {
          if (!vis || e.intersectionRatio < 0.25 && e.intersectionRect.height < innerHeight * 0.25) return;
          play();
        }, "0px", [0, 0.1, 0.25, 0.5]);
      }
      return () => {
        offs.forEach((f2) => f2());
        stopVis();
        wrap3.remove();
        tip.remove();
        sr.remove();
        el.classList.remove("spark-seq");
        el.style.position = restore.pos;
        if (!el.getAttribute("style")) el.removeAttribute("style");
        if (pre) pre.hidden = preHidden;
      };
    }
  };

  // src/charts/diagram-storymap.js
  var own2 = (li) => [...li.childNodes].filter((n) => !(n.nodeType === 1 && /^[UO]L$/.test(n.tagName))).map((n) => n.textContent).join("").trim();
  var kids = (li) => [...li.children].filter((c) => /^[UO]L$/.test(c.tagName)).flatMap((u) => [...u.children].filter((x) => x.tagName === "LI"));
  var toneVar = (t) => t ? `var(--sh-${t}, ${t})` : "";
  var diagram_storymap_default = {
    name: "diagram-storymap",
    selector: ".spark-diagram-storymap",
    lazy: true,
    defaults: { releases: [], data: "", title: "" },
    init(el, o) {
      const list = el.matches("ul,ol") ? el : el.querySelector(":scope > ul, :scope > ol");
      let acts = [], rel = o.releases.slice();
      try {
        const j = el.querySelector(':scope > script[type="application/json"]');
        const raw = o.data || j && j.textContent;
        if (raw) {
          const m = JSON.parse(raw) || {};
          if (!rel.length && Array.isArray(m.releases)) rel = m.releases.map(String);
          acts = (Array.isArray(m.activities) ? m.activities : []).map((a) => {
            var _a;
            return { name: String((_a = a.name) != null ? _a : ""), tone: a.tone || "", tasks: (Array.isArray(a.tasks) ? a.tasks : []).map((t) => {
              var _a2;
              return { name: String((_a2 = t.name) != null ? _a2 : ""), stories: (Array.isArray(t.stories) ? t.stories : []).map((x) => {
                var _a3;
                return typeof x === "object" && x ? { name: String((_a3 = x.name) != null ? _a3 : ""), r: x.release } : { name: String(x) };
              }) };
            }) };
          });
        }
      } catch (err) {
        console.warn("[spark] storymap data", err);
      }
      if (!acts.length && list) {
        acts = [...list.children].filter((c) => c.tagName === "LI").map((a) => ({ name: own2(a), tone: a.getAttribute("data-spark-tone") || "", tasks: kids(a).map((t) => ({ name: own2(t), stories: kids(t).map((x) => ({ name: own2(x), r: x.getAttribute("data-spark-release") })) })) }));
      }
      if (!acts.length) return;
      if (!rel.length) acts.forEach((a) => a.tasks.forEach((t) => t.stories.forEach((x) => {
        if (x.r != null && !rel.includes(String(x.r))) rel.push(String(x.r));
      })));
      if (!rel.length) rel = [phrase("Stories")];
      const ri = (r) => Math.max(0, rel.indexOf(String(r)));
      const grid = document.createElement("div");
      grid.className = "spark-storymap__grid";
      grid.setAttribute("role", "group");
      const label = o.title || el.getAttribute("aria-label");
      if (label) grid.setAttribute("aria-label", label);
      const add = (cls, text, row, col2, span, tone) => {
        const n = document.createElement("div");
        n.className = cls;
        if (text != null) n.textContent = text;
        n.style.gridArea = `${row} / ${col2} / span 1 / span ${span || 1}`;
        if (tone) n.style.setProperty("--spark-tone", toneVar(tone));
        grid.appendChild(n);
        return n;
      };
      let col = 2;
      acts.forEach((a) => {
        const ts = a.tasks.length ? a.tasks : [{ name: "", stories: [] }];
        add("spark-storymap__act", a.name, 1, col, ts.length, a.tone);
        ts.forEach((t) => {
          add("spark-storymap__task", t.name, 2, col, 1, a.tone);
          const row = rel.map((_, r) => add("spark-storymap__cell", null, 3 + r, col, 1, a.tone));
          t.stories.forEach((x) => {
            const c = document.createElement("div");
            c.className = "spark-storymap__story";
            c.textContent = x.name;
            row[ri(x.r)].appendChild(c);
          });
          col++;
        });
      });
      rel.forEach((r, i) => add("spark-storymap__rel", r, 3 + i, 1));
      grid.style.gridTemplateColumns = `minmax(5.5rem, max-content) repeat(${col - 2}, minmax(9.5rem, 1fr))`;
      const wasHidden = list === el ? el.hidden : null;
      if (list) {
        list.hidden = true;
        list.after(grid);
      } else el.appendChild(grid);
      el.classList.add("spark-storymap-on");
      return () => {
        grid.remove();
        el.classList.remove("spark-storymap-on");
        if (list) list.hidden = list === el ? wasHidden : false;
      };
    }
  };

  // src/charts/diagram-tree.js
  var uid4 = 0;
  var EASE = "cubic-bezier(.22,1,.36,1)";
  var diagram_tree_default = {
    name: "diagram-tree",
    selector: ".spark-diagram-tree",
    lazy: true,
    defaults: { direction: "down", layout: "tree", links: "elbow", collapsible: true, collapse: 0, gap: 16, levelGap: 44, animate: true, tone: "", title: "" },
    init(el, o) {
      const root = el.matches("ul,ol") ? el : el.querySelector("ul,ol");
      if (!root) return;
      const undo = [];
      let dead = false;
      const unwind = () => undo.reverse().forEach(([n, k, v]) => {
        if (typeof n === "function") return n();
        if (k === 0) return n.remove();
        if (v == null) n.removeAttribute(k);
        else n.setAttribute(k, v);
      });
      const attr = (n, k, v) => {
        undo.push([n, k, n.getAttribute(k)]);
        n.setAttribute(k, v);
      };
      const mind = o.layout === "mindmap";
      const dir = mind || o.direction === "right" ? "right" : "down";
      const nodes = [], byChip = /* @__PURE__ */ new Map();
      const pad = 14, play = o.animate && motionOK();
      const pick = (li) => [...li.childNodes].find((c) => c.nodeType === 1 ? !/^[UO]L$/.test(c.tagName) : c.nodeType === 3 && c.textContent.trim());
      const walk = (ul, depth, parent) => {
        const lis = [...ul.children].filter((c) => c.tagName === "LI");
        lis.forEach((li, i) => {
          let chip = pick(li);
          if (!chip) {
            chip = document.createElement("span");
            li.prepend(chip);
            undo.push([chip, 0]);
          } else if (chip.nodeType === 3) {
            const w = document.createElement("span"), tx = chip;
            li.insertBefore(w, tx);
            w.appendChild(tx);
            chip = w;
            undo.push([() => {
              li.insertBefore(tx, w);
              w.remove();
            }]);
          }
          const sub = li.querySelector(":scope > ul, :scope > ol");
          const n = { li, chip, parent, depth, kids: [], sub, collapsed: false, side: "" };
          nodes.push(n);
          byChip.set(chip, n);
          if (parent) parent.kids.push(n);
          undo.push([chip, "style", chip.getAttribute("style")], [chip, "class", chip.getAttribute("class")]);
          chip.classList.add("spark-tree__node");
          attr(li, "role", "none");
          attr(chip, "role", "treeitem");
          attr(chip, "tabindex", "-1");
          attr(chip, "aria-level", depth + 1);
          attr(chip, "aria-setsize", lis.length);
          attr(chip, "aria-posinset", i + 1);
          const tone = li.getAttribute("data-spark-tone") || o.tone;
          if (tone) chip.style.setProperty("--spark-tone", `var(--sh-${tone}, ${tone})`);
          if (sub) {
            if (!sub.id) {
              attr(sub, "id", "spark-t" + ++uid4);
            }
            attr(sub, "role", "group");
            attr(chip, "aria-owns", sub.id);
            walk(sub, depth + 1, n);
          }
          if (n.kids.length && o.collapsible) {
            n.collapsed = li.hasAttribute("data-spark-collapsed") || o.collapse > 0 && depth >= o.collapse;
            attr(chip, "aria-expanded", String(!n.collapsed));
            chip.classList.add("is-branch");
          }
        });
      };
      attr(root, "role", "tree");
      const label = o.title || root.getAttribute("aria-label");
      if (label) attr(root, "aria-label", label);
      undo.push([root, "style", root.getAttribute("style")], [root, "class", root.getAttribute("class")]);
      walk(root, 0, null);
      if (!nodes.length) {
        unwind();
        return;
      }
      const top = nodes[0];
      top.chip.tabIndex = 0;
      root.classList.add("spark-tree-on", "spark-tree--" + (mind ? "mind" : dir));
      if (play) root.classList.add("spark-tree--pending");
      const svg = s("svg", { class: "spark-tree__links", "aria-hidden": "true", focusable: "false" });
      root.prepend(svg);
      nodes.forEach((n) => {
        if (n.parent) n.link = s("path", { class: "spark-tree__link", fill: "none" }, svg);
      });
      nodes.forEach((n) => {
        const t = n.chip.style.getPropertyValue("--spark-tone");
        if (n.link && t) n.link.style.setProperty("--spark-tone", t);
      });
      const down = dir === "down", gB = o.gap, gD = o.levelGap;
      const B = (n) => down ? n.w : n.h, D = (n) => down ? n.h : n.w;
      const kidsOf = (n) => n.collapsed ? [] : n.kids;
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const span = /* @__PURE__ */ new Map();
      const measure = (n) => {
        const k = kidsOf(n).map(measure);
        const v = Math.max(B(n), k.length ? sum(k) + gB * (k.length - 1) : 0);
        span.set(n, v);
        return v;
      };
      function forest(list) {
        const lv = [];
        const lvl = (n, d) => {
          lv[d] = Math.max(lv[d] || 0, D(n));
          kidsOf(n).forEach((k) => lvl(k, d + 1));
        };
        list.forEach((n) => lvl(n, 0));
        const off = [0];
        lv.forEach((m, i) => {
          off[i + 1] = off[i] + m + gD;
        });
        const assign = (n, start, d) => {
          const k = kidsOf(n), sp = span.get(n);
          let c;
          if (k.length) {
            let p2 = start + (sp - (sum(k.map((x) => span.get(x))) + gB * (k.length - 1))) / 2;
            const cs = k.map((x) => {
              const r = assign(x, p2, d + 1);
              p2 += span.get(x) + gB;
              return r;
            });
            c = (cs[0] + cs[cs.length - 1]) / 2;
          } else c = start + sp / 2;
          n.b = c;
          n.d = off[d] + (lv[d] - D(n)) / 2;
          return c;
        };
        let p = 0;
        list.forEach((n) => {
          assign(n, p, 0);
          p += span.get(n) + gB;
        });
        return Math.max(0, p - gB);
      }
      const mark = (n, side) => {
        n.side = side;
        n.kids.forEach((k) => mark(k, side));
      };
      let cw = 0, W = 0, H = 0;
      function place() {
        nodes.forEach((n) => {
          n.w = n.chip.offsetWidth;
          n.h = n.chip.offsetHeight;
        });
        measure(top);
        if (mind) {
          const R = [], L = [];
          let a = 0, b = 0;
          kidsOf(top).forEach((k) => {
            if (a <= b) {
              R.push(k);
              a += span.get(k);
              mark(k, "r");
            } else {
              L.push(k);
              b += span.get(k);
              mark(k, "l");
            }
          });
          const tr = forest(R), tl = forest(L);
          const sideNodes = (list) => {
            const out = [];
            const f2 = (n) => {
              out.push(n);
              kidsOf(n).forEach(f2);
            };
            list.forEach(f2);
            return out;
          };
          const cy = Math.max(tr, tl, top.h) / 2;
          sideNodes(R).forEach((n) => {
            n.x = top.w + gD + n.d;
            n.y = n.b - n.h / 2 + cy - tr / 2;
          });
          sideNodes(L).forEach((n) => {
            n.x = -gD - n.d - n.w;
            n.y = n.b - n.h / 2 + cy - tl / 2;
          });
          top.x = 0;
          top.y = cy - top.h / 2;
        } else {
          forest([top]);
          const put = (n) => {
            if (down) {
              n.x = n.b - n.w / 2;
              n.y = n.d;
            } else {
              n.y = n.b - n.h / 2;
              n.x = n.d;
            }
            kidsOf(n).forEach(put);
          };
          put(top);
        }
        const vis = (n, px, py) => {
          n.vis = px == null;
          if (!n.vis) {
            n.x = px;
            n.y = py;
          }
          const hid = !n.vis || n.collapsed;
          n.kids.forEach((k) => vis(k, hid ? n.x : null, hid ? n.y : null));
        };
        vis(top, null, null);
        const vs = nodes.filter((n) => n.vis);
        const minX = Math.min(...vs.map((n) => n.x)), maxX = Math.max(...vs.map((n) => n.x + n.w));
        const minY = Math.min(...vs.map((n) => n.y)), maxY = Math.max(...vs.map((n) => n.y + n.h));
        cw = root.clientWidth;
        const ox = pad - minX + Math.max(0, (cw - (maxX - minX) - 2 * pad) / 2), oy = pad - minY;
        nodes.forEach((n) => {
          n.x += ox;
          n.y += oy;
        });
        W = Math.max(cw, maxX - minX + 2 * pad);
        H = maxY - minY + 2 * pad;
      }
      const linkD = (n) => {
        const p = n.parent, m = o.links;
        let x1, y1, x2, y2, v = down;
        if (down) {
          x1 = p.x + p.w / 2;
          y1 = p.y + p.h;
          x2 = n.x + n.w / 2;
          y2 = n.y;
        } else if (n.side === "l") {
          x1 = p.x;
          y1 = p.y + p.h / 2;
          x2 = n.x + n.w;
          y2 = n.y + n.h / 2;
        } else {
          x1 = p.x + p.w;
          y1 = p.y + p.h / 2;
          x2 = n.x;
          y2 = n.y + n.h / 2;
        }
        if (m === "straight") return `M${x1},${y1}L${x2},${y2}`;
        const a = v ? [x1, y1, x2, y2] : [y1, x1, y2, x2];
        const f2 = (b, d) => v ? `${b},${d}` : `${d},${b}`;
        const [b1, d1, b2, d2] = a, dm = (d1 + d2) / 2;
        if (m === "curve") return `M${f2(b1, d1)}C${f2(b1, dm)} ${f2(b2, dm)} ${f2(b2, d2)}`;
        const sg = b2 > b1 ? 1 : -1, r = Math.min(8, Math.abs(b2 - b1) / 2, Math.abs(d2 - d1) / 4);
        if (r < 1) return `M${f2(b1, d1)}L${f2(b1, dm)}L${f2(b2, dm)}L${f2(b2, d2)}`;
        const dd = Math.sign(d2 - d1) || 1;
        return `M${f2(b1, d1)}L${f2(b1, dm - dd * r)}Q${f2(b1, dm)} ${f2(b1 + sg * r, dm)}L${f2(b2 - sg * r, dm)}Q${f2(b2, dm)} ${f2(b2, dm + dd * r)}L${f2(b2, d2)}`;
      };
      function apply(anim) {
        root.style.height = H + "px";
        svg.setAttribute("width", W);
        svg.setAttribute("height", H);
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        nodes.forEach((n) => {
          const to = `translate(${n.x}px,${n.y}px)`;
          if (anim && n.px != null && (n.px !== n.x || n.py !== n.y || n.pv !== n.vis)) {
            n.chip.animate([
              { transform: `translate(${n.px}px,${n.py}px)`, opacity: n.pv ? 1 : 0, visibility: "visible" },
              { transform: to, opacity: n.vis ? 1 : 0, visibility: "visible" }
            ], { duration: 320, easing: EASE });
          }
          n.chip.style.transform = to;
          n.chip.style.opacity = n.vis ? "" : "0";
          n.chip.style.visibility = n.vis ? "" : "hidden";
          if (n.link) {
            const d = linkD(n);
            if (anim && n.pd && n.pd !== d) {
              try {
                n.link.animate([{ d: `path("${n.pd}")` }, { d: `path("${d}")` }], { duration: 320, easing: EASE });
              } catch (e) {
              }
            }
            n.link.setAttribute("d", d);
            n.link.style.opacity = n.vis ? "" : "0";
            n.pd = d;
          }
          n.px = n.x;
          n.py = n.y;
          n.pv = n.vis;
        });
      }
      const layout = (anim) => {
        place();
        apply(anim && play);
      };
      layout(false);
      if (W > cw) root.scrollLeft = top.x + top.w / 2 - cw / 2;
      let stopVis = () => {
      };
      if (play) {
        const offPrint = on(document, "spark:print", () => {
          stop();
          offPrint();
          root.classList.remove("spark-tree--pending");
        }), stop = onVisible(root, (vis) => {
          if (!vis) return;
          stopVis();
          root.classList.remove("spark-tree--pending");
          nodes.forEach((n) => {
            n.chip.animate([{ opacity: 0, transform: `translate(${top.x}px,${top.y}px) scale(.8)` }, { opacity: 1, transform: `translate(${n.x}px,${n.y}px)` }], { duration: 520, delay: n.depth * 90, easing: EASE, fill: "backwards" });
            if (n.link) n.link.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: n.depth * 90 + 120, fill: "backwards" });
          });
        }, "0px", [0, 0.1]);
        stopVis = () => {
          stop();
          offPrint();
        };
      }
      const hot = (n) => {
        nodes.forEach((k) => {
          k.link && k.link.classList.remove("is-hot");
          k.chip.classList.remove("is-hot");
        });
        for (; n; n = n.parent) {
          n.link && n.link.classList.add("is-hot");
          n.chip.classList.add("is-hot");
        }
      };
      const focus = (n) => {
        nodes.forEach((k) => {
          k.chip.tabIndex = -1;
        });
        n.chip.tabIndex = 0;
        n.chip.focus();
      };
      function toggle(n, v) {
        if (!n.kids.length || !o.collapsible) return;
        const c = v == null ? !n.collapsed : v;
        if (c === n.collapsed) return;
        n.collapsed = c;
        n.chip.setAttribute("aria-expanded", String(!c));
        layout(true);
        el.dispatchEvent(new CustomEvent("spark:toggle", { bubbles: true, detail: { label: n.chip.textContent.trim(), expanded: !c } }));
      }
      const text = (n) => n.chip.textContent.trim();
      const offs = [
        on(root, "click", (e) => {
          const chip = e.target.closest(".spark-tree__node"), n = chip && byChip.get(chip);
          if (!n) return;
          el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { label: text(n), depth: n.depth } }));
          if (!e.target.closest("a,button,input")) {
            n.chip.focus();
            toggle(n);
          }
        }),
        on(root, "keydown", (e) => {
          const chip = e.target.closest(".spark-tree__node"), n = chip && byChip.get(chip);
          if (!n || e.altKey || e.ctrlKey || e.metaKey) return;
          const k = e.key, sibs = n.parent ? n.parent.kids : [n], i = sibs.indexOf(n);
          let t = null;
          if (k === "ArrowDown") t = sibs[i + 1];
          else if (k === "ArrowUp") t = sibs[i - 1];
          else if (k === "ArrowRight" || k === "ArrowLeft") {
            const R = k === "ArrowRight";
            const toChild = R !== (n.side === "l");
            if (!n.parent && mind) {
              const side = R ? "r" : "l";
              if (n.collapsed) toggle(n, false);
              else t = n.kids.find((c) => c.side === side);
            } else if (toChild) {
              if (n.kids.length) {
                if (n.collapsed) toggle(n, false);
                else t = n.kids[0];
              }
            } else t = n.parent;
          } else if (k === "Home") t = top;
          else if (k === "End") {
            t = nodes.filter((x) => x.vis).pop();
          } else if (k === "Enter" || k === " ") {
            if (!e.target.closest("a")) {
              toggle(n);
              el.dispatchEvent(new CustomEvent("spark:select", { bubbles: true, detail: { label: text(n), depth: n.depth } }));
            }
          } else return;
          e.preventDefault();
          if (t) focus(t);
        }),
        on(root, "focusin", (e) => {
          const n = byChip.get(e.target.closest(".spark-tree__node"));
          if (n) hot(n);
        }),
        on(root, "focusout", () => hot(null)),
        on(root, "pointerover", (e) => {
          const n = byChip.get(e.target.closest(".spark-tree__node"));
          if (n) hot(n);
        }),
        on(root, "pointerleave", () => hot(null))
      ];
      const rs = rafThrottle(() => {
        if (Math.abs(root.clientWidth - cw) > 1) layout(false);
      });
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(rs) : null;
      if (ro) ro.observe(root);
      const fonts = document.fonts && document.fonts.ready;
      if (fonts) fonts.then(() => {
        if (dead || !root.isConnected) return;
        const w = nodes.map((n) => n.chip.offsetWidth).join();
        if (w !== nodes.map((n) => n.w).join()) layout(false);
      });
      return () => {
        dead = true;
        offs.forEach((f2) => f2());
        stopVis();
        rs.cancel();
        if (ro) ro.disconnect();
        nodes.forEach((n) => n.chip.getAnimations().forEach((a) => a.cancel()));
        svg.remove();
        root.classList.remove("spark-tree-on", "spark-tree--mind", "spark-tree--down", "spark-tree--right", "spark-tree--pending");
        unwind();
        [root, ...nodes.map((n) => n.chip)].forEach((n) => {
          if (n.getAttribute("style") === "") n.removeAttribute("style");
        });
      };
    }
  };

  // src/charts/diagram-wardley.js
  var EDGE4 = [0, 0.17, 0.4, 0.7, 1];
  var fitText = (t, w, ch) => {
    const max = Math.floor(w / ch), a = t.length > max ? t.replace(/\s*\(.*$/, "") : t;
    return a.length > max ? a.slice(0, Math.max(1, max - 1)) + "\u2026" : a;
  };
  var c01 = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
  };
  var diagram_wardley_default = {
    name: "diagram-wardley",
    selector: ".spark-diagram-wardley",
    lazy: true,
    defaults: { data: "", stages: ["Genesis", "Custom", "Product", "Commodity"], height: 420, animate: true, title: "", xLabel: "Evolution", yLabel: "Value chain" },
    init(el, o) {
      let model = {};
      try {
        const j = el.querySelector(':scope > script[type="application/json"]');
        model = JSON.parse(o.data || j && j.textContent || "{}") || {};
      } catch (err) {
        console.warn("[spark] wardley data", err);
      }
      const comps = (Array.isArray(model.components) ? model.components : []).filter((c) => c && c.name != null).map((c) => {
        var _a;
        return {
          name: String(c.name),
          e: c01(c.evolution),
          v: c01(c.visibility),
          inertia: !!c.inertia,
          to: c.to == null && c.move == null ? null : c01((_a = c.to) != null ? _a : c.move),
          tone: typeof c.tone === "string" ? c.tone : ""
        };
      });
      const byName = new Map(comps.map((c, i) => [c.name, i]));
      const links = (Array.isArray(model.links) ? model.links : []).map((l) => l && [byName.get(String(l.from)), byName.get(String(l.to))]).filter((l) => l && l[0] != null && l[1] != null && l[0] !== l[1]);
      if (!comps.length) return;
      const stages = o.stages.length ? o.stages.map((x) => phrase(x)) : EDGE4.slice(1).map(() => "");
      const bounds = stages.length === 4 ? EDGE4 : stages.map((_, i) => i / stages.length).concat(1);
      const deps = comps.map((_, i) => links.filter((l) => l[0] === i).map((l) => comps[l[1]].name));
      const uid5 = "spark-wm" + Math.random().toString(36).slice(2, 7);
      const H = Math.max(200, o.height | 0 || 420);
      let svg, W = 0, timer = 0;
      el.classList.add("spark-wardley-on");
      function draw(first) {
        W = Math.max(280, el.clientWidth);
        if (svg) svg.remove();
        svg = s("svg", { class: "spark-wardley__svg", viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "group", "aria-label": o.title || el.getAttribute("aria-label") || phrase("Wardley map"), focusable: "false" });
        el.appendChild(svg);
        const pl = 44, pr = 14, pt2 = 12, pb = 34, iw = W - pl - pr, ih = H - pt2 - pb;
        const X = (e) => pl + e * iw, Y = (v) => pt2 + (1 - v) * ih;
        const defs2 = s("defs", {}, svg);
        const mk = s("marker", { id: uid5, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs2);
        s("path", { d: "M0,1 L10,5 L0,9 z", fill: "currentColor" }, mk);
        const mv = mk.cloneNode(true);
        mv.id = uid5 + "m";
        mv.setAttribute("class", "spark-wardley__tip");
        defs2.appendChild(mv);
        const ax = s("g", { class: "spark-wardley__axis", "aria-hidden": "true" }, svg);
        s("path", { d: `M${pl},${pt2}V${pt2 + ih}H${pl + iw}`, class: "spark-wardley__line", fill: "none", "marker-start": `url(#${uid5})`, "marker-end": `url(#${uid5})` }, ax);
        stages.forEach((name, i) => {
          if (i) s("line", { x1: X(bounds[i]), x2: X(bounds[i]), y1: pt2, y2: pt2 + ih, class: "spark-wardley__stage" }, ax);
          s("text", { x: X((bounds[i] + bounds[i + 1]) / 2), y: pt2 + ih + 16, "text-anchor": "middle", style: W < 420 ? "font-size:10px" : null }, ax).textContent = fitText(name, (bounds[i + 1] - bounds[i]) * iw, W < 420 ? 5.2 : 6.2);
        });
        s("text", { x: pl + iw, y: H - 4, "text-anchor": "end", class: "spark-wardley__title" }, ax).textContent = phrase(o.xLabel) + " \u2192";
        const yt = s("text", { x: 12, y: pt2 + ih / 2, "text-anchor": "middle", transform: `rotate(-90 12 ${pt2 + ih / 2})`, class: "spark-wardley__title" }, ax);
        yt.textContent = phrase(o.yLabel);
        s("text", { x: pl - 6, y: pt2 + 10, "text-anchor": "end" }, ax).textContent = phrase("Visible");
        s("text", { x: pl - 6, y: pt2 + ih, "text-anchor": "end" }, ax).textContent = phrase("Hidden");
        const lg = s("g", { class: "spark-wardley__links", "aria-hidden": "true" }, svg);
        const lk = links.map(([a, b]) => s("line", { x1: X(comps[a].e), y1: Y(comps[a].v), x2: X(comps[b].e), y2: Y(comps[b].v), class: "spark-wardley__link" }, lg));
        comps.forEach((c, i) => {
          if (c.to == null || c.to === c.e) return;
          const dir = Math.sign(c.to - c.e), x1 = X(c.e) + 9 * dir, x2 = X(c.to);
          if (Math.abs(x2 - X(c.e)) < 14) return;
          s("circle", { cx: x2, cy: Y(c.v), r: 6, class: "spark-wardley__ghost" }, lg);
          s("line", { x1, y1: Y(c.v), x2: x2 - 8 * dir, y2: Y(c.v), class: "spark-wardley__move", "marker-end": `url(#${uid5}m)` }, lg);
        });
        const nodes = comps.map((c, i) => {
          const g = s("g", {
            class: "spark-wardley__node",
            tabindex: 0,
            role: "img",
            style: `--i:${i}`,
            "aria-label": phrase("{0}: evolution {1}%, visibility {2}%", c.name, Math.round(c.e * 100), Math.round(c.v * 100)) + (deps[i].length ? ", " + phrase("depends on {0}", deps[i].join(", ")) : "") + (c.to != null ? ", " + phrase("planned to evolve to {0}%", Math.round(c.to * 100)) : "")
          }, svg);
          if (c.tone) g.style.setProperty("--spark-tone", `var(--sh-${c.tone}, ${c.tone})`);
          const x = X(c.e), y = Y(c.v), right = c.e > 0.8;
          s("circle", { cx: x, cy: y, r: 6, class: "spark-wardley__dot" }, g);
          if (c.inertia) s("rect", { x: x + 10, y: y - 9, width: 3, height: 18, class: "spark-wardley__inertia" }, g);
          const moves = c.to != null && c.to !== c.e;
          const under = right && y + 22 < pt2 + ih;
          const t = s("text", under && !moves ? { x: x + 6, y: y + 20, "text-anchor": "end" } : moves ? { x, y: y - 13, "text-anchor": right ? "end" : "middle" } : { x: right ? x - 11 : x + (c.inertia ? 18 : 11), y: y + 4, "text-anchor": right ? "end" : "start" }, g);
          t.textContent = c.name;
          return g;
        });
        const hot = (i) => {
          const rel = new Set(i == null ? [] : [i]);
          links.forEach(([a, b], k) => {
            const on_ = i != null && (a === i || b === i);
            lk[k].classList.toggle("is-hot", on_);
            if (on_) {
              rel.add(a);
              rel.add(b);
            }
          });
          svg.classList.toggle("has-hot", i != null);
          nodes.forEach((g, k) => g.classList.toggle("is-hot", rel.has(k)));
        };
        const idx = (e) => nodes.indexOf(e.target.closest && e.target.closest(".spark-wardley__node"));
        svg.addEventListener("pointerover", (e) => {
          const i = idx(e);
          hot(i < 0 ? null : i);
        });
        svg.addEventListener("pointerleave", () => hot(null));
        svg.addEventListener("focusin", (e) => {
          const i = idx(e);
          if (i >= 0) hot(i);
        });
        svg.addEventListener("focusout", () => hot(null));
        if (first && o.animate && motionOK()) {
          el.classList.add("is-anim");
          timer = setTimeout(() => el.classList.remove("is-anim"), 900 + comps.length * 40);
        }
      }
      draw(true);
      let lastW = el.clientWidth;
      const rs = rafThrottle(() => {
        const w = el.clientWidth;
        if (Math.abs(w - lastW) > 1) {
          lastW = w;
          draw(false);
        }
      });
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(rs) : null;
      ro && ro.observe(el);
      return () => {
        clearTimeout(timer);
        rs.cancel();
        ro && ro.disconnect();
        svg && svg.remove();
        el.classList.remove("spark-wardley-on", "is-anim");
      };
    }
  };

  // src/spark-entry.js
  var defs = [diagram_blueprint_default, diagram_cycle_default, diagram_fishbone_default, diagram_flow_default, diagram_kanban_default, diagram_sequence_default, diagram_storymap_default, diagram_tree_default, diagram_wardley_default];
  if (window.Spark) window.Spark.charts = lib_exports;
  else window.SparkChartKit = lib_exports;
  if (window.Spark) window.Spark.define(defs);
  else (window.SparkPending = window.SparkPending || []).push(...defs);
})();
