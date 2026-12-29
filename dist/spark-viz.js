/*! Spark Viz v0.10.0 | MIT | https://github.com/asticore/spark */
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
    const json6 = el.querySelector(':scope > script[type="application/json"]');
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
      if (!out && json6) out = JSON.parse(json6.textContent);
    } catch (err) {
      console.warn("[spark] chart data", err);
    }
    if (!out || typeof out !== "object") out = {};
    const arr6 = (v) => Array.isArray(v) ? v : [];
    if (Array.isArray(out)) {
      if (out.length && out.every((d) => d == null || typeof d !== "object" || !Array.isArray(d) && !("data" in d) && !("values" in d))) out = { data: out };
      else out = { series: out };
    }
    let series = arr6(out.series || out.datasets).filter((x) => x != null).map((s0, i) => {
      var _a, _b, _c;
      const sr = Array.isArray(s0) ? { values: s0 } : typeof s0 === "object" ? s0 : { values: [s0] };
      const values = arr6(sr.values || sr.data).map((v) => num(v && typeof v === "object" ? v.value : v));
      return { name: String((_c = (_b = (_a = sr.name) != null ? _a : sr.label) != null ? _b : o.names[i]) != null ? _c : phrase("Series {0}", i + 1)), values, color: typeof sr.color === "string" ? sr.color : void 0 };
    });
    const flat = arr6(out.data);
    if (!series.length && flat.length) series = [{ name: String(o.names[0] || ""), values: flat.map((d) => num(d && typeof d === "object" ? d.value : d)) }];
    const n = mx(series.map((s0) => s0.values.length), 0);
    const labels = (o.labels.length ? o.labels : arr6(out.labels).length ? arr6(out.labels) : flat.map((d) => d && typeof d === "object" ? d.label : void 0)).slice(0, Math.max(n, o.labels.length));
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
    const f = (v) => r0 + (v - d0) * k;
    f.invert = (r) => d0 + (r - r0) / (k || 1);
    return f;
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
          const q2 = linear([Math.log10(min), Math.log10(max2)], [r0, r1]);
          return (x) => x > 0 ? q2(Math.log10(x)) : r0;
        } };
      }
      console.warn("[spark] chart: a log axis needs values above 0");
    }
    const cap2 = top > lo, n = nice(lo, cap2 ? top : hi, count), max = cap2 ? top : n.max, cut2 = cap2 || mn(vals) < n.min;
    return { min: n.min, max, ticks: n.ticks.filter((t) => t <= max), cut: cut2, f: (r0, r1) => linear([n.min, max], [r0, r1]) };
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
  var runs = (pts4) => pts4.reduce((a, p) => {
    if (p[1] == null) a.push([]);
    else a[a.length - 1].push(p);
    return a;
  }, [[]]).filter((r) => r.length);
  function linePath(pts4, smooth = true) {
    if (!pts4.length) return "";
    if (pts4.some((p) => p[1] == null)) return runs(pts4).map((r) => linePath(r, smooth)).join("");
    if (pts4.length === 1) return `M${pts4[0][0]},${pts4[0][1]}h0`;
    if (!smooth || pts4.length < 3) return "M" + pts4.map((p) => `${p[0]},${p[1]}`).join("L");
    const n = pts4.length, dx = [], m = [], t = [];
    for (let i = 0; i < n - 1; i++) {
      dx[i] = pts4[i + 1][0] - pts4[i][0];
      m[i] = (pts4[i + 1][1] - pts4[i][1]) / (dx[i] || 1);
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (dx[i - 1] + dx[i]) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
    let d = `M${pts4[0][0]},${pts4[0][1]}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += `C${pts4[i][0] + h},${pts4[i][1] + h * t[i]} ${pts4[i + 1][0] - h},${pts4[i + 1][1] - h * t[i + 1]} ${pts4[i + 1][0]},${pts4[i + 1][1]}`;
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
    const f = numberFormat(o), all = (v) => v == null ? phrase("No data") : f(v);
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
      if (taken.some((q2) => Math.abs(q2[0] - x) < q2[2] + r && Math.abs(q2[1] - y) < lh)) return false;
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
        const f = from.map(Number), e = to.map(Number);
        if (f.some((v) => !Number.isFinite(v)) || e.some((v) => !Number.isFinite(v))) return;
        if (f.every((v, i) => v === e[i])) return;
        jobs.push((u) => A.forEach((a, i) => n.setAttribute(a, u >= 1 ? to[i] : f[i] + (e[i] - f[i]) * u)));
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
    return () => offs.forEach((f) => f());
  }
  function chart(el, o, draw) {
    const id = "spark-c" + ++uid;
    const restore = { pos: el.style.position, iso: el.style.isolation };
    const deco = o.background;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    if (deco) el.style.isolation = "isolate";
    const wrap = document.createElement("div");
    wrap.className = "spark-chart__wrap" + (deco ? " spark-chart__wrap--bg" : "");
    if (deco) wrap.setAttribute("aria-hidden", "true");
    const svg = s("svg", { class: "spark-chart__svg", role: deco ? null : "img", "aria-labelledby": deco ? null : id + "-t", focusable: "false" });
    const title = s("title", { id: id + "-t" }, svg);
    wrap.appendChild(svg);
    const tip = document.createElement("div");
    tip.className = "spark-chart__tip";
    tip.setAttribute("role", "status");
    tip.hidden = true;
    const legend = document.createElement("div");
    legend.className = "spark-chart__legend";
    const sr = document.createElement("ul");
    sr.className = "spark-chart__sr";
    if (deco) el.prepend(wrap);
    else el.append(wrap, tip, legend, sr);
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
      wrap.appendChild(reset);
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
            for (let q2 = 0; q2 < marks.length; q2++) {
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
      const at = (q2) => pos({ clientX: q2[0], clientY: q2[1] })[0];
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
      offs.forEach((f) => f());
      stopVis();
      onResize.cancel();
      endTween();
      el.classList.remove("spark-chart--zoom");
      if (ro) ro.disconnect();
      wrap.remove();
      tip.remove();
      legend.remove();
      sr.remove();
      el.classList.remove("spark-chart");
      el.style.position = restore.pos;
      el.style.isolation = restore.iso;
    };
  }

  // src/charts/viz-arc.js
  var arr = (v) => Array.isArray(v) ? v : [];
  var norm = (d, sort) => {
    d = d && typeof d === "object" ? d : {};
    let N = arr(d.nodes).map((n) => n && typeof n === "object" ? { ...n } : { id: n }).filter((n) => n.id != null).map((n) => ({ ...n, id: String(n.id), deg: 0 }));
    const id = (v) => String(v && typeof v === "object" ? v.id : v);
    const L = arr(d.links).filter((l) => l && N.some((n) => n.id === id(l.source)) && N.some((n) => n.id === id(l.target)) && id(l.source) !== id(l.target)).map((l) => ({ s: id(l.source), t: id(l.target), v: +l.value || 1 }));
    L.forEach((l) => N.forEach((n) => {
      if (n.id === l.s || n.id === l.t) n.deg++;
    }));
    if (sort === "group") N = N.map((n, i) => [n, i]).sort((a, b) => String(a[0].group).localeCompare(String(b[0].group)) || a[1] - b[1]).map((x) => x[0]);
    else if (sort === "degree") N = N.map((n, i) => [n, i]).sort((a, b) => b[0].deg - a[0].deg || a[1] - b[1]).map((x) => x[0]);
    return { N, L };
  };
  var viz_arc_default = {
    name: "viz-arc",
    selector: ".spark-viz-arc",
    lazy: true,
    defaults: { ...COMMON, height: 280, legend: false, sort: "", radius: 5 },
    init(el, o) {
      const read = (r) => {
        try {
          return norm(typeof r === "string" ? JSON.parse(r) : r, o.sort);
        } catch (e) {
          return norm(null);
        }
      };
      const j = el.querySelector(':scope > script[type="application/json"]');
      let d = read((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        d = e.detail ? read(e.detail) : d;
      });
      let applyHide = () => {
      };
      const gl = groupLegend(el, o, () => applyHide());
      const draw = ({ g, w, h, deco }) => {
        const { N, L } = d, n = N.length;
        if (!n) return [];
        const groups = [...new Set(N.map((x) => x.group))], pal = palette(el, o, groups.length);
        const col = (x) => pal[groups.indexOf(x.group)];
        gl.set(groups.some((x) => x != null) ? groups.map((x, i) => ({ key: x, label: x == null ? phrase("Other") : String(x), color: pal[i] })) : []);
        const texts = [];
        const pad = deco ? { t: 4, b: 4, l: 8, r: 8 } : { t: 8, b: 56, l: 16, r: 16 };
        const step = n > 1 ? (w - pad.l - pad.r) / (n - 1) : 0, y0 = h - pad.b;
        const X = (i) => n > 1 ? pad.l + i * step : w / 2;
        const ix = new Map(N.map((x, i) => [x.id, i]));
        const ratio = Math.min(1, (y0 - pad.t) / Math.max(1, (n - 1) * step / 2));
        const maxV = Math.max(...L.map((l) => l.v), 1);
        const marks = N.map((x, i) => {
          var _a;
          return { x: X(i), y: y0, label: (_a = x.label) != null ? _a : x.id, series: x.group != null ? String(x.group) : "", value: x.deg, valueText: phrase(x.deg === 1 ? "{0} link" : "{0} links", x.deg), index: i, rel: [] };
        });
        L.forEach((l, k) => {
          var _a, _b;
          const a = ix.get(l.s), b = ix.get(l.t), x1 = X(Math.min(a, b)), x2 = X(Math.max(a, b)), rx = (x2 - x1) / 2;
          const node = s("path", { d: `M${x1},${y0}A${rx},${rx * ratio} 0 0 1 ${x2},${y0}`, fill: "none", stroke: col(N[a]), "stroke-opacity": 0.4, "stroke-width": +(1 + 4 * Math.sqrt(l.v / maxV)).toFixed(2), pathLength: 1, class: "spark-chart__mark spark-chart__draw spark-viz__arc", style: `--i:${k % 20}` }, g);
          const m = marks.length;
          marks[a].rel.push(m);
          marks[b].rel.push(m);
          marks.push({ x: (x1 + x2) / 2, y: y0 - rx * ratio, label: `${(_a = N[a].label) != null ? _a : N[a].id} \u2192 ${(_b = N[b].label) != null ? _b : N[b].id}`, value: l.v, node, index: m, rel: [a, b], hit: (px, py) => py < y0 - 9 && node.isPointInStroke(new DOMPoint(px, py)) });
        });
        N.forEach((x, i) => {
          var _a;
          const r = o.radius * (1 + Math.min(1, x.deg / 8)) * (deco ? 0.7 : 1);
          marks[i].node = s("circle", { cx: X(i), cy: y0, r, fill: col(x), class: "spark-chart__mark spark-chart__fade", style: `--i:${i % 20}` }, g);
          marks[i].hit = (px, py) => Math.hypot(px - X(i), py - y0) <= r + 4;
          if (!deco && step > 11) {
            const t = s("text", { x: X(i), y: y0 + r + 8, class: "spark-viz__label spark-chart__fade", "text-anchor": step < 40 ? "end" : "middle", "dominant-baseline": "hanging", style: `--i:${i % 20}` }, g);
            if (step < 40) t.setAttribute("transform", `rotate(-60 ${X(i)} ${y0 + r + 8})`);
            t.textContent = (_a = x.label) != null ? _a : x.id;
            texts[i] = t;
          }
        });
        applyHide = () => {
          const off = N.map((x) => gl.off(x.group));
          N.forEach((x, i) => {
            marks[i].node.style.display = off[i] ? "none" : "";
            marks[i].skip = off[i];
            if (texts[i]) texts[i].style.display = off[i] ? "none" : "";
          });
          L.forEach((l, k) => {
            const a = ix.get(l.s), b = ix.get(l.t), m = marks[n + k];
            m.node.style.display = off[a] || off[b] ? "none" : "";
            m.skip = off[a] || off[b];
          });
        };
        applyHide();
        return marks;
      };
      draw.radius = 1;
      const stop = chart(el, o, draw);
      return () => {
        offData();
        stop();
        gl.destroy();
      };
    }
  };

  // src/charts/viz-bundle.js
  var arr2 = (v) => Array.isArray(v) ? v : [];
  var norm2 = (d) => {
    if (typeof d === "string") {
      try {
        d = JSON.parse(d);
      } catch (e) {
        d = null;
      }
    }
    d = d && typeof d === "object" ? d : {};
    const info = /* @__PURE__ */ new Map(), kids = /* @__PURE__ */ new Map([["", []]]);
    const add = (id, meta) => {
      const seg = id.split(".");
      for (let k = 1; k <= seg.length; k++) {
        const p = seg.slice(0, k).join("."), par = seg.slice(0, k - 1).join(".");
        if (!kids.has(p)) {
          kids.set(p, []);
          kids.get(par).push(p);
        }
      }
      info.set(id, meta);
    };
    cap(arr2(d.nodes), 1500, "viz-bundle nodes").forEach((n) => {
      const o = n && typeof n === "object" ? n : { id: n };
      if (o.id != null && String(o.id)) add(String(o.id), o);
    });
    const links = cap(arr2(d.links), 4e3, "viz-bundle links").map((l) => l && { s: String(l.source), t: String(l.target) }).filter((l) => l && l.s !== l.t && kids.has(l.s) && kids.has(l.t));
    return { kids, info, links };
  };
  var basis = (P) => {
    if (P.length < 3) return "M" + P.map((p) => p.join(",")).join("L");
    let d = "M" + P[0], [x0, y0] = P[0], [x1, y1] = P[1];
    d += `L${(5 * x0 + x1) / 6},${(5 * y0 + y1) / 6}`;
    P.slice(2).concat([P[P.length - 1]]).forEach(([x, y]) => {
      d += `C${(2 * x0 + x1) / 3},${(2 * y0 + y1) / 3},${(x0 + 2 * x1) / 3},${(y0 + 2 * y1) / 3},${(x0 + 4 * x1 + x) / 6},${(y0 + 4 * y1 + y) / 6}`;
      x0 = x1;
      y0 = y1;
      x1 = x;
      y1 = y;
    });
    return d + `L${x1},${y1}`;
  };
  var viz_bundle_default = {
    name: "viz-bundle",
    selector: ".spark-viz-bundle",
    lazy: true,
    defaults: { ...COMMON, height: 520, legend: false, label: true, beta: 0.85 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let d = norm2((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        d = e.detail ? norm2(e.detail) : d;
      });
      let paths = [], ends = [];
      const draw = ({ g, w, h, deco }) => {
        paths = [];
        ends = [];
        const { kids, links } = d;
        if (kids.size < 2) return [];
        const leaves = [], pos = /* @__PURE__ */ new Map(), dep = /* @__PURE__ */ new Map(), par = /* @__PURE__ */ new Map();
        let maxD = 1;
        const walk = (id, dp) => {
          dep.set(id, dp);
          maxD = Math.max(maxD, dp);
          const c = kids.get(id);
          if (!c.length) {
            leaves.push(id);
            return;
          }
          c.forEach((k) => {
            par.set(k, id);
            walk(k, dp + 1);
          });
        };
        walk("", 0);
        const lab = o.label && !deco, pad = deco ? 4 : lab ? 90 : 16, cx = w / 2, cy = h / 2, R = Math.max(20, Math.min(w, h) / 2 - pad);
        const ang = new Map(leaves.map((id, i) => [id, i / leaves.length * 2 * Math.PI]));
        const place2 = (id) => {
          const c = kids.get(id);
          if (!c.length) return ang.get(id);
          const a = c.map(place2);
          const m = Math.atan2(a.reduce((q2, v) => q2 + Math.sin(v), 0), a.reduce((q2, v) => q2 + Math.cos(v), 0));
          ang.set(id, m);
          return m;
        };
        place2("");
        kids.forEach((_, id) => {
          const r = kids.get(id).length ? R * dep.get(id) / (maxD + 1) : R, a = ang.get(id);
          pos.set(id, [cx + r * Math.sin(a), cy - r * Math.cos(a)]);
        });
        const chain = (id) => {
          const c = [id];
          while (par.has(c[c.length - 1])) c.push(par.get(c[c.length - 1]));
          return c;
        };
        const beta = Math.max(0, Math.min(1, isFinite(o.beta) ? o.beta : 0.85));
        const pal = palette(el, o, 3), top = [...new Set(leaves.map((id) => id.split(".")[0]))], gp = palette(el, o, top.length);
        const lg = s("g", { class: "spark-viz__links", style: `--spark-out:${pal[1]};--spark-inc:${pal[2]}` }, g);
        links.forEach((l) => {
          const a = chain(l.s), b = chain(l.t);
          while (a.length > 1 && b.length > 1 && a[a.length - 1] === b[b.length - 1] && a[a.length - 2] === b[b.length - 2]) {
            a.pop();
            b.pop();
          }
          const ids = a.concat(b.slice(0, -1).reverse()), P = ids.map((id) => pos.get(id)), n = P.length - 1;
          const Q = P.map((p, i) => [beta * p[0] + (1 - beta) * (P[0][0] + (P[n][0] - P[0][0]) * i / n), beta * p[1] + (1 - beta) * (P[0][1] + (P[n][1] - P[0][1]) * i / n)].map((v) => +v.toFixed(1)));
          paths.push(s("path", { d: basis(Q), class: "spark-viz__bundle", fill: "none" }, lg));
          ends.push(l);
        });
        const ng = s("g", { class: "spark-viz__nodes" }, g);
        const ix = new Map(leaves.map((id, i) => [id, i]));
        return leaves.map((id, i) => {
          var _a;
          const [x, y] = pos.get(id), a = ang.get(id), deg = (a * 180 / Math.PI + 270) % 360, flip = deg > 90 && deg < 270, meta = d.info.get(id) || {}, name = String((_a = meta.label) != null ? _a : id.split(".").pop());
          const node = s("circle", { cx: x, cy: y, r: deco ? 2.5 : 4, fill: gp[top.indexOf(id.split(".")[0])], class: "spark-chart__mark spark-chart__fade spark-viz__node", style: `--i:${i % 20}` }, ng);
          if (lab) {
            const t = s("text", { class: "spark-viz__label", transform: `translate(${x} ${y}) rotate(${flip ? deg + 180 : deg}) translate(${flip ? -8 : 8} 0)`, "text-anchor": flip ? "end" : "start", "dominant-baseline": "middle" }, ng);
            t.textContent = name;
          }
          const out = [], inc = [];
          ends.forEach((l, k) => {
            if (l.s === id) out.push(ix.get(l.t));
            if (l.t === id) inc.push(ix.get(l.s));
          });
          return { x, y, label: name, series: id.split(".").slice(0, -1).join("."), value: out.length + inc.length, valueText: `${out.length} out, ${inc.length} in`, node, index: i, fullId: id, rel: out.concat(inc).filter((v) => v != null) };
        });
      };
      draw.radius = 14;
      draw.onShow = (m) => paths.forEach((p, k) => {
        const l = ends[k], id = m && m.fullId;
        p.classList.toggle("is-out", !!m && l.s === id);
        p.classList.toggle("is-inc", !!m && l.t === id);
        p.classList.toggle("is-dim", !!m && l.s !== id && l.t !== id);
      });
      const stop = chart(el, { ...o, data: "" }, draw);
      return () => {
        offData();
        stop();
        paths = [];
        ends = [];
      };
    }
  };

  // src/charts/viz-cartogram.js
  var json = (v) => {
    try {
      return typeof v === "string" ? v.trim() ? JSON.parse(v) : null : v;
    } catch (e) {
      return null;
    }
  };
  var regions = (d) => {
    d = json(d);
    if (d && !Array.isArray(d) && Array.isArray(d.regions)) d = d.regions;
    return cap(Array.isArray(d) ? d : [], 400, "viz-cartogram regions").filter((r) => r && typeof r === "object" && isFinite(r.x) && isFinite(r.y) && r.x !== null && r.y !== null).map((r, i) => {
      var _a, _b, _c, _d;
      return { id: String((_a = r.id) != null ? _a : i), label: String((_d = (_c = (_b = r.label) != null ? _b : r.name) != null ? _c : r.id) != null ? _d : i), v: Math.max(0, +r.value || 0), x: +r.x, y: +r.y, g: r.group };
    });
  };
  var viz_cartogram_default = {
    name: "viz-cartogram",
    selector: ".spark-viz-cartogram",
    lazy: true,
    defaults: { ...COMMON, height: 380, legend: false, label: true, padding: 1.5 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let R = regions((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        R = e.detail ? regions(e.detail) : R;
      });
      const draw = ({ g, w, h, deco, fmt, colors }) => {
        if (!R.length) return [];
        const m = deco ? 4 : 14, pw = Math.max(10, w - 2 * m), ph = Math.max(10, h - 2 * m);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        R.forEach((r) => {
          x0 = Math.min(x0, r.x);
          x1 = Math.max(x1, r.x);
          y0 = Math.min(y0, r.y);
          y1 = Math.max(y1, r.y);
        });
        const k = Math.min(pw / (x1 - x0 || 1), ph / (y1 - y0 || 1));
        const ox = m + (pw - (x1 - x0) * k) / 2, oy = m + (ph - (y1 - y0) * k) / 2;
        const vmax = Math.max(...R.map((r) => r.v)) || 1, sum = R.reduce((a, r) => a + r.v, 0) || 1;
        const c = Math.min(Math.sqrt(0.35 * pw * ph / Math.PI / sum), Math.min(pw, ph) / 4 / Math.sqrt(vmax));
        const N = R.map((r) => {
          const px = ox + (r.x - x0) * k, py = oy + (r.y - y0) * k;
          return { ...r, ax: px, ay: py, px, py, r: Math.max(2.5, c * Math.sqrt(r.v)) };
        });
        const gap = Math.max(0, +o.padding || 0);
        for (let it = 0; it < 300; it++) {
          let worst = 0;
          for (let i = 0; i < N.length; i++) for (let q2 = i + 1; q2 < N.length; q2++) {
            const a = N[i], b = N[q2];
            let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy);
            const ov = a.r + b.r + gap - d;
            if (ov <= 0) continue;
            if (d < 1e-6) {
              dx = Math.cos(i + q2);
              dy = Math.sin(i + q2);
              d = 1;
            }
            worst = Math.max(worst, ov);
            const f = ov / 2 / d, wa = b.r * b.r / (a.r * a.r + b.r * b.r);
            a.px -= dx * f * 2 * wa;
            a.py -= dy * f * 2 * wa;
            b.px += dx * f * 2 * (1 - wa);
            b.py += dy * f * 2 * (1 - wa);
          }
          N.forEach((n) => {
            n.px += (n.ax - n.px) * 0.02;
            n.py += (n.ay - n.py) * 0.02;
            n.px = Math.max(m + n.r, Math.min(w - m - n.r, n.px));
            n.py = Math.max(m + n.r, Math.min(h - m - n.r, n.py));
          });
          if (worst < 0.25 && it > 5) break;
        }
        const groups = [...new Set(N.map((n) => n.g))], hasG = N.some((n) => n.g != null), pal = palette(el, o, groups.length), cg = s("g", { class: "spark-viz__bubbles" }, g);
        const lab = o.label && !deco;
        return N.map((n, i) => {
          const fill = hasG ? pal[groups.indexOf(n.g)] : `color-mix(in srgb, ${colors[0]} ${Math.round(30 + 70 * n.v / vmax)}%, var(--sh-surface, #fff))`;
          const node = s("circle", { cx: n.px.toFixed(1), cy: n.py.toFixed(1), r: n.r.toFixed(1), fill, class: "spark-chart__mark spark-chart__fade spark-viz__bubble", style: `--i:${i % 20}` }, cg);
          if (lab && n.r * 2 > n.label.length * 6.4 + 6) {
            const t = s("text", { x: n.px, y: n.py, class: "spark-viz__tag", "text-anchor": "middle", "dominant-baseline": "middle" }, cg);
            t.textContent = n.label;
          }
          return { x: n.px, y: n.py, label: n.label, series: n.g != null ? String(n.g) : "", value: n.v, node, index: i, hit: (qx, qy) => Math.hypot(qx - n.px, qy - n.py) <= n.r };
        });
      };
      draw.radius = 1;
      const stop = chart(el, { ...o, data: "" }, draw);
      return () => {
        offData();
        stop();
      };
    }
  };

  // src/charts/viz-chord.js
  var TAU = Math.PI * 2;
  var norm3 = (d, o) => {
    if (Array.isArray(d)) d = { matrix: d };
    d = d && typeof d === "object" ? d : {};
    const M = (Array.isArray(d.matrix) ? d.matrix : []).map((r) => (Array.isArray(r) ? r : []).map((v) => Math.max(0, +v || 0)));
    const n = M.length, L = o.labels.length ? o.labels : Array.isArray(d.labels) ? d.labels : [];
    return { M: M.map((r) => Array.from({ length: n }, (_, i) => r[i] || 0)), L: M.map((_, i) => {
      var _a;
      return String((_a = L[i]) != null ? _a : i + 1);
    }) };
  };
  var viz_chord_default = {
    name: "viz-chord",
    selector: ".spark-viz-chord",
    lazy: true,
    defaults: { ...COMMON, height: 380, legend: false, gap: 0.04 },
    init(el, o) {
      const read = (r) => {
        try {
          return norm3(typeof r === "string" ? JSON.parse(r) : r, o);
        } catch (e) {
          return norm3(null, o);
        }
      };
      const j = el.querySelector(':scope > script[type="application/json"]');
      let d = read((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        d = e.detail ? read(e.detail) : d;
      });
      const draw = ({ g, w, h, hidden, fmt, deco }) => {
        const keep = d.M.map((_, i) => i).filter((i) => !hidden.has(i)), M = keep.map((i) => keep.map((j2) => d.M[i][j2])), L = keep.map((i) => d.L[i]), n = M.length;
        const tot = M.map((r, i) => r.reduce((a2, v) => a2 + v, 0) + M.reduce((a2, q2) => a2 + q2[i], 0) - M[i][i]);
        const sum = M.reduce((a2, r) => a2 + r.reduce((x, v) => x + v, 0), 0);
        if (!n || !sum) return [];
        const all = palette(el, o, d.M.length), pal = keep.map((i) => all[i]);
        const out = M.map((r) => r.reduce((a2, v) => a2 + v, 0)), inn = M.map((_, i) => M.reduce((a2, r) => a2 + r[i], 0)), k = (TAU - n * o.gap) / tot.reduce((a2, v) => a2 + v, 0);
        let a = 0;
        const A = tot.map((t) => {
          const r = [a, a + t * k];
          a += t * k + o.gap;
          return r;
        });
        const sub = M.map((_, i) => {
          let p = A[i][0];
          return M.map((__, j2) => {
            const q2 = [p, p + (i === j2 ? M[i][i] : M[i][j2] + M[j2][i]) * k];
            p = q2[1];
            return q2;
          });
        });
        const pad = deco ? 4 : 18 + Math.min(90, Math.max(...L.map((l) => l.length)) * 6);
        const R = Math.max(30, Math.min(w - 2 * pad, h - 2 * (deco ? 4 : 24)) / 2), cx = w / 2, cy = h / 2, ri = R - (deco ? R * 0.1 : 12);
        const P = (r, an) => pt(cx, cy, r, an).join(",");
        const arc = (r, a0, a1, sw = 1) => `A${r},${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${sw} ${P(r, a1)}`;
        const hit = (node) => (px, py) => node.isPointInFill(new DOMPoint(px, py));
        const marks = [];
        M.forEach((_, i) => {
          const [a0, a1] = A[i], m = (a0 + a1) / 2, e = Math.min(a1, a0 + TAU - 1e-4), c = pt(cx, cy, (R + ri) / 2, m);
          const node = s("path", { d: `M${P(R, a0)}${arc(R, a0, e)}L${P(ri, e)}${arc(ri, e, a0, 0)}Z`, fill: pal[i], class: "spark-chart__mark spark-chart__fade", style: `--i:${i}` }, g);
          marks.push({
            x: c[0],
            y: c[1],
            label: L[i],
            value: tot[i],
            node,
            index: i,
            rel: [],
            hit: hit(node),
            html: `<strong>${esc(L[i])}</strong><span>${esc(phrase("out {0} \xB7 in {1}", fmt(out[i]), fmt(inn[i])))}</span>`
          });
          if (!deco) {
            const [x, y] = pt(cx, cy, R + 8, m), sn = Math.sin(m), cs = Math.cos(m);
            s("text", { x, y, "text-anchor": sn > 0.1 ? "start" : sn < -0.1 ? "end" : "middle", "dominant-baseline": cs > 0.3 ? "auto" : cs < -0.3 ? "hanging" : "middle", class: "spark-chart__value spark-viz__label spark-chart__fade", style: `--i:${i}` }, g).textContent = L[i];
          }
        });
        M.forEach((_, i) => M.forEach((__, j2) => {
          if (j2 < i || M[i][j2] + M[j2][i] <= 0) return;
          const [s0, s1] = sub[i][j2], [t0, t1] = sub[j2][i], rib = marks.length, same = i === j2;
          const node = s("path", {
            d: `M${P(ri, s0)}${arc(ri, s0, s1)}` + (same ? "" : `Q${cx},${cy} ${P(ri, t0)}${arc(ri, t0, t1)}`) + `Q${cx},${cy} ${P(ri, s0)}Z`,
            fill: pal[M[i][j2] >= M[j2][i] ? i : j2],
            "fill-opacity": 0.6,
            class: "spark-chart__mark spark-chart__fade",
            style: `--i:${rib}`
          }, g);
          const c = pt(cx, cy, ri * 0.6, same ? (s0 + s1) / 2 : (s0 + s1 + t0 + t1) / 4), f = (v) => esc(fmt(v));
          marks[i].rel.push(rib);
          if (!same) marks[j2].rel.push(rib);
          marks.push({
            x: c[0],
            y: c[1],
            label: same ? L[i] : `${L[i]} \u2192 ${L[j2]}`,
            value: M[i][j2] + M[j2][i],
            node,
            index: rib,
            rel: same ? [i] : [i, j2],
            hit: hit(node),
            html: same ? `<strong>${esc(L[i])} \u2192 ${esc(L[i])}: ${f(M[i][i])}</strong>` : `<strong>${esc(L[i])} \u2192 ${esc(L[j2])}: ${f(M[i][j2])}, ${esc(L[j2])} \u2192 ${esc(L[i])}: ${f(M[j2][i])}</strong>`
          });
        }));
        return marks;
      };
      draw.radius = 1;
      const stop = chart(el, { ...o, names: o.names.length ? o.names : d.L }, draw);
      return () => {
        offData();
        stop();
      };
    }
  };

  // src/charts/viz-contour.js
  var json2 = (v) => {
    try {
      return typeof v === "string" ? v.trim() ? JSON.parse(v) : null : v;
    } catch (e) {
      return null;
    }
  };
  var pts = (d) => {
    d = json2(d);
    if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
    return cap(Array.isArray(d) ? d : [], 5e3, "viz-contour points").map((p) => Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]) } : p && typeof p === "object" ? { x: toNum(p.x), y: toNum(p.y) } : null).filter((p) => p && isFinite(p.x) && isFinite(p.y));
  };
  var SEG = { 1: ["LB"], 2: ["BR"], 3: ["LR"], 4: ["RT"], 6: ["BT"], 7: ["LT"], 8: ["TL"], 9: ["TB"], 11: ["TR"], 12: ["RL"], 13: ["RB"], 14: ["BL"] };
  var viz_contour_default = {
    name: "viz-contour",
    selector: ".spark-viz-contour",
    lazy: true,
    defaults: { ...COMMON, height: 360, legend: false, thresholds: 6, bandwidth: 24, points: false },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let P = pts((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        P = e.detail ? pts(e.detail) : P;
      });
      const draw = ({ g, w, h, deco, colors }) => {
        if (!P.length) return [];
        const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
        const ext = (k) => {
          let a = Infinity, b = -Infinity;
          P.forEach((p) => {
            a = Math.min(a, p[k]);
            b = Math.max(b, p[k]);
          });
          return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6);
        };
        const X = ext("x"), Y = ext("y");
        const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
        if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: (i) => sx(X.ticks[i]), fmt: String });
        const pw = Math.max(32, w - pad.l - pad.r), ph = Math.max(32, h - pad.t - pad.b), bw = Math.max(4, o.bandwidth || 24);
        const st = Math.max(3, pw / 160, ph / 160), nx = Math.ceil(pw / st) + 1, ny = Math.ceil(ph / st) + 1, W = nx + 2;
        const D2 = new Float32Array(W * (ny + 2)), R = Math.ceil(2.5 * bw / st);
        P.forEach((p) => {
          const gx = (sx(p.x) - pad.l) / st, gy = (sy(p.y) - pad.t) / st;
          for (let j2 = Math.max(0, Math.round(gy) - R); j2 <= Math.min(ny - 1, Math.round(gy) + R); j2++) for (let i = Math.max(0, Math.round(gx) - R); i <= Math.min(nx - 1, Math.round(gx) + R); i++) {
            const q2 = ((i - gx) ** 2 + (j2 - gy) ** 2) * st * st / (bw * bw);
            D2[(j2 + 1) * W + i + 1] += Math.exp(-q2 / 2);
          }
        });
        let max = 0;
        D2.forEach((v) => {
          if (v > max) max = v;
        });
        if (!(max > 0)) return [];
        const K = Math.max(1, Math.min(12, Math.round(o.thresholds) || 6)), T = Array.from({ length: K }, (_, k) => max * (0.08 + 0.84 * k / K));
        const base = colors[0], cg = s("g", { class: "spark-viz__bands" }, g);
        const cx = (i) => pad.l + (i - 1) * st, cy = (j2) => pad.t + (j2 - 1) * st;
        const bands = T.map((t, k) => {
          const pt2 = /* @__PURE__ */ new Map(), nxt = /* @__PURE__ */ new Map(), at = (i, j2) => D2[j2 * W + i];
          const edge = (e, i, j2) => {
            const hz = e === "T" || e === "B", ei = e === "R" ? i + 1 : i, ej = e === "B" ? j2 + 1 : j2;
            const key = (hz ? "h" : "v") + ei + "," + ej;
            if (!pt2.has(key)) {
              const a = at(ei, ej), b = hz ? at(ei + 1, ej) : at(ei, ej + 1), f = a === b ? 0.5 : (t - a) / (b - a);
              pt2.set(key, hz ? [ei + f, ej] : [ei, ej + f]);
            }
            return key;
          };
          for (let j2 = 0; j2 < ny + 1; j2++) for (let i = 0; i < nx + 1; i++) {
            const a = at(i, j2) >= t, b = at(i + 1, j2) >= t, c = at(i + 1, j2 + 1) >= t, d = at(i, j2 + 1) >= t;
            let idx = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0), sg = SEG[idx];
            if (idx === 10 || idx === 5) {
              const m = (at(i, j2) + at(i + 1, j2) + at(i + 1, j2 + 1) + at(i, j2 + 1)) / 4 >= t;
              sg = idx === 10 ? m ? ["TR", "BL"] : ["TL", "BR"] : m ? ["LT", "RB"] : ["RT", "LB"];
            }
            if (sg) sg.forEach((q2) => nxt.set(edge(q2[0], i, j2), edge(q2[1], i, j2)));
          }
          let dstr = "";
          const seen = /* @__PURE__ */ new Set();
          nxt.forEach((_, k0) => {
            if (seen.has(k0)) return;
            let k2 = k0, guard = 0;
            do {
              seen.add(k2);
              const p = pt2.get(k2);
              dstr += (k2 === k0 ? "M" : "L") + cx(p[0]).toFixed(1) + "," + cy(p[1]).toFixed(1);
              k2 = nxt.get(k2);
            } while (k2 != null && k2 !== k0 && guard++ < 1e5);
            dstr += "Z";
          });
          const node = s("path", { d: dstr, "fill-rule": "evenodd", class: "spark-chart__mark spark-chart__fade spark-viz__band", style: `--i:${k};fill:color-mix(in srgb, ${base} ${Math.round(14 + 86 * k / Math.max(1, K - 1))}%, var(--sh-surface, #fff))` }, cg);
          return { node, k };
        });
        if (o.points && !deco) {
          const pg = s("g", { class: "spark-viz__pts", "aria-hidden": "true" }, g);
          cap(P, 1500, "viz-contour drawn points").forEach((p) => s("circle", { cx: sx(p.x), cy: sy(p.y), r: 1.6 }, pg));
        }
        const band2 = (px, py) => {
          const i = Math.round((px - pad.l) / st) + 1, j2 = Math.round((py - pad.t) / st) + 1;
          if (i < 1 || j2 < 1 || i > nx || j2 > ny) return -1;
          const v = D2[j2 * W + i];
          let k = -1;
          T.forEach((t, q2) => {
            if (v >= t) k = q2;
          });
          return k;
        };
        const sum = T.map(() => [0, 0, 0]);
        for (let j2 = 1; j2 <= ny; j2++) for (let i = 1; i <= nx; i++) {
          const q2 = band2(pad.l + (i - 1) * st, pad.t + (j2 - 1) * st);
          if (q2 >= 0) {
            sum[q2][0] += cx(i);
            sum[q2][1] += cy(j2);
            sum[q2][2]++;
          }
        }
        return bands.map(({ node, k }) => {
          const [x, y, n] = sum[k], lo = Math.round(100 * T[k] / max), hi = k < K - 1 ? Math.round(100 * T[k + 1] / max) : 100;
          return { x: n ? x / n : w / 2, y: n ? y / n : h / 2, label: phrase("Density band {0}", k + 1), value: lo, valueText: phrase("{0}\u2013{1}% of peak density", lo, hi), node, index: k, hit: (px, py) => band2(px, py) === k };
        });
      };
      draw.radius = 1;
      const stop = chart(el, { ...o, data: "" }, draw);
      return () => {
        offData();
        stop();
      };
    }
  };

  // src/charts/viz-distribution.js
  var fin = (a) => a.map(toNum).filter(Number.isFinite);
  var arr3 = (a) => Array.isArray(a) ? a : [];
  function norm4(raw, o) {
    let d = raw;
    try {
      if (typeof d === "string") d = JSON.parse(d);
    } catch (e) {
      d = null;
    }
    if (Array.isArray(d)) d = d.length && d.every((x) => x && typeof x === "object" && !Array.isArray(x)) ? { series: d } : { series: [{ data: d }] };
    d = d && typeof d === "object" ? d : {};
    const series = arr3(d.series).map((sr, i) => {
      var _a, _b;
      sr = Array.isArray(sr) ? { data: sr } : sr || {};
      let v = arr3(sr.data || sr.values);
      if (!v.some(Array.isArray)) v = [v];
      return { name: String((_b = (_a = sr.name) != null ? _a : o.names[i]) != null ? _b : ""), groups: v.map((x) => fin(arr3(x))) };
    });
    const ng = Math.max(1, ...series.map((x) => x.groups.length)), L = o.labels.length ? o.labels : arr3(d.labels);
    series.forEach((x, i) => {
      if (!x.name && series.length > 1) x.name = "Series " + (i + 1);
    });
    return { series, glabels: Array.from({ length: ng }, (_, i) => {
      var _a;
      return String((_a = L[i]) != null ? _a : ng > 1 ? "Group " + (i + 1) : "");
    }) };
  }
  var q = (a, p) => {
    const i = (a.length - 1) * p, f = Math.floor(i);
    return a[f] + (a[Math.ceil(i)] - a[f]) * (i - f);
  };
  var bwOf = (a, o) => {
    if (o.bandwidth > 0) return o.bandwidth;
    const n = a.length, m = a.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, n - 1));
    return 0.9 * (Math.min(sd, (q(a, 0.75) - q(a, 0.25)) / 1.34 || sd) || 1) * Math.pow(n, -0.2);
  };
  var dummy = (N) => JSON.stringify({ labels: N.glabels, series: N.series.map((x) => ({ name: x.name, values: N.glabels.map((_, i) => (x.groups[i] || []).length) })) });
  var viz_distribution_default = {
    name: "viz-distribution",
    selector: ".spark-viz-distribution",
    lazy: true,
    defaults: { ...COMMON, mode: "density", bandwidth: 0, overlap: 0.8, grid: true, height: 0 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let N = norm4(o.data || j && j.textContent, o);
      const byG = () => N.series.length < 2 && N.glabels.length > 1;
      const o2 = { ...o, data: dummy(N), labels: N.glabels, source: "" };
      const offData = on(el, "spark:data", (e) => {
        N = norm4(e.detail, o);
        draw.legendByLabel = byG();
      });
      const draw = ({ g, w, h, data, hidden, visible, deco, fmt }) => {
        const mode = o.mode, hz = mode === "density" || mode === "ridgeline", ridge = mode === "ridgeline", bg = draw.legendByLabel;
        const sIdx = bg ? [0] : visible.map((x) => x.index);
        const gIdx = N.glabels.map((_, i) => i).filter((i) => !(bg && hidden.has(i)));
        const cols = palette(el, o, bg ? N.glabels.length : N.series.length), items = [];
        gIdx.forEach((gi, gx) => sIdx.forEach((si, sx) => {
          const sr = N.series[si], a = arr3(sr && sr.groups[gi]).slice().sort((x, y) => x - y);
          if (!a.length) return;
          const gl = N.glabels[gi], sn = sr.name;
          items.push({ a, gx, sx, color: cols[bg ? gi : si], bw: bwOf(a, o), name: N.series.length > 1 ? gl && N.glabels.length > 1 ? gl + " \xB7 " + sn : sn || gl : gl || sn || "Samples" });
        }));
        if (!items.length) return [];
        const ext = mode === "beeswarm" ? 0 : mode === "violin" ? 2 : 3;
        const lo = Math.min(...items.map((t) => t.a[0] - ext * t.bw)), hi = Math.max(...items.map((t) => t.a[t.a.length - 1] + ext * t.bw));
        const pad = deco ? { t: 0, r: 0, b: 0, l: 0 } : ridge ? { t: 10, r: 12, b: 28, l: 84 } : hz ? { t: 10, r: 12, b: 28, l: 12 } : { t: 12, r: 8, b: 28, l: 44 };
        const sc = nice(lo, hi, Math.max(2, Math.floor((hz ? w : h) / 70)));
        const v = linear([sc.min, sc.max], hz ? [pad.l, w - pad.r] : [h - pad.b, pad.t]);
        const NP = hz ? 80 : 48;
        if (mode !== "beeswarm") items.forEach((t) => {
          t.xs = [];
          t.ys = [];
          for (let i = 0; i < NP; i++) {
            const x = sc.min + (sc.max - sc.min) * i / (NP - 1);
            let sum = 0;
            for (const a of t.a) sum += Math.exp(-0.5 * ((x - a) / t.bw) ** 2);
            t.xs.push(x);
            t.ys.push(sum / (t.a.length * t.bw * 2.5066));
          }
        });
        const dmax = Math.max(...items.map((t) => Math.max(...t.ys || [0])), 1e-9);
        const b = band(gIdx.length, [pad.l, w - pad.r], 0.2), sw = b.bw / sIdx.length;
        if (!deco) {
          if (hz) {
            const ax = s("g", { class: "spark-chart__axis", "aria-hidden": "true" }, g);
            sc.ticks.forEach((t) => {
              if (o.grid) s("line", { x1: v(t), x2: v(t), y1: pad.t, y2: h - pad.b, class: "spark-chart__grid" }, ax);
              s("text", { x: v(t), y: h - pad.b + 16, "text-anchor": "middle" }, ax).textContent = fmt(t);
            });
          } else axes(g, { w, h, pad, y: v, ticks: sc.ticks, labels: gIdx.map((i) => N.glabels[i]), x: (i) => b.x(i) + b.bw / 2, fmt, grid: o.grid });
        }
        const m = items.length, rh = ridge ? (h - pad.t - pad.b) / (m + o.overlap) : 0, amp = rh * (1 + o.overlap);
        const base = h - pad.b, yd = linear([0, dmax], [base, deco ? pad.t : pad.t]);
        const marks = [];
        const info = (t) => {
          const n = t.a.length;
          return `<strong>${esc(t.name)}</strong><span>n <b>${n}</b> \xB7 median <b>${esc(fmt(q(t.a, 0.5)))}</b></span><span>Q1\u2013Q3 <b>${esc(fmt(q(t.a, 0.25)))} \u2013 ${esc(fmt(q(t.a, 0.75)))}</b></span><span>min\u2013max <b>${esc(fmt(t.a[0]))} \u2013 ${esc(fmt(t.a[n - 1]))}</b></span>`;
        };
        items.forEach((t, k) => {
          const f = s("g", { class: "spark-chart__fade", style: `--i:${k}` }, g);
          const med = q(t.a, 0.5), n = t.a.length;
          if (hz) {
            const y0 = ridge ? pad.t + amp + k * rh : base, sy = ridge ? rh * (1 + o.overlap) / dmax : (base - pad.t) / dmax;
            const pts4 = t.xs.map((x, i) => [v(x), y0 - t.ys[i] * sy]), d = linePath(pts4, false);
            if (ridge) {
              s("line", { x1: pad.l, x2: w - pad.r, y1: y0, y2: y0, class: "spark-chart__grid" }, f);
              if (!deco) s("text", { x: pad.l - 8, y: y0 - 3, "text-anchor": "end", class: "spark-chart__axis", "aria-hidden": "true", style: "fill:var(--spark-chart-text)" }, f).textContent = t.name;
            }
            const node = s("g", { class: "spark-chart__mark" }, f);
            s("path", { d: d + `L${pts4[NP - 1][0]},${y0}L${pts4[0][0]},${y0}Z`, fill: t.color, "fill-opacity": ridge ? 0.7 : 0.22, stroke: "none" }, node);
            s("path", { d, fill: "none", stroke: t.color, "stroke-width": 2, "stroke-linejoin": "round" }, node);
            const pk = t.ys.indexOf(Math.max(...t.ys));
            marks.push({
              x: pts4[pk][0],
              y: pts4[pk][1],
              label: t.name,
              value: med,
              valueText: "median " + fmt(med),
              html: info(t),
              node,
              index: k,
              group: k,
              hit: (px, py) => ridge ? py <= y0 && (k === 0 || py > y0 - rh) : px >= pts4[0][0] && px <= pts4[NP - 1][0] && Math.abs(py - pts4[Math.max(0, Math.min(NP - 1, Math.round((px - pts4[0][0]) / (pts4[NP - 1][0] - pts4[0][0]) * (NP - 1))))][1]) < 10
            });
            return;
          }
          const cx = b.x(t.gx) + sw * (t.sx + 0.5);
          if (mode === "violin") {
            const hw = sw / 2 * 0.95, R = t.xs.map((x, i) => [cx + t.ys[i] / dmax * hw, v(x)]), L = t.xs.map((x, i) => [cx - t.ys[i] / dmax * hw, v(x)]).reverse();
            const node = s("g", { class: "spark-chart__mark" }, f);
            s("path", { d: linePath(R.concat(L), false) + "Z", fill: t.color, "fill-opacity": 0.35, stroke: t.color, "stroke-width": 1.5, "stroke-linejoin": "round" }, node);
            s("line", { x1: cx, x2: cx, y1: v(q(t.a, 0.25)), y2: v(q(t.a, 0.75)), stroke: t.color, "stroke-width": 5, "stroke-linecap": "round" }, node);
            s("circle", { cx, cy: v(med), r: 3, style: "fill:var(--sh-surface,#fff)" }, node);
            marks.push({ x: cx, y: v(med), label: t.name, value: med, valueText: "median " + fmt(med), html: info(t), node, index: k, group: k, hit: (px) => Math.abs(px - cx) <= sw / 2 });
            return;
          }
          const r = n > 200 ? 2.2 : 3.3, placed = [], lim = sw / 2 - r;
          const cap2 = 2500, pick = t.a.length > cap2 ? t.a.filter((_, i) => Math.floor(i * cap2 / t.a.length) !== Math.floor((i - 1) * cap2 / t.a.length)) : t.a;
          const near = (x, y) => {
            for (let q2 = placed.length - 1; q2 >= 0; q2--) {
              const p = placed[q2];
              if (Math.abs(p[1] - y) >= 2 * r) break;
              if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < (2 * r) ** 2) return true;
            }
            return false;
          };
          const dots = pick.map((val) => {
            const y = v(val);
            let x = 0;
            for (let i = 0; i < 400; i++) {
              x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * r * 0.6;
              if (!near(x, y)) break;
            }
            placed.push([x, y]);
            return [x, y, val];
          });
          const mx2 = Math.max(...dots.map((p) => Math.abs(p[0]))), kx = mx2 > lim && lim > 0 ? lim / mx2 : 1;
          s("line", { x1: cx - sw * 0.35, x2: cx + sw * 0.35, y1: v(med), y2: v(med), stroke: t.color, "stroke-width": 2 }, f);
          dots.forEach(([dx, y, val], i) => {
            const node = s("circle", { cx: cx + dx * kx, cy: y, r, fill: t.color, "fill-opacity": 0.8, class: "spark-chart__mark" }, f);
            marks.push({
              x: cx + dx * kx,
              y,
              label: t.name,
              value: val,
              node,
              index: i,
              group: k,
              html: `<strong>${esc(t.name)}</strong><b>${esc(fmt(val))}</b><span>median ${esc(fmt(med))} \xB7 n ${n}</span>`
            });
          });
        });
        return marks;
      };
      draw.legendByLabel = byG();
      draw.height = () => o.height || (o.mode === "ridgeline" ? N.glabels.length * Math.max(1, N.series.length) * 40 + 40 : 280);
      const off = chart(el, o2, draw);
      return () => {
        offData();
        off();
      };
    }
  };

  // src/charts/viz-hexbin.js
  var json3 = (v) => {
    try {
      return typeof v === "string" ? v.trim() ? JSON.parse(v) : null : v;
    } catch (e) {
      return null;
    }
  };
  var pts2 = (d) => {
    d = json3(d);
    if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
    return cap(Array.isArray(d) ? d : [], 5e4, "viz-hexbin points").map((p) => Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]) } : p && typeof p === "object" ? { x: toNum(p.x), y: toNum(p.y) } : null).filter((p) => p && isFinite(p.x) && isFinite(p.y));
  };
  var SIN = Math.sin(Math.PI / 3);
  var viz_hexbin_default = {
    name: "viz-hexbin",
    selector: ".spark-viz-hexbin",
    lazy: true,
    defaults: { ...COMMON, height: 360, legend: false, radius: 16 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let P = pts2((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        P = e.detail ? pts2(e.detail) : P;
      });
      const draw = ({ g, w, h, deco, fmt, colors }) => {
        if (!P.length) return [];
        const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
        const ext = (k) => {
          let a = Infinity, b = -Infinity;
          P.forEach((p) => {
            a = Math.min(a, p[k]);
            b = Math.max(b, p[k]);
          });
          return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6);
        };
        const X = ext("x"), Y = ext("y");
        const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
        if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: (i) => sx(X.ticks[i]), fmt: String });
        const r = Math.max(3, o.radius || 16), dx = r * 2 * SIN, dy = r * 1.5, bins = /* @__PURE__ */ new Map();
        P.forEach((p) => {
          let px = sx(p.x) / dx, py = sy(p.y) / dy, pj = Math.round(py), pi = Math.round(px - (pj & 1) / 2);
          const py1 = py - pj;
          if (Math.abs(py1) * 3 > 1) {
            const px1 = px - pi, pi2 = pi + (px < pi ? -1 : 1) / 2, pj2 = pj + (py < pj ? -1 : 1), px2 = px - pi2, py2 = py - pj2;
            if (px1 * px1 + py1 * py1 > px2 * px2 + py2 * py2) {
              pi = pi2 + (pj & 1 ? 1 : -1) / 2;
              pj = pj2;
            }
          }
          const k = pj + "," + pi, b = bins.get(k);
          if (b) b.n++;
          else bins.set(k, { n: 1, x: (pi + (pj & 1) / 2) * dx, y: pj * dy });
        });
        const L = [...bins.values()].sort((a, b) => a.y - b.y || a.x - b.x), max = Math.max(...L.map((b) => b.n));
        const hex = "M" + [0, 1, 2, 3, 4, 5].map((i) => {
          const a = Math.PI / 3 * i + Math.PI / 6;
          return (r * Math.cos(a)).toFixed(2) + "," + (r * Math.sin(a)).toFixed(2);
        }).join("L") + "Z";
        const hg = s("g", { class: "spark-viz__hexes" }, g);
        return L.map((b, i) => {
          const node = s("path", { d: hex, transform: `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`, class: "spark-chart__mark spark-chart__fade spark-viz__hex", style: `--i:${i % 20};fill:color-mix(in srgb, ${colors[0]} ${Math.round(18 + 82 * b.n / max)}%, var(--sh-surface, #fff))` }, hg);
          return { x: b.x, y: b.y, label: `${fmt(sx.invert(b.x))}, ${fmt(sy.invert(b.y))}`, value: b.n, valueText: phrase(b.n === 1 ? "{0} point" : "{0} points", b.n), node, index: i, hit: (qx, qy) => Math.hypot(qx - b.x, qy - b.y) <= r * SIN };
        });
      };
      draw.radius = 1;
      const stop = chart(el, { ...o, data: "" }, draw);
      return () => {
        offData();
        stop();
      };
    }
  };

  // src/charts/viz-map.js
  var D = Math.PI / 180;
  var PROJ = {
    mercator: (x, y) => [x * D, -Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, y)) * D / 2))],
    equirectangular: (x, y) => [x * D, -y * D],
    natural: (x, y) => {
      const p = y * D, a = p * p, b = a * a;
      return [x * D * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (3971e-6 * a - 1529e-6 * b))), -p * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 5916e-6 * b)))];
    }
  };
  var json4 = (v) => {
    try {
      return typeof v === "string" ? v.trim() ? JSON.parse(v) : null : v;
    } catch (e) {
      return null;
    }
  };
  var arr4 = (v) => Array.isArray(v) ? v : [];
  var feats = (g) => {
    g = json4(g);
    if (!g || typeof g !== "object") return [];
    const l = g.type === "FeatureCollection" ? arr4(g.features) : g.type === "Feature" ? [g] : g.type ? [{ geometry: g }] : [];
    return l.filter((f) => f && f.geometry).map((f) => {
      var _a, _b, _c;
      const p = f.properties || {}, gm = f.geometry;
      const polys = gm.type === "Polygon" ? [gm.coordinates] : gm.type === "MultiPolygon" ? arr4(gm.coordinates) : [];
      return { id: f.id != null ? f.id : p.id, name: String((_c = (_b = (_a = p.name) != null ? _a : p.NAME) != null ? _b : f.id) != null ? _c : ""), polys: polys.map((pl) => arr4(pl).map((r) => arr4(r).filter((c) => isFinite(c[0]) && isFinite(c[1])))) };
    });
  };
  var rowsOf = (v) => {
    v = json4(v);
    if (v && !Array.isArray(v) && typeof v === "object") v = Object.keys(v).map((k) => ({ id: k, value: v[k] }));
    return arr4(v).filter((r) => r && typeof r === "object");
  };
  var pip = (rings, x, y) => {
    let c = false;
    rings.forEach((r) => {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    });
    return c;
  };
  var zoomHint = (el) => {
    let h = null, t = 0;
    const show = () => {
      if (!h) {
        h = document.createElement("div");
        h.setAttribute("aria-hidden", "true");
        h.textContent = phrase("{0} + scroll to zoom", /Mac|iPhone|iPad/.test(navigator.platform || "") ? "\u2318" : "Ctrl");
        h.style.cssText = "position:fixed;z-index:9;pointer-events:none;padding:.35em .8em;border-radius:99px;font:600 .8rem system-ui,sans-serif;background:rgba(0,0,0,.72);color:#fff;transform:translate(-50%,-50%);transition:opacity .2s";
        document.body.appendChild(h);
      }
      const r = el.getBoundingClientRect();
      h.style.left = r.left + r.width / 2 + "px";
      h.style.top = r.top + Math.min(r.height / 2, innerHeight / 2) + "px";
      h.style.opacity = 1;
      clearTimeout(t);
      t = setTimeout(() => {
        h && (h.style.opacity = 0);
      }, 1100);
    };
    show.stop = () => {
      clearTimeout(t);
      h && h.remove();
      h = null;
    };
    return show;
  };
  var viz_map_default = {
    name: "viz-map",
    selector: ".spark-viz-map",
    lazy: true,
    defaults: { ...COMMON, geo: "", geoUrl: "", projection: "mercator", points: "", routes: "", zoom: false, steps: 6, legend: true, height: 0 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let geo = feats(o.geo || j && j.textContent), vals = rowsOf(o.data), pts4 = rowsOf(o.points), routes = rowsOf(o.routes);
      const proj = PROJ[o.projection] || PROJ.mercator;
      let alive = true;
      const set = (d) => {
        var _a;
        if (d.geo != null) geo = feats(d.geo);
        if (d.data != null || d.values != null) vals = rowsOf((_a = d.data) != null ? _a : d.values);
        if (d.points != null) pts4 = rowsOf(d.points);
        if (d.routes != null) routes = rowsOf(d.routes);
      };
      const offData = on(el, "spark:data", (e) => set(e.detail || {}));
      if (o.geoUrl) fetch(o.geoUrl).then((r) => r.json()).then((g) => {
        if (alive) el.dispatchEvent(new CustomEvent("spark:data", { detail: { geo: g } }));
      }).catch((e) => console.warn("[spark] map geo", e));
      const fit = (w, h, pad) => {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        const add = (lon, lat) => {
          const p = proj(lon, lat);
          x0 = Math.min(x0, p[0]);
          x1 = Math.max(x1, p[0]);
          y0 = Math.min(y0, p[1]);
          y1 = Math.max(y1, p[1]);
        };
        geo.forEach((f) => f.polys.forEach((pl) => pl.forEach((r) => r.forEach((c) => add(c[0], c[1])))));
        if (!geo.length) pts4.forEach((q2) => add(+q2.lon, +q2.lat));
        if (x1 < x0) return null;
        const k = Math.min((w - 2 * pad) / (x1 - x0 || 1), (h - 2 * pad) / (y1 - y0 || 1));
        return { k, x: w / 2 - k * (x0 + x1) / 2, y: h / 2 - k * (y0 + y1) / 2, ar: (y1 - y0 || 1) / (x1 - x0 || 1) };
      };
      const T = { k: 1, x: 0, y: 0 };
      let cur = null, moved = 0;
      const apply = () => {
        if (!cur) return;
        cur.g.setAttribute("transform", `translate(${T.x} ${T.y}) scale(${T.k})`);
        cur.marks.forEach((m) => {
          m.x = m.bx * T.k + T.x;
          m.y = m.by * T.k + T.y;
        });
      };
      const svgPos = (e) => {
        const sv = el.querySelector(".spark-chart__svg"), r = sv.getBoundingClientRect();
        return [(e.clientX - r.left) * (cur.w / r.width), (e.clientY - r.top) * (cur.h / r.height)];
      };
      const offs = [], hint = zoomHint(el);
      offs.push(hint.stop);
      if (o.zoom) {
        let drag = null;
        const zoomTo = (p0, p1, q2) => {
          const k = Math.max(1, Math.min(14, T.k * q2));
          T.x = p1[0] - (p0[0] - T.x) * k / T.k;
          T.y = p1[1] - (p0[1] - T.y) * k / T.k;
          T.k = k;
          if (k === 1) {
            T.x = 0;
            T.y = 0;
          }
          apply();
        };
        const at = (q2) => svgPos({ clientX: q2[0], clientY: q2[1] });
        offs.push(
          pinch(el, () => {
            drag = null;
          }, (a, b, q2) => {
            if (cur) zoomTo(at(a), at(b), q2);
          }),
          on(el, "wheel", (e) => {
            if (!cur) return;
            if (!e.ctrlKey && !e.metaKey) {
              hint();
              return;
            }
            e.preventDefault();
            const p = svgPos(e);
            zoomTo(p, p, Math.exp(-e.deltaY * 15e-4));
          }, { passive: false }),
          on(el, "pointerdown", (e) => {
            if (e.button === 0 && T.k > 1) {
              drag = [e.clientX, e.clientY, T.x, T.y];
              moved = 0;
            }
          }),
          on(el, "pointermove", (e) => {
            if (drag) {
              moved = Math.max(moved, Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]));
              if (moved > 3) {
                T.x = drag[2] + e.clientX - drag[0];
                T.y = drag[3] + e.clientY - drag[1];
                apply();
              }
            }
          }),
          on(window, "pointerup", () => {
            drag = null;
          }),
          on(el, "click", (e) => {
            if (moved > 3) {
              e.stopPropagation();
              moved = 0;
            }
          }, true),
          on(el, "dblclick", () => {
            T.k = 1;
            T.x = T.y = 0;
            apply();
          })
        );
      }
      const draw = ({ g: root, w, h, colors, fmt, deco }) => {
        const pad = deco ? 0 : 8;
        const F = fit(w, h, pad);
        if (!F) return [];
        if (o.zoom) {
          root.parentNode.style.overflow = "hidden";
          root.parentNode.style.touchAction = "pan-y";
        }
        const g = s("g", {}, root), P = (lon, lat) => {
          const p = proj(lon, lat);
          return [p[0] * F.k + F.x, p[1] * F.k + F.y];
        };
        const base = colors[0], pt2 = colors[1] || colors[0];
        const marks = [], fm = [];
        const look = /* @__PURE__ */ new Map();
        vals.forEach((r) => {
          const v = +r.value;
          if (isFinite(v)) [r.id, r.name].forEach((k) => k != null && look.set(String(k).toLowerCase(), v));
        });
        const vv = geo.map((f) => {
          var _a;
          return (_a = look.get(String(f.id).toLowerCase())) != null ? _a : look.get(f.name.toLowerCase());
        }).filter((v) => v != null);
        const lo = Math.min(...vv), hi = Math.max(...vv), N = Math.max(2, o.steps | 0);
        const ramp = (i) => `color-mix(in oklab, ${base} ${Math.round(18 + 82 * i / (N - 1))}%, var(--sh-surface, #fff))`;
        const bin = (v) => hi === lo ? N - 1 : Math.min(N - 1, Math.floor((v - lo) / (hi - lo) * N));
        geo.forEach((f, i) => {
          var _a, _b;
          const v = (_a = look.get(String(f.id).toLowerCase())) != null ? _a : look.get(f.name.toLowerCase());
          const rings = f.polys.map((pl) => pl.map((r) => r.map((c) => P(c[0], c[1]))));
          const d = rings.map((pl) => pl.map((r) => "M" + r.map((c) => c[0].toFixed(1) + "," + c[1].toFixed(1)).join("L") + "Z").join("")).join("");
          const fill = v != null ? ramp(bin(v)) : vv.length ? "color-mix(in oklab, var(--sh-border, #e2e8f0) 55%, var(--sh-surface, #fff))" : ramp(0);
          const node = s("path", { d, "fill-rule": "evenodd", style: `fill:${fill};--i:${i}`, class: "spark-chart__mark spark-viz-map__f spark-chart__fade" }, g);
          let best = null, ba = -1;
          rings.forEach((pl) => {
            const r = pl[0] || [];
            const xs = r.map((c) => c[0]), ys = r.map((c) => c[1]);
            const a = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
            if (a > ba) {
              ba = a;
              best = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
            }
          });
          fm.push({
            x: best ? best[0] : 0,
            y: best ? best[1] : 0,
            bx: best ? best[0] : 0,
            by: best ? best[1] : 0,
            label: f.name || String((_b = f.id) != null ? _b : ""),
            value: v,
            valueText: fmt(v),
            node,
            index: i,
            group: 0,
            hit: (px, py) => {
              const bx = (px - T.x) / T.k, by = (py - T.y) / T.k;
              return rings.some((pl) => pip(pl, bx, by));
            }
          });
        });
        routes.forEach((r, i) => {
          const a = arr4(r.from), b = arr4(r.to);
          if (a.length < 2 || b.length < 2) return;
          const [x0, y0] = P(+a[1], +a[0]), [x1, y1] = P(+b[1], +b[0]), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len, f = (ny > 0 ? -1 : 1) * len * 0.2, cx = (x0 + x1) / 2 + nx * f, cy = (y0 + y1) / 2 + ny * f;
          s("path", { d: `M${x0},${y0}Q${cx},${cy} ${x1},${y1}`, fill: "none", stroke: pt2, "stroke-width": 1.6, "stroke-linecap": "round", "vector-effect": "non-scaling-stroke", class: "spark-viz-map__route spark-chart__fade", style: `--i:${i + 4}` }, g);
        });
        const bv = pts4.map((q2) => +q2.value || 0), bmax = Math.max(...bv, 1), R = Math.max(8, Math.min(30, Math.min(w, h) * 0.06));
        const bm = [];
        pts4.forEach((q2, i) => {
          var _a;
          if (!isFinite(+q2.lat) || !isFinite(+q2.lon)) return;
          const [x, y] = P(+q2.lon, +q2.lat), r = Math.max(3, R * Math.sqrt(bv[i] / bmax));
          const node = s("circle", { cx: x, cy: y, r, fill: pt2, "fill-opacity": 0.6, stroke: pt2, "stroke-width": 1.5, "vector-effect": "non-scaling-stroke", class: "spark-chart__mark spark-chart__fade", style: `--i:${i + 6}` }, g);
          bm.push({ x, y, bx: x, by: y, label: String((_a = q2.label) != null ? _a : `${q2.lat}, ${q2.lon}`), value: bv[i], node, index: i, group: 0, hit: (px, py) => Math.hypot((px - T.x) / T.k - x, (py - T.y) / T.k - y) <= r + 3 / T.k });
        });
        if (!deco && o.legend && vv.length) {
          const lg = s("g", { "aria-hidden": "true", class: "spark-chart__axis", transform: `translate(${pad + 4} ${h - pad - 22})` }, root), sw = 18;
          for (let i = 0; i < N; i++) s("rect", { x: i * sw, y: 0, width: sw, height: 8, style: `fill:${ramp(i)}` }, lg);
          s("text", { x: 0, y: 20 }, lg).textContent = fmt(lo);
          s("text", { x: N * sw, y: 20, "text-anchor": "end" }, lg).textContent = fmt(hi);
        }
        cur = { g, marks: [...bm, ...fm], w, h };
        marks.push(...cur.marks);
        apply();
        return marks;
      };
      draw.height = (w) => {
        if (o.height > 0) return 0;
        const F = fit(w, 1e3, 8);
        return F ? Math.round(Math.max(160, Math.min(560, (w - 16) * F.ar + 16))) : 240;
      };
      draw.radius = 1e-3;
      const stop = chart(el, o, draw);
      return () => {
        alive = false;
        offData();
        offs.forEach((f) => f());
        stop();
        cur = null;
      };
    }
  };

  // src/charts/viz-marimekko.js
  var viz_marimekko_default = {
    name: "viz-marimekko",
    selector: ".spark-viz-marimekko",
    lazy: true,
    defaults: { ...COMMON, gap: 2, inside: "percent", height: 320 },
    init(el, o) {
      return chart(el, o, ({ g, w, h, data, visible, colors, fmt, deco }) => {
        const n = data.labels.length;
        const tot = data.labels.map((_, i) => visible.reduce((a, sr) => a + Math.max(0, sr.values[i] || 0), 0));
        const all = tot.reduce((a, b) => a + b, 0);
        if (!n || !all) return [];
        const pad = deco ? { t: 0, r: 0, b: 0, l: 0 } : { t: 8, r: 4, b: 40, l: 36 };
        const pw = w - pad.l - pad.r - o.gap * (n - 1), ph = h - pad.t - pad.b, pct = (v) => (v / all * 100).toFixed(1).replace(/\.0$/, "") + "%";
        const ax = s("g", { class: "spark-chart__axis", "aria-hidden": "true" }, g);
        if (!deco) [0, 25, 50, 75, 100].forEach((t) => {
          s("text", { x: pad.l - 6, y: pad.t + ph * (1 - t / 100), "text-anchor": "end", "dominant-baseline": "middle" }, ax).textContent = t + "%";
        });
        const marks = [], txt = s("g", { "pointer-events": "none" }, g);
        let x = pad.l;
        data.labels.forEach((label, i) => {
          if (!tot[i]) return;
          const cw = tot[i] / all * pw;
          let y = pad.t + ph;
          if (!deco) {
            const c = x + cw / 2, ch = Math.floor(cw / 6.2);
            if (ch >= 3) {
              s("text", { x: c, y: h - pad.b + 16, "text-anchor": "middle", style: "font-weight:600" }, ax).textContent = label.length > ch ? label.slice(0, ch - 1) + "\u2026" : label;
              if (cw > 44) s("text", { x: c, y: h - pad.b + 30, "text-anchor": "middle" }, ax).textContent = fmt(tot[i]);
            }
          }
          visible.forEach((sr) => {
            const v = Math.max(0, sr.values[i] || 0);
            if (!v) return;
            const sh = v / tot[i] * ph;
            y -= sh;
            const node = s("rect", { x, y: y + 0, width: cw, height: sh, fill: colors[sr.index], class: "spark-chart__mark spark-chart__grow", style: `--i:${i};stroke:var(--sh-surface,#fff);stroke-width:1.5` }, g);
            if (!deco && o.inside !== "none" && cw > 34 && sh > 16) {
              const big = cw > 70 && sh > 34, t = s("text", { x: x + cw / 2, y: y + sh / 2 + (big ? -6 : 0), "text-anchor": "middle", "dominant-baseline": "middle", class: "spark-chart__fade", style: `--i:${i};fill:#fff;stroke:rgb(0 0 0/.3);stroke-width:2.5px;paint-order:stroke;font-weight:600;font-size:11px` }, txt);
              t.textContent = o.inside === "value" ? fmt(v) : (v / tot[i] * 100).toFixed(0) + "%";
              if (big) s("text", { x: x + cw / 2, y: y + sh / 2 + 8, "text-anchor": "middle", "dominant-baseline": "middle", class: "spark-chart__fade", style: `--i:${i};fill:#fff;stroke:rgb(0 0 0/.3);stroke-width:2.5px;paint-order:stroke;font-size:10px` }, txt).textContent = cw / 6 > sr.name.length ? sr.name : sr.name.slice(0, Math.floor(cw / 6) - 1) + "\u2026";
            }
            const cy = y, sy = x, sw = cw, shh = sh;
            marks.push({
              x: x + cw / 2,
              y: y + sh / 2,
              label,
              series: sr.name,
              value: v,
              node,
              index: i,
              group: sr.index,
              html: `<strong>${esc(label)}</strong><span>${esc(sr.name)}</span><b>${esc(fmt(v))}</b><span>${esc(phrase("{0}% of {1}", (v / tot[i] * 100).toFixed(1), label))} \xB7 ${esc(phrase("{0} of total", pct(v)))}</span>`,
              hit: (px, py) => px >= sy && px <= sy + sw && py >= cy && py <= cy + shh
            });
          });
          x += cw + o.gap;
        });
        g.appendChild(txt);
        return marks;
      });
    }
  };

  // src/charts/viz-network.js
  var zoomHint2 = (el) => {
    let h = null, t = 0;
    const show = () => {
      if (!h) {
        h = document.createElement("div");
        h.setAttribute("aria-hidden", "true");
        h.textContent = phrase("{0} + scroll to zoom", /Mac|iPhone|iPad/.test(navigator.platform || "") ? "\u2318" : "Ctrl");
        h.style.cssText = "position:fixed;z-index:9;pointer-events:none;padding:.35em .8em;border-radius:99px;font:600 .8rem system-ui,sans-serif;background:rgba(0,0,0,.72);color:#fff;transform:translate(-50%,-50%);transition:opacity .2s";
        document.body.appendChild(h);
      }
      const r = el.getBoundingClientRect();
      h.style.left = r.left + r.width / 2 + "px";
      h.style.top = r.top + Math.min(r.height / 2, innerHeight / 2) + "px";
      h.style.opacity = 1;
      clearTimeout(t);
      t = setTimeout(() => {
        h && (h.style.opacity = 0);
      }, 1100);
    };
    show.stop = () => {
      clearTimeout(t);
      h && h.remove();
      h = null;
    };
    return show;
  };
  var arr5 = (v) => Array.isArray(v) ? v : [];
  var norm5 = (d) => {
    d = d && typeof d === "object" ? d : {};
    const ix = /* @__PURE__ */ new Map();
    const N = cap(arr5(d.nodes), 2e3, "viz-network nodes").map((n) => n && typeof n === "object" ? { ...n } : { id: n }).filter((n) => n.id != null).map((n, i) => (ix.set(String(n.id), i), { ...n, id: String(n.id), i }));
    const id = (v) => ix.get(String(v && typeof v === "object" ? v.id : v));
    const L = arr5(d.links).map((l) => l && { s: id(l.source), t: id(l.target), v: +l.value || 1 }).filter((l) => l && l.s != null && l.t != null && l.s !== l.t);
    return { N, L };
  };
  var viz_network_default = {
    name: "viz-network",
    selector: ".spark-viz-network",
    lazy: true,
    defaults: { ...COMMON, height: 420, legend: false, label: false, zoom: true, linkDistance: 70, charge: 60, radius: 5 },
    init(el, o) {
      const read = (r) => {
        try {
          return norm5(typeof r === "string" ? JSON.parse(r) : r);
        } catch (e) {
          return norm5();
        }
      };
      const j = el.querySelector(':scope > script[type="application/json"]');
      let d = read((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        d = e.detail ? norm5(e.detail) : d;
      });
      const hint = zoomHint2(el);
      let applyHide = () => {
      };
      const gl = groupLegend(el, o, () => applyHide());
      let S, raf = 0, seen = true, resume = null, offPinch = () => {
      }, view = { k: 1, x: 0, y: 0 }, bound = 0, cur;
      const cancel = () => {
        cancelAnimationFrame(raf);
        raf = 0;
      };
      const tick = () => {
        const { N, L } = S, a = S.a += (S.t - S.a) * S.dec, n = N.length;
        L.forEach((l) => {
          const A = N[l.s], B = N[l.t];
          let dx = B.x + B.vx - A.x - A.vx || 1e-6, dy = B.y + B.vy - A.y - A.vy || 1e-6;
          const k = (Math.hypot(dx, dy) - o.linkDistance) / Math.hypot(dx, dy) * a * l.k;
          dx *= k;
          dy *= k;
          B.vx -= dx * l.b;
          B.vy -= dy * l.b;
          A.vx += dx * (1 - l.b);
          A.vy += dy * (1 - l.b);
        });
        const push = (A, B) => {
          let dx = B.x - A.x || Math.random() * 1e-3, dy = B.y - A.y || Math.random() * 1e-3, d2 = dx * dx + dy * dy;
          if (d2 < 4e4) {
            const f = o.charge * a / Math.max(d2, 1);
            A.vx -= dx * f;
            A.vy -= dy * f;
            B.vx += dx * f;
            B.vy += dy * f;
          }
          const rr = A.r + B.r + 1, dd = Math.sqrt(d2);
          if (dd < rr) {
            const m = (rr - dd) / dd * 0.35;
            A.vx -= dx * m;
            A.vy -= dy * m;
            B.vx += dx * m;
            B.vy += dy * m;
          }
        };
        const cells = /* @__PURE__ */ new Map();
        N.forEach((p) => {
          const k = Math.floor(p.x / 200) * 4096 + Math.floor(p.y / 200), c = cells.get(k);
          if (c) c.push(p);
          else cells.set(k, [p]);
        });
        cells.forEach((c, k) => {
          for (let i = 0; i < c.length; i++) for (let j2 = i + 1; j2 < c.length; j2++) push(c[i], c[j2]);
          for (const q2 of [1, 4095, 4096, 4097]) {
            const d2 = cells.get(k + q2);
            if (d2) for (const A of c) for (const B of d2) push(A, B);
          }
        });
        let sx = 0, sy = 0;
        N.forEach((p) => {
          p.vx += (S.cx - p.x) * 0.03 * a;
          p.vy += (S.cy - p.y) * 0.03 * a;
          sx += p.x;
          sy += p.y;
        });
        sx = sx / n - S.cx;
        sy = sy / n - S.cy;
        N.forEach((p) => {
          if (p.fx != null) {
            p.x = p.fx;
            p.y = p.fy;
            p.vx = p.vy = 0;
          } else {
            p.x += (p.vx *= 0.6) - sx;
            p.y += (p.vy *= 0.6) - sy;
          }
        });
      };
      const draw = ({ svg, g, w, h, deco }) => {
        cancel();
        if (!d.N.length) return [];
        const { N, L } = d;
        if (!S || S.src !== d) {
          const deg = N.map(() => 0);
          L.forEach((l) => {
            deg[l.s]++;
            deg[l.t]++;
          });
          L.forEach((l) => {
            l.k = 1 / Math.min(deg[l.s], deg[l.t]);
            l.b = deg[l.s] / (deg[l.s] + deg[l.t]);
          });
          const mean = N.reduce((a, n) => a + (+n.size || 1), 0) / N.length;
          N.forEach((n, i) => {
            const q2 = 10 * Math.sqrt(0.5 + i), t = i * 2.4;
            Object.assign(n, { x: w / 2 + q2 * Math.cos(t), y: h / 2 + q2 * Math.sin(t), vx: 0, vy: 0, fx: null, fy: null, r: o.radius * Math.sqrt((+n.size || 1) / mean), deg: deg[i] });
          });
          S = { src: d, N, L, a: 1, t: 0, dec: 1 - Math.pow(1e-3, 1 / 300), cx: w / 2, cy: h / 2 };
        } else {
          N.forEach((n) => {
            n.x += w / 2 - S.cx;
            n.y += h / 2 - S.cy;
          });
          Object.assign(S, { cx: w / 2, cy: h / 2, a: Math.max(S.a, 0.3) });
        }
        const groups = [...new Set(N.map((n) => n.group))], pal = palette(el, o, groups.length);
        const big = N.length > 300;
        const zg = s("g", { class: "spark-viz__zoom" + (big ? " is-big" : ""), transform: `translate(${view.x} ${view.y}) scale(${view.k})` }, g);
        const lines = L.map((l) => s("line", { class: "spark-viz__link", "stroke-width": Math.min(4, 0.6 + Math.sqrt(l.v)) }, zg));
        const circles = N.map((n, i) => s("circle", { r: n.r, fill: pal[groups.indexOf(n.group)], class: "spark-chart__mark spark-viz__node" + (big ? "" : " spark-chart__fade"), "data-i": i, style: `--i:${i % 20}` }, zg));
        const texts = o.label && !deco ? N.map((n) => {
          var _a;
          const t = s("text", { class: "spark-viz__label", "text-anchor": "middle" }, zg);
          t.textContent = (_a = n.label) != null ? _a : n.id;
          return t;
        }) : [];
        const marks = N.map((n, i) => {
          var _a, _b;
          return {
            label: String((_a = n.label) != null ? _a : n.id),
            series: n.group != null ? String(n.group) : "",
            value: (_b = n.size) != null ? _b : n.deg,
            valueText: phrase(n.deg === 1 ? "{0} link" : "{0} links", n.deg),
            node: circles[i],
            index: i,
            rel: L.filter((l) => l.s === i || l.t === i).map((l) => l.s === i ? l.t : l.s),
            hit: (px, py) => Math.hypot(px - marks[i].x, py - marks[i].y) <= n.r * view.k + 3
          };
        });
        gl.set(groups.some((x) => x != null) ? groups.map((x, i) => ({ key: x, label: x == null ? phrase("Other") : String(x), color: pal[i] })) : []);
        applyHide = () => {
          const off = N.map((n) => gl.off(n.group));
          circles.forEach((c, i) => {
            c.style.display = off[i] ? "none" : "";
            marks[i].skip = off[i];
            if (texts[i]) texts[i].style.display = off[i] ? "none" : "";
          });
          lines.forEach((ln, i) => {
            ln.style.display = off[L[i].s] || off[L[i].t] ? "none" : "";
          });
        };
        applyHide();
        const paint = () => {
          N.forEach((n, i) => {
            circles[i].setAttribute("cx", n.x);
            circles[i].setAttribute("cy", n.y);
            if (texts[i]) {
              texts[i].setAttribute("x", n.x);
              texts[i].setAttribute("y", n.y - n.r - 4);
            }
            marks[i].x = n.x * view.k + view.x;
            marks[i].y = n.y * view.k + view.y;
          });
          L.forEach((l, i) => {
            const A = N[l.s], B = N[l.t];
            lines[i].setAttribute("x1", A.x);
            lines[i].setAttribute("y1", A.y);
            lines[i].setAttribute("x2", B.x);
            lines[i].setAttribute("y2", B.y);
          });
        };
        const still = () => !motionOK() || !o.animate;
        let last = 0;
        const frame = (now) => {
          raf = 0;
          if (!seen) {
            resume = go;
            last = 0;
            return;
          }
          for (let k = last ? Math.max(1, Math.min(6, Math.round((now - last) / 16.7))) : 1; k > 0; k--) tick();
          last = now;
          paint();
          if (S.a > 1e-3 || S.t) raf = requestAnimationFrame(frame);
          else last = 0;
        };
        const go = () => {
          if (!still()) {
            if (!raf) raf = requestAnimationFrame(frame);
            return;
          }
          settle();
        };
        const settle = () => {
          const cap2 = Math.max(10, Math.min(300, Math.floor(4e6 / (N.length * N.length))));
          for (let i = 0; i < cap2 && (S.a > 1e-3 || S.t && i < 20); i++) tick();
          paint();
        };
        draw.onShow = (m) => lines.forEach((ln, i) => ln.classList.toggle("is-dim", !!m && L[i].s !== m.index && L[i].t !== m.index));
        go();
        if (deco) return marks;
        cur = { go, settle, paint, zg };
        if (!bound++) {
          const P = (e) => {
            const r = svg.getBoundingClientRect();
            return [(e.clientX - r.left) * (svg.viewBox.baseVal.width / r.width), (e.clientY - r.top) * (svg.viewBox.baseVal.height / r.height)];
          };
          const apply = () => {
            cur.zg.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
            cur.paint();
          };
          let drag, pan;
          const zoomTo = (p0, p1, z) => {
            const k = Math.max(0.3, Math.min(8, view.k * z)), q2 = k / view.k;
            view = { k, x: p1[0] - (p0[0] - view.x) * q2, y: p1[1] - (p0[1] - view.y) * q2 };
            apply();
          };
          svg.addEventListener("pointerdown", (e) => {
            const i = e.target.getAttribute && e.target.getAttribute("data-i");
            if (i != null) {
              drag = S.N[i];
              S.t = 0.3;
              svg.setPointerCapture(e.pointerId);
              cur.go();
            } else if (o.zoom && e.pointerType !== "touch") {
              pan = [e.clientX - view.x, e.clientY - view.y];
              svg.setPointerCapture(e.pointerId);
            }
          });
          svg.addEventListener("pointermove", (e) => {
            if (drag) {
              const [x, y] = P(e);
              drag.fx = (x - view.x) / view.k;
              drag.fy = (y - view.y) / view.k;
              cur.go();
            } else if (pan) {
              view.x = e.clientX - pan[0];
              view.y = e.clientY - pan[1];
              apply();
            }
          });
          const up = () => {
            if (drag) {
              drag.fx = drag.fy = null;
              S.t = 0;
              cur.go();
            }
            drag = pan = null;
          };
          svg.addEventListener("pointerup", up);
          svg.addEventListener("pointercancel", up);
          if (o.zoom) {
            const at = (q2) => P({ clientX: q2[0], clientY: q2[1] });
            svg.style.touchAction = "pan-x pan-y";
            offPinch = pinch(svg, up, (a, b, q2) => zoomTo(at(a), at(b), q2));
          }
          if (o.zoom) svg.addEventListener("wheel", (e) => {
            if (!e.ctrlKey && !e.metaKey) {
              hint();
              return;
            }
            e.preventDefault();
            const p = P(e);
            zoomTo(p, p, Math.exp(-e.deltaY * 15e-4));
          }, { passive: false });
        }
        return marks;
      };
      draw.radius = 1;
      const stop = chart(el, o, draw);
      const offPrint = on(document, "spark:print", () => {
        if (cur && S.a > 1e-3) cur.settle();
      });
      const offSeen = onVisible(el, (v) => {
        seen = v;
        if (v && resume) {
          resume();
          resume = null;
        }
      });
      return () => {
        cancel();
        offPrint();
        offSeen();
        offPinch();
        offData();
        stop();
        hint.stop();
        gl.destroy();
      };
    }
  };

  // src/charts/viz-pack.js
  var place = (b, a, c) => {
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (!d2) {
      c.x = a.x + c.r;
      c.y = a.y;
      return;
    }
    const a2 = (a.r + c.r) ** 2, b2 = (b.r + c.r) ** 2;
    if (a2 > b2) {
      const x = (d2 + b2 - a2) / (2 * d2), y = Math.sqrt(Math.max(0, b2 / d2 - x * x));
      c.x = b.x - x * dx - y * dy;
      c.y = b.y - x * dy + y * dx;
    } else {
      const x = (d2 + a2 - b2) / (2 * d2), y = Math.sqrt(Math.max(0, a2 / d2 - x * x));
      c.x = a.x + x * dx - y * dy;
      c.y = a.y + x * dy + y * dx;
    }
  };
  var hits = (a, b) => {
    const dr = a.r + b.r - 1e-6, dx = b.x - a.x, dy = b.y - a.y;
    return dr > 0 && dr * dr > dx * dx + dy * dy;
  };
  var score = (n) => {
    const a = n._, b = n.next._, ab = a.r + b.r, dx = (a.x * b.r + b.x * a.r) / ab, dy = (a.y * b.r + b.y * a.r) / ab;
    return dx * dx + dy * dy;
  };
  var enclose = (C) => {
    let x = 0, y = 0, W = 0;
    C.forEach((c) => {
      x += c.x * c.r;
      y += c.y * c.r;
      W += c.r;
    });
    x /= W;
    y /= W;
    for (let i = 1; i < 80; i++) {
      let f, m = -1;
      C.forEach((c) => {
        const q2 = Math.hypot(c.x - x, c.y - y) + c.r;
        if (q2 > m) {
          m = q2;
          f = c;
        }
      });
      const d = Math.hypot(f.x - x, f.y - y) || 1, t = (d - f.r) / (i + 1) / d;
      x += (f.x - x) * t;
      y += (f.y - y) * t;
    }
    return { x, y, r: Math.max(...C.map((c) => Math.hypot(c.x - x, c.y - y) + c.r)) };
  };
  var packSiblings = (C) => {
    const n = C.length;
    let a = C[0], b, c, i, j, k, sj, sk, aa, ca;
    a.x = a.y = 0;
    if (n < 2) return a.r;
    b = C[1];
    a.x = -b.r;
    b.x = a.r;
    b.y = 0;
    if (n < 3) return a.r + b.r;
    place(b, a, C[2]);
    const node = (_) => ({ _, next: null, previous: null });
    a = node(a);
    b = node(b);
    c = node(C[2]);
    a.next = c.previous = b;
    b.next = a.previous = c;
    c.next = b.previous = a;
    pack: for (i = 3; i < n; ++i) {
      place(a._, b._, C[i]);
      c = node(C[i]);
      j = b.next;
      k = a.previous;
      sj = b._.r;
      sk = a._.r;
      do {
        if (sj <= sk) {
          if (hits(j._, c._)) {
            b = j;
            a.next = b;
            b.previous = a;
            --i;
            continue pack;
          }
          sj += j._.r;
          j = j.next;
        } else {
          if (hits(k._, c._)) {
            a = k;
            a.next = b;
            b.previous = a;
            --i;
            continue pack;
          }
          sk += k._.r;
          k = k.previous;
        }
      } while (j !== k.next);
      c.previous = a;
      c.next = b;
      a.next = b.previous = b = c;
      aa = score(a);
      while ((c = c.next) !== b) if ((ca = score(c)) < aa) {
        a = c;
        aa = ca;
      }
      b = a.next;
    }
    const ring = [b._];
    for (c = b.next; c !== b; c = c.next) ring.push(c._);
    const E = enclose(ring);
    C.forEach((q2) => {
      q2.x -= E.x;
      q2.y -= E.y;
    });
    return E.r;
  };
  var build = (d, padding) => {
    let pad = 0;
    const nodes = [];
    const rec = (src, parent, depth) => {
      var _a;
      const kids = (Array.isArray(src && src.children) ? src.children : []).filter((k) => k && typeof k === "object");
      const n = { name: String((_a = src && src.name) != null ? _a : ""), depth, parent, kids: [], value: kids.length ? 0 : src && src.value != null ? Number.isFinite(+src.value) ? Math.max(0, +src.value) : 0 : 1, index: nodes.length, x: 0, y: 0 };
      nodes.push(n);
      n.kids = kids.map((k) => rec(k, n, depth + 1));
      if (n.kids.length) n.value = n.kids.reduce((a, k) => a + k.value, 0);
      return n;
    };
    const root = rec(d, null, 0);
    const size = (n) => {
      if (!n.kids.length) {
        n.r = Math.sqrt(n.value);
        return;
      }
      n.kids.forEach(size);
      const C = n.kids.filter((k) => k.r > 0).map((k) => k.p = { x: 0, y: 0, r: k.r + pad, k });
      n.r = C.length ? packSiblings(C) + pad : 0;
      C.forEach((q2) => {
        q2.k.x = q2.x;
        q2.k.y = q2.y;
      });
    };
    const lv = nodes.filter((n) => !n.kids.length && n.value > 0);
    pad = padding * lv.reduce((a, n) => a + Math.sqrt(n.value), 0) / (lv.length || 1);
    size(root);
    const abs = (n) => n.kids.forEach((k) => {
      k.x += n.x;
      k.y += n.y;
      abs(k);
    });
    abs(root);
    return { nodes: nodes.filter((n) => n.r > 0), root };
  };
  var viz_pack_default = {
    name: "viz-pack",
    selector: ".spark-viz-pack",
    lazy: true,
    defaults: { ...COMMON, height: 420, legend: false, padding: 0.15 },
    init(el, o) {
      const read = (r) => {
        try {
          return typeof r === "string" ? JSON.parse(r) : r;
        } catch (e) {
          return null;
        }
      };
      const j = el.querySelector(':scope > script[type="application/json"]');
      let src = read((o.data || "").trim() || j && j.textContent), T, focus, raf = 0;
      const offData = on(el, "spark:data", (e) => {
        src = e.detail || src;
        T = focus = null;
      });
      let applyHide = () => {
      };
      const gl = groupLegend(el, o, () => applyHide());
      const draw = ({ g, w, h, deco, fmt }) => {
        cancelAnimationFrame(raf);
        if (!T) {
          T = build(src && typeof src === "object" ? src : {}, o.padding);
          focus = null;
        }
        const { nodes, root } = T;
        if (!root.r) return [];
        const top = root.kids.filter((k) => k.r > 0), pal = palette(el, o, top.length);
        gl.set(top.map((k, i) => ({ key: i, label: k.name || phrase("Group {0}", i + 1), color: pal[i] })));
        const topOf = (n) => {
          while (n.depth > 1) n = n.parent;
          return top.indexOf(n);
        };
        const hid = (n) => n.depth > 0 && gl.off(topOf(n));
        const colorOf = (n) => {
          while (n.depth > 1) n = n.parent;
          return pal[top.indexOf(n)] || pal[0];
        };
        const zg = s("g", {}, g), lg = s("g", { class: "spark-viz__labels" }, g);
        const marks = nodes.map((n, i) => {
          const leaf = !n.kids.length, root0 = !n.depth, c = colorOf(n);
          const node = s("circle", { cx: n.x, cy: n.y, r: n.r, fill: root0 ? "none" : c, "fill-opacity": leaf ? 0.8 : 0.06 + 0.05 * n.depth, stroke: root0 ? "var(--spark-chart-grid)" : c, "stroke-opacity": 0.55, "vector-effect": "non-scaling-stroke", class: "spark-chart__mark spark-chart__fade", style: `--i:${Math.min(n.depth * 4 + i % 8, 30)}` }, zg);
          const path = [];
          for (let q2 = n; q2; q2 = q2.parent) path.unshift(q2.name);
          return {
            x: 0,
            y: 0,
            label: n.name || phrase("Root"),
            series: n.depth > 1 ? path.slice(1, -1).join(" \u203A ") : "",
            value: n.value,
            node,
            index: i,
            n,
            rel: [],
            html: `<strong>${esc(path.slice(1).join(" \u203A ") || n.name)}</strong><b>${esc(fmt(n.value))}</b>`,
            hit: (px, py) => Math.hypot(px - marks[i].x, py - marks[i].y) <= n.r * K()
          };
        });
        const labels = deco ? [] : marks.filter((m) => !m.n.kids.length).map((m) => {
          const t = s("text", { class: "spark-viz__label", "text-anchor": "middle", "dominant-baseline": "middle" }, lg);
          t.textContent = m.label;
          return [m, t];
        });
        let f = focus ? { x: focus.x, y: focus.y, r: focus.r } : { x: root.x, y: root.y, r: root.r };
        const m0 = deco ? 0 : 6, K = () => Math.min(w, h) / 2 / f.r * (1 - m0 / 100);
        const apply = () => {
          const k = K(), tx = w / 2 - f.x * k, ty = h / 2 - f.y * k;
          zg.setAttribute("transform", `translate(${tx} ${ty}) scale(${k})`);
          marks.forEach((m) => {
            m.x = m.n.x * k + tx;
            m.y = m.n.y * k + ty;
            m.node.classList.toggle("spark-viz__out", !!focus && !inside(m.n));
          });
          labels.forEach(([m, t]) => {
            const show = m.n.r * k * 1.7 > m.label.length * 6 + 6 && m.n.r * k > 9 && inside(m.n) && !hid(m.n);
            t.style.display = show ? "" : "none";
            if (show) {
              t.setAttribute("x", m.x);
              t.setAttribute("y", m.y);
            }
          });
        };
        const inside = (n) => {
          for (let q2 = n; q2; q2 = q2.parent) if (q2 === (focus || root)) return true;
          return false;
        };
        const zoom = (n) => {
          if (deco || n === (focus || root)) return;
          const to = { x: n.x, y: n.y, r: n.r }, from = { ...f }, t0 = performance.now();
          focus = n === root ? null : n;
          const step = (t) => {
            const u = Math.min(1, (t - t0) / 600), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
            f = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, r: from.r + (to.r - from.r) * e };
            apply();
            raf = u < 1 ? requestAnimationFrame(step) : 0;
          };
          if (motionOK() && o.animate) raf = requestAnimationFrame(step);
          else {
            f = to;
            apply();
          }
        };
        applyHide = () => {
          marks.forEach((m) => {
            const off = hid(m.n);
            m.node.style.display = off ? "none" : "";
            m.skip = off;
          });
          apply();
        };
        applyHide();
        draw.zoom = zoom;
        draw.cur = () => ({ root, focus });
        return marks;
      };
      draw.radius = 1;
      const pick = (n, svgClick) => {
        const { root, focus: focus2 } = draw.cur ? draw.cur() : {};
        if (!root) return;
        const cur = focus2 || root;
        if (n) {
          let q2 = n;
          while (q2 && q2.parent !== cur) q2 = q2.parent;
          if (q2 && q2.kids.length) return draw.zoom(q2);
          if (q2) return;
        }
        if (svgClick || n) draw.zoom(cur.parent || root);
      };
      let nodesOf = () => T ? T.nodes : [];
      const offSel = on(el, "spark:select", (e) => pick(nodesOf()[e.detail.index]));
      const stop = chart(el, o, draw);
      const svg = el.querySelector(".spark-chart__svg");
      const offBg = !o.background && svg ? on(svg, "click", (e) => {
        if (!e.target.closest(".spark-chart__mark")) pick(null, true);
      }) : () => {
      };
      return () => {
        cancelAnimationFrame(raf);
        offSel();
        offBg();
        offData();
        stop();
        gl.destroy();
      };
    }
  };

  // src/charts/viz-parallel.js
  var rowsOf2 = (d) => {
    d = Array.isArray(d) ? d : d && d.rows;
    return Array.isArray(d) && d.length && d.every((r) => r && typeof r === "object" && !Array.isArray(r) && !("data" in r) && !("values" in r)) ? d : null;
  };
  var parse = (r) => {
    try {
      return rowsOf2(typeof r === "string" ? JSON.parse(r) : r);
    } catch (e) {
      return null;
    }
  };
  var prep = (R, o) => {
    const dims = (o.dims.length ? o.dims : [...new Set(R.flatMap((r) => Object.keys(r)))].filter((k) => k !== "name" && k !== o.group)).filter((k) => R.some((r) => Number.isFinite(parseFloat(r[k]))));
    const groups = [...new Set(R.map((r) => {
      var _a;
      return String((_a = r[o.group]) != null ? _a : "");
    }))];
    return { dims, groups, rows: R.map((r, i) => {
      var _a, _b;
      return { name: String((_a = r.name) != null ? _a : i + 1), grp: groups.indexOf(String((_b = r[o.group]) != null ? _b : "")), vals: dims.map((k) => parseFloat(r[k])) };
    }) };
  };
  var dseg = (px, py, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  };
  var stub = (P) => ({ labels: P.groups, series: [{ name: "", values: P.groups.map(() => 0) }] });
  var viz_parallel_default = {
    name: "viz-parallel",
    selector: ".spark-viz-parallel",
    lazy: true,
    defaults: { ...COMMON, dims: [], group: "group", height: 340, opacity: 0.65 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let P = null, R = parse(o.data || j && j.textContent);
      const mk = () => {
        P = R && prep(R, o);
        if (draw) draw.legendByLabel = !!P && P.groups.length > 1;
      };
      let draw;
      mk();
      const o2 = { ...o, source: "", data: P ? JSON.stringify(stub(P)) : o.data };
      const brush = {};
      const offData = on(el, "spark:data", (e) => {
        const r = rowsOf2(e.detail);
        if (r && Array.isArray(e.detail)) {
          e.stopImmediatePropagation();
          P = prep(r, o);
          R = r;
          draw.legendByLabel = P.groups.length > 1;
          el.dispatchEvent(new CustomEvent("spark:data", { detail: { ...stub(P), rows: r } }));
          return;
        }
        R = r;
        mk();
      });
      draw = ({ g, svg, w, h, data, hidden, visible, colors, deco, fmt }) => {
        let D2, rows;
        if (P) {
          D2 = P.dims;
          const cols = palette(el, o, P.groups.length);
          rows = P.rows.filter((r) => !(draw.legendByLabel && hidden.has(r.grp))).map((r) => ({ ...r, color: cols[r.grp] }));
        } else {
          D2 = data.labels;
          rows = visible.map((x) => ({ name: x.name, vals: x.values, color: colors[x.index], grp: x.index }));
        }
        const nd = D2.length;
        if (!nd || !rows.length) return [];
        const pad = deco ? { t: 4, r: 4, b: 4, l: 4 } : { t: 30, r: 16, b: 12, l: 38 };
        const X = (i) => nd > 1 ? pad.l + i * (w - pad.l - pad.r) / (nd - 1) : w / 2;
        const ys = D2.map((_, i) => {
          const a = rows.map((r) => r.vals[i]).filter(Number.isFinite), sc = a.length ? nice(Math.min(...a), Math.max(...a), 4) : nice(0, 1, 4);
          return { sc, y: linear([sc.min, sc.max], [h - pad.b, pad.t]) };
        });
        const ax = s("g", { class: "spark-chart__axis", "aria-hidden": "true" }, g);
        if (!deco) D2.forEach((d, i) => {
          s("line", { x1: X(i), x2: X(i), y1: pad.t, y2: h - pad.b, stroke: "var(--spark-chart-text)", "stroke-opacity": 0.5 }, ax);
          s("text", { x: X(i), y: pad.t - 12, "text-anchor": i === 0 && nd > 1 ? "start" : i === nd - 1 && nd > 1 ? "end" : "middle", style: "font-weight:600" }, ax).textContent = d;
          ys[i].sc.ticks.forEach((t) => {
            s("line", { x1: X(i) - 3, x2: X(i), y1: ys[i].y(t), y2: ys[i].y(t), stroke: "var(--spark-chart-text)", "stroke-opacity": 0.5 }, ax);
            s("text", { x: X(i) - 6, y: ys[i].y(t), "text-anchor": "end", "dominant-baseline": "middle", style: "font-size:10px" }, ax).textContent = fmt(t);
          });
        });
        const marks = [];
        const nodes = rows.map((r, k) => {
          const pts4 = r.vals.map((v, i) => [X(i), ys[i].y(Number.isFinite(v) ? v : ys[i].sc.min)]);
          const node = s("path", { d: "M" + pts4.map((p) => p.join(",")).join("L"), fill: "none", stroke: r.color, "stroke-width": deco ? 1.5 : 1.6, "stroke-opacity": o.opacity, "stroke-linejoin": "round", pathLength: 1, class: "spark-chart__mark spark-chart__draw spark-pc__line", style: `--i:${k * Math.min(1, 12 / rows.length)}` }, g);
          const mid = Math.floor((nd - 1) / 2);
          marks.push({
            x: pts4[mid][0],
            y: pts4[mid][1],
            label: r.name,
            value: 0,
            node,
            index: k,
            group: void 0,
            html: `<strong>${esc(r.name)}</strong>` + D2.map((d, i) => `<span>${esc(d)} <b>${esc(fmt(r.vals[i]))}</b></span>`).join(""),
            hit: (px, py) => !node.classList.contains("is-off") && pts4.slice(1).some((p, i) => dseg(px, py, pts4[i], p) < 6)
          });
          return node;
        });
        draw.onShow = (m) => {
          if (m) g.appendChild(m.node);
        };
        const sels = [];
        const apply = () => {
          rows.forEach((r, k) => nodes[k].classList.toggle("is-off", D2.some((d, i) => brush[d] && !(r.vals[i] >= brush[d][0] && r.vals[i] <= brush[d][1]))));
          sels.forEach((r, i) => {
            const b = brush[D2[i]];
            r.setAttribute("visibility", b ? "visible" : "hidden");
            if (b) {
              r.setAttribute("y", ys[i].y(b[1]));
              r.setAttribute("height", ys[i].y(b[0]) - ys[i].y(b[1]));
            }
          });
        };
        if (!deco) D2.forEach((d, i) => {
          const sel = s("rect", { x: X(i) - 5, width: 10, rx: 2, class: "spark-pc__sel", visibility: "hidden" }, g);
          sels.push(sel);
          const ov = s("rect", { x: X(i) - 12, y: pad.t, width: 24, height: h - pad.t - pad.b, fill: "transparent", class: "spark-pc__ov" }, g);
          on(ov, "click", (e) => e.stopPropagation());
          on(ov, "dblclick", () => {
            delete brush[d];
            apply();
          });
          on(ov, "pointerdown", (e) => {
            e.preventDefault();
            const r = svg.getBoundingClientRect(), py = (ev) => Math.max(pad.t, Math.min(h - pad.b, (ev.clientY - r.top) * (h / r.height))), y0 = py(e);
            const mv = (ev) => {
              const y1 = py(ev);
              if (Math.abs(y1 - y0) > 2) {
                brush[d] = [ys[i].y.invert(Math.max(y0, y1)), ys[i].y.invert(Math.min(y0, y1))];
                apply();
              }
            };
            const o1 = on(window, "pointermove", mv), o22 = on(window, "pointerup", () => {
              o1();
              o22();
            });
          });
        });
        apply();
        return marks;
      };
      draw.legendByLabel = !!P && P.groups.length > 1;
      const off = chart(el, o2, draw);
      return () => {
        offData();
        off();
      };
    }
  };

  // src/charts/viz-rank.js
  var dseg2 = (px, py, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  };
  var cut = (t, m) => t.length > m ? t.slice(0, Math.max(1, m - 1)) + "\u2026" : t;
  var spread = (ys, gap, lo, hi) => {
    const ord = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b]), out = ys.slice();
    ord.forEach((k, i) => {
      if (i) out[k] = Math.max(out[k], out[ord[i - 1]] + gap);
    });
    for (let i = ord.length - 1; i >= 0; i--) {
      const k = ord[i], lim = i < ord.length - 1 ? out[ord[i + 1]] - gap : hi;
      if (out[k] > lim) out[k] = lim;
    }
    if (out[ord[0]] < lo) {
      const d = lo - out[ord[0]];
      ord.forEach((k) => {
        out[k] += d;
      });
    }
    return out;
  };
  var viz_rank_default = {
    name: "viz-rank",
    selector: ".spark-viz-rank",
    lazy: true,
    defaults: { ...COMMON, mode: "bump", ranks: false, smooth: true, legend: false, height: 0 },
    init(el, o) {
      const draw = ({ g, w, h, data, visible, colors, fmt, deco }) => {
        const slope = o.mode === "slope", P = data.labels, items = visible, m = items.length;
        if (P.length < (slope ? 2 : 1) || !m) return [];
        const ps = slope ? [0, P.length - 1] : P.map((_, i) => i), n = ps.length;
        const rank = ps.map((p) => {
          if (o.ranks) return items.map((it) => it.values[p]);
          const ord = items.map((_, k) => k).filter((k) => items[k].values[p] != null).sort((a, b) => items[b].values[p] - items[a].values[p] || a - b), r = [];
          ord.forEach((k, i) => {
            r[k] = i + 1;
          });
          return r;
        });
        const val = (k, j) => slope && !o.ranks ? items[k].values[ps[j]] : rank[j][k];
        const all = items.flatMap((_, k) => ps.map((_2, j) => val(k, j))).filter((v) => v != null);
        if (!all.length) return [];
        const sc = slope ? nice(Math.min(...all), Math.max(...all), 4) : { min: Math.min(...all), max: Math.max(...all) };
        const txt = items.map((it, k) => slope ? [it.name + " " + fmt(it.values[ps[0]]), fmt(it.values[ps[1]]) + " " + it.name] : [it.name, it.name]);
        const lw = deco ? 0 : Math.min(w * 0.3, Math.max(...txt.flat().map((t) => t.length)) * 6.4 + 16);
        const pad = deco ? { t: 8, r: 8, b: 8, l: 8 } : { t: 30, r: lw, b: 14, l: lw };
        const X = (j) => n > 1 ? pad.l + j * (w - pad.l - pad.r) / (n - 1) : w / 2;
        const flip = slope ? !o.ranks : false;
        const top = deco ? pad.t : pad.t + 6, bot = h - pad.b - 6;
        const Y = sc.max === sc.min ? () => (top + bot) / 2 : linear(flip ? [sc.min, sc.max] : [sc.min, sc.max], flip ? [bot, top] : [top, bot]);
        const mc = Math.max(4, Math.floor(lw / 6.4) - 2);
        const label = (k, e) => {
          if (!slope || txt[k][e].length <= mc) return cut(txt[k][e], mc);
          const v = fmt(items[k].values[ps[e]]), nm = cut(items[k].name, Math.max(3, mc - v.length - 1));
          return e ? v + " " + nm : nm + " " + v;
        };
        if (!deco) {
          const ax = s("g", { class: "spark-chart__axis", "aria-hidden": "true" }, g);
          const every = slope || n < 2 ? 1 : Math.max(1, Math.ceil((Math.max(...ps.map((p) => String(P[p]).length)) * 7 + 8) / (X(1) - X(0))));
          ps.forEach((p, j) => {
            s("line", { x1: X(j), x2: X(j), y1: pad.t - 6, y2: h - pad.b, class: "spark-chart__grid" }, ax);
            if ((n - 1 - j) % every) return;
            s("text", { x: X(j), y: 12, "text-anchor": slope ? j ? "end" : "start" : "middle", style: "font-weight:600" }, ax).textContent = P[p];
          });
        }
        const ly = slope && !deco ? [0, 1].map((j) => spread(items.map((_, k) => {
          var _a;
          return Y((_a = val(k, j)) != null ? _a : sc.min);
        }), 14, top, bot)) : null;
        return items.map((it, k) => {
          var _a;
          const has = (j) => val(k, j) != null, pts4 = ps.map((_, j) => j).filter(has).map((j) => [X(j), Y(val(k, j))]);
          if (!pts4.length) return { x: X(0), y: top, label: it.name, value: null, index: it.index, series: "", skip: true };
          const f = s("g", { class: "spark-chart__mark spark-vr__item" }, g);
          const d = pts4.reduce((a, [x, y], i) => a + (i ? o.smooth ? `C${(pts4[i - 1][0] + x) / 2},${pts4[i - 1][1]} ${(pts4[i - 1][0] + x) / 2},${y} ${x},${y}` : `L${x},${y}` : `M${x},${y}`), "");
          s("path", { d, fill: "none", stroke: colors[it.index], "stroke-width": 3, "stroke-linecap": "round", pathLength: 1, class: "spark-chart__draw", style: `--i:${k}` }, f);
          const fd = s("g", { class: "spark-chart__fade", style: `--i:${k}` }, f);
          pts4.forEach((p) => s("circle", { cx: p[0], cy: p[1], r: deco ? 3 : 4.5, fill: colors[it.index], style: "stroke:var(--sh-surface,#fff);stroke-width:2" }, fd));
          if (!deco) [0, n - 1].forEach((j, e) => {
            if (n < 2 && e || !has(j)) return;
            s("text", { x: X(j) + (e ? 10 : -10), y: ly ? ly[e][k] : Y(val(k, j)), "text-anchor": e ? "start" : "end", "dominant-baseline": "middle", class: "spark-chart__value" }, fd).textContent = label(k, e);
          });
          const last = pts4[pts4.length - 1], dl = slope && has(0) && has(1) ? it.values[ps[1]] - it.values[ps[0]] : 0;
          return {
            x: last[0],
            y: last[1],
            label: it.name,
            value: (_a = it.values[ps[n - 1]]) != null ? _a : null,
            node: f,
            index: it.index,
            series: "",
            html: `<strong>${esc(it.name)}</strong>` + (slope ? `<span>${esc(P[ps[0]])} <b>${esc(fmt(it.values[ps[0]]))}</b> \u2192 ${esc(P[ps[1]])} <b>${esc(fmt(it.values[ps[1]]))}</b></span>` + (o.ranks || !has(0) || !has(1) ? "" : `<span>${dl >= 0 ? "+" : ""}${esc(fmt(dl))}</span>`) : ps.map((p, j) => `<span>${esc(P[p])} <b>${has(j) ? "#" + rank[j][k] : esc(phrase("No data"))}${o.ranks || !has(j) ? "" : " \xB7 " + esc(fmt(it.values[p]))}</b></span>`).join("")),
            hit: (px, py) => pts4.length > 1 ? pts4.slice(1).some((q2, i) => dseg2(px, py, pts4[i], q2) < 8) : Math.hypot(px - pts4[0][0], py - pts4[0][1]) < 10
          };
        });
      };
      draw.height = () => o.height || (o.mode === "slope" ? 320 : 300);
      return chart(el, o, draw);
    }
  };

  // src/charts/viz-voronoi.js
  var json5 = (v) => {
    try {
      return typeof v === "string" ? v.trim() ? JSON.parse(v) : null : v;
    } catch (e) {
      return null;
    }
  };
  var pts3 = (d) => {
    d = json5(d);
    if (d && !Array.isArray(d) && Array.isArray(d.points)) d = d.points;
    return cap(Array.isArray(d) ? d : [], 600, "viz-voronoi points").map((p) => Array.isArray(p) ? { x: toNum(p[0]), y: toNum(p[1]), g: p[2] } : p && typeof p === "object" ? { x: toNum(p.x), y: toNum(p.y), g: p.group, l: p.label } : null).filter((p) => p && isFinite(p.x) && isFinite(p.y));
  };
  var clip = (poly, ax, ay, nx, ny) => {
    const out = [], f = (p) => (p[0] - ax) * nx + (p[1] - ay) * ny;
    poly.forEach((p, i) => {
      const q2 = poly[(i + 1) % poly.length], a = f(p), b = f(q2);
      if (a <= 0) out.push(p);
      if (a < 0 && b > 0 || a > 0 && b < 0) {
        const t = a / (a - b);
        out.push([p[0] + (q2[0] - p[0]) * t, p[1] + (q2[1] - p[1]) * t]);
      }
    });
    return out;
  };
  var viz_voronoi_default = {
    name: "viz-voronoi",
    selector: ".spark-viz-voronoi",
    lazy: true,
    defaults: { ...COMMON, height: 360, legend: false, radius: 3 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let P = pts3((o.data || "").trim() || j && j.textContent);
      const offData = on(el, "spark:data", (e) => {
        P = e.detail ? pts3(e.detail) : P;
      });
      let dots = [];
      const draw = ({ g, w, h, deco }) => {
        dots = [];
        if (!P.length) return [];
        const pad = deco ? { l: 0, r: 0, t: 0, b: 0 } : { l: 44, r: 12, t: 12, b: 28 };
        const ext = (k) => {
          let a = Infinity, b = -Infinity;
          P.forEach((p) => {
            a = Math.min(a, p[k]);
            b = Math.max(b, p[k]);
          });
          return deco ? { min: a === b ? a - 1 : a, max: a === b ? b + 1 : b, ticks: [] } : nice(a, b, 6);
        };
        const X = ext("x"), Y = ext("y");
        const sx = linear([X.min, X.max], [pad.l, w - pad.r]), sy = linear([Y.min, Y.max], [h - pad.b, pad.t]);
        if (!deco) axes(g, { w, h, pad, y: sy, ticks: Y.ticks, labels: X.ticks.map(String), x: (i) => sx(X.ticks[i]), fmt: String });
        const S = P.map((p) => ({ ...p, px: sx(p.x), py: sy(p.y) })), groups = [...new Set(S.map((p) => p.g))], pal = palette(el, o, groups.length);
        const cg = s("g", { class: "spark-viz__cells" }, g), dg = s("g", { class: "spark-viz__sites", "aria-hidden": "true" }, g);
        return S.map((p, i) => {
          var _a;
          let poly = [[pad.l, pad.t], [w - pad.r, pad.t], [w - pad.r, h - pad.b], [pad.l, h - pad.b]];
          let R = Infinity;
          const near = S.filter((q2, k) => k !== i && (q2.px !== p.px || q2.py !== p.py)).map((q2) => [Math.hypot(q2.px - p.px, q2.py - p.py), q2]).sort((a, b) => a[0] - b[0]);
          for (const [d, q2] of near) {
            if (d / 2 > R) break;
            poly = clip(poly, (p.px + q2.px) / 2, (p.py + q2.py) / 2, q2.px - p.px, q2.py - p.py);
            if (poly.length < 3) break;
            R = Math.max(...poly.map((v) => Math.hypot(v[0] - p.px, v[1] - p.py)));
          }
          const node = s("path", { d: poly.length > 2 ? "M" + poly.map((v) => v[0].toFixed(1) + "," + v[1].toFixed(1)).join("L") + "Z" : "", fill: pal[groups.indexOf(p.g)], class: "spark-chart__mark spark-chart__fade spark-viz__cell", style: `--i:${i % 20}` }, cg);
          dots.push(s("circle", { cx: p.px, cy: p.py, r: o.radius, class: "spark-viz__site" }, dg));
          return { x: p.px, y: p.py, label: String((_a = p.l) != null ? _a : `${+p.x.toFixed(3)}, ${+p.y.toFixed(3)}`), series: p.g != null ? String(p.g) : "", value: p.x, valueText: `x ${+p.x.toFixed(3)}, y ${+p.y.toFixed(3)}`, node, index: i };
        });
      };
      draw.radius = 1e9;
      draw.onShow = (m) => dots.forEach((d, i) => d.classList.toggle("is-active", !!m && m.index === i));
      const stop = chart(el, { ...o, data: "" }, draw);
      return () => {
        offData();
        stop();
        dots = [];
      };
    }
  };

  // src/charts/viz-wordcloud.js
  var STOP = new Set("a about all an and are as at be but by can for from had has have he her his i if in into is it its just me my no not of on or our she so that the their them then there they this to too us was we were what when which who will with you your".split(" "));
  var norm6 = (d) => {
    const out = [];
    if (typeof d === "string") d = d.trim();
    if (typeof d === "string" && (d[0] === "[" || d[0] === "{")) try {
      d = JSON.parse(d);
    } catch (e) {
      d = "";
    }
    if (d && !Array.isArray(d) && typeof d === "object") d = d.words || d.data || (d.text != null ? String(d.text) : []);
    if (typeof d === "string") {
      if (d.includes(":")) d.split("|").forEach((p) => {
        const i = p.lastIndexOf(":");
        out.push({ text: p.slice(0, i), value: +p.slice(i + 1) });
      });
      else {
        const m = /* @__PURE__ */ new Map();
        (d.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).forEach((w) => {
          w = w.replace(/['’-]+$/, "");
          if (w.length > 1 && !STOP.has(w)) m.set(w, (m.get(w) || 0) + 1);
        });
        m.forEach((value, text) => out.push({ text, value }));
      }
    } else if (Array.isArray(d)) d.forEach((w) => {
      var _a, _b, _c, _d;
      if (w && typeof w === "object") out.push({ text: (_b = (_a = w.text) != null ? _a : w.word) != null ? _b : w.label, value: (_d = (_c = w.value) != null ? _c : w.weight) != null ? _d : w.count });
      else if (typeof w === "string") out.push({ text: w, value: 1 });
    });
    return out.map((w) => {
      var _a;
      return { text: String((_a = w.text) != null ? _a : "").trim(), value: +w.value || 0 };
    }).filter((w) => w.text && w.value > 0).sort((a, b) => b.value - a.value);
  };
  var viz_wordcloud_default = {
    name: "viz-wordcloud",
    selector: ".spark-viz-wordcloud",
    lazy: true,
    defaults: { ...COMMON, text: "", minSize: 12, maxSize: 56, rotate: [], max: 80, padding: 2, legend: false, height: 0 },
    init(el, o) {
      const j = el.querySelector(':scope > script[type="application/json"]');
      let words = norm6(o.update || o.text || o.data || j && j.textContent || "");
      if (o.text) words = norm6(o.text);
      const off = on(el, "spark:data", (e) => {
        const d = e.detail;
        if (d && (d.words || d.text || Array.isArray(d))) words = norm6(Array.isArray(d) ? d : d.words || d.text);
      });
      const cv = document.createElement("canvas").getContext("2d");
      const angles = o.rotate.map(Number).filter(Number.isFinite);
      if (!angles.length) angles.push(0);
      const draw = ({ g, w, h, deco, fmt }) => {
        const list = words.slice(0, Math.min(o.max, 400));
        if (!list.length) return [];
        const cols = palette(el, o, 7), ff = getComputedStyle(el).fontFamily;
        const vmax = list[0].value, vmin = list[list.length - 1].value;
        const sz = (v) => o.minSize + (o.maxSize - o.minSize) * (vmax === vmin ? 1 : Math.sqrt((v - vmin) / (vmax - vmin)));
        const placed = [], marks = [];
        const hit = (b, pad) => placed.some((p) => Math.abs(b.x - p.x) * 2 < b.w + p.w + pad && Math.abs(b.y - p.y) * 2 < b.h + p.h + pad);
        let seed = 7;
        const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        list.forEach((d, i) => {
          const a = i ? angles[Math.floor(rnd() * angles.length)] : angles[0], r = a * Math.PI / 180;
          let size = sz(d.value), box = null;
          for (let tries = 0; tries < 6 && !box; tries++, size *= 0.85) {
            cv.font = `600 ${size}px ${ff}`;
            const tw = cv.measureText(d.text).width + 2, th = size * 1.05;
            const bw = Math.abs(tw * Math.cos(r)) + Math.abs(th * Math.sin(r)), bh = Math.abs(tw * Math.sin(r)) + Math.abs(th * Math.cos(r));
            const asp = w / h;
            for (let t = 0, rad = 0; rad < (w + h) / 2 && !box; t += 5 / Math.max(rad, 6), rad = 14 * t / 6.283) {
              const b = { x: w / 2 + rad * Math.cos(t) * asp, y: h / 2 + rad * Math.sin(t), w: bw, h: bh };
              if (Math.abs(b.x - w / 2) + bw / 2 <= w / 2 && Math.abs(b.y - h / 2) + bh / 2 <= h / 2 && !hit(b, o.padding)) box = b;
            }
          }
          if (!box) return;
          placed.push(box);
          const node = s("text", { x: 0, y: 0, transform: `translate(${box.x} ${box.y})${a ? ` rotate(${a})` : ""}`, "text-anchor": "middle", "dominant-baseline": "central", "font-size": size / 0.85, fill: cols[i % cols.length], "font-weight": 600, "font-family": ff, class: "spark-chart__mark spark-chart__fade", style: `--i:${Math.min(i, 30) / 2}` }, g);
          node.textContent = d.text;
          marks.push({ x: box.x, y: box.y - box.h / 2, label: d.text, value: d.value, node, index: i, hit: (px, py) => Math.abs(px - box.x) <= box.w / 2 && Math.abs(py - box.y) <= box.h / 2 });
        });
        return marks;
      };
      draw.height = (w) => o.height > 0 ? 0 : Math.round(Math.max(200, w * 0.5));
      draw.radius = 1;
      const stop = chart(el, o, draw);
      return () => {
        off();
        stop();
      };
    }
  };

  // src/spark-entry.js
  var defs = [viz_arc_default, viz_bundle_default, viz_cartogram_default, viz_chord_default, viz_contour_default, viz_distribution_default, viz_hexbin_default, viz_map_default, viz_marimekko_default, viz_network_default, viz_pack_default, viz_parallel_default, viz_rank_default, viz_voronoi_default, viz_wordcloud_default];
  if (window.Spark) window.Spark.charts = lib_exports;
  else window.SparkChartKit = lib_exports;
  if (window.Spark) window.Spark.define(defs);
  else (window.SparkPending = window.SparkPending || []).push(...defs);
})();
