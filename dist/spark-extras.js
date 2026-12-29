/*! Spark Extras v0.10.0 | MIT | https://github.com/asticore/spark */
(() => {
  // spark-host:spark-core
  var phrase = (...a) => window.Spark.phrase(...a);
  var motionOK = (...a) => window.Spark.motionOK(...a);
  var themeColor = (...a) => window.Spark.themeColor(...a);
  var on = (...a) => window.Spark.on(...a);
  var rafThrottle = (...a) => window.Spark.rafThrottle(...a);
  var onVisible = (...a) => window.Spark.onVisible(...a);
  var onScroll = (...a) => window.Spark.onScroll(...a);
  var onLoop = (...a) => window.Spark.onLoop(...a);
  var spark_core_default = window.Spark;

  // src/features/_dom.js
  var setAttr = (el, k, v) => {
    const old = el.getAttribute(k);
    el.setAttribute(k, v);
    return () => old === null ? el.removeAttribute(k) : el.setAttribute(k, old);
  };
  var relative = (el) => {
    if (getComputedStyle(el).position !== "static") return () => {
    };
    el.style.position = "relative";
    return () => {
      el.style.position = "";
    };
  };
  var onResize = (fn, ...els) => {
    if (typeof ResizeObserver === "undefined") return () => {
    };
    const ro = new ResizeObserver(fn);
    els.forEach((e) => ro.observe(e));
    return () => ro.disconnect();
  };

  // src/extras/aurora.js
  var aurora_default = {
    name: "aurora",
    selector: ".spark-aurora",
    defaults: { colors: ["#22d3ee", "#818cf8", "#34d399"], opacity: 0.45, speed: 1 },
    init(el, o) {
      const unpin = relative(el), layer = document.createElement("span"), C = o.colors.length ? o.colors : ["#818cf8"];
      layer.className = "spark-aurora__layer";
      layer.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 3; i++) {
        const b = document.createElement("i");
        b.style.setProperty("--spark-c", C[i % C.length]);
        layer.append(b);
      }
      layer.style.opacity = o.opacity;
      layer.style.setProperty("--spark-aurora-speed", o.speed > 0 ? o.speed : 1);
      el.classList.add("spark-aurora--on");
      el.prepend(layer);
      const stop = motionOK() ? onLoop(el, (v) => layer.classList.toggle("is-playing", v)) : () => {
      };
      return () => {
        stop();
        layer.remove();
        el.classList.remove("spark-aurora--on");
        unpin();
      };
    }
  };

  // src/extras/beams.js
  var beams_default = {
    name: "beams",
    selector: ".spark-beams",
    defaults: { count: 7, color: "", speed: 1 },
    init(el, o) {
      const unpin = relative(el), layer = document.createElement("span"), n = Math.min(30, Math.max(1, o.count | 0));
      layer.className = "spark-beams__layer";
      layer.setAttribute("aria-hidden", "true");
      if (o.color) layer.style.setProperty("--spark-beams", o.color);
      for (let i = 0; i < n; i++) {
        const b = document.createElement("i"), jit = i * 47 % 17 / 17;
        b.style.cssText = `left:${((i + 0.2 + jit * 0.6) * 100 / n).toFixed(2)}%;animation-duration:${((4 + jit * 4) / (o.speed > 0 ? o.speed : 1)).toFixed(2)}s;animation-delay:-${(jit * 8 + i * 0.7).toFixed(2)}s`;
        layer.append(b);
      }
      el.classList.add("spark-beams--on");
      el.prepend(layer);
      const stop = motionOK() ? onLoop(el, (v) => layer.classList.toggle("is-playing", v)) : () => {
      };
      return () => {
        stop();
        layer.remove();
        el.classList.remove("spark-beams--on");
        unpin();
      };
    }
  };

  // src/extras/bgshift.js
  var bgshift_default = {
    name: "bgshift",
    selector: ".spark-bgshift",
    defaults: { at: 0.5, duration: 600 },
    init(el, o) {
      const parts = [...el.querySelectorAll("[data-spark-bg]")];
      if (!parts.length) return;
      const s = el.style, saved = el.getAttribute("style");
      el.classList.add("spark-bgshift--on");
      s.setProperty("--spark-bgshift-duration", o.duration + "ms");
      let now = null;
      const stop = onScroll((y, vh) => {
        let cur = parts[0];
        for (const p of parts) if (p.getBoundingClientRect().top <= vh * o.at) cur = p;
        return () => {
          if (cur === now) return;
          now = cur;
          parts.forEach((p) => p.classList.toggle("is-active", p === cur));
          s.backgroundColor = cur.getAttribute("data-spark-bg");
          s.color = cur.getAttribute("data-spark-color") || "";
        };
      });
      return () => {
        stop();
        el.classList.remove("spark-bgshift--on");
        parts.forEach((p) => p.classList.remove("is-active"));
        if (saved === null) el.removeAttribute("style");
        else el.setAttribute("style", saved);
      };
    }
  };

  // src/extras/coverflow.js
  var coverflow_default = {
    name: "coverflow",
    selector: ".spark-coverflow",
    defaults: { angle: 45, scale: 0.8, start: 0 },
    init(el, o) {
      const kids = [...el.children];
      if (!kids.length) return;
      const undo = [setAttr(el, "tabindex", el.getAttribute("tabindex") || "0"), setAttr(el, "role", el.getAttribute("role") || "group"), setAttr(el, "aria-roledescription", phrase("carousel"))];
      const flat = !motionOK(), saved = kids.map((k) => k.getAttribute("style"));
      el.classList.add("spark-coverflow--on");
      const mid = (k) => k.offsetLeft + k.offsetWidth / 2;
      let at = 0;
      const paint = () => {
        const c = el.scrollLeft + el.clientWidth / 2;
        let best = 1e9;
        kids.forEach((k, i) => {
          const d = (mid(k) - c) / (k.offsetWidth || 1), t = Math.max(-1, Math.min(1, d));
          if (Math.abs(d) < best) {
            best = Math.abs(d);
            at = i;
          }
          if (flat) return;
          k.style.transform = `perspective(800px) rotateY(${(-t * o.angle).toFixed(1)}deg) scale(${(1 - Math.abs(t) * (1 - o.scale)).toFixed(3)})`;
          k.style.zIndex = 100 - Math.round(Math.abs(d) * 10);
        });
        kids.forEach((k, i) => k.classList.toggle("is-active", i === at));
      };
      const go = (i, smooth = !flat) => {
        const k = kids[Math.max(0, Math.min(kids.length - 1, i))];
        el.scrollTo({ left: mid(k) - el.clientWidth / 2, behavior: smooth ? "smooth" : "instant" });
      };
      const later = rafThrottle(paint);
      let first = true;
      const offs = [
        on(el, "scroll", later, { passive: true }),
        onResize(() => {
          if (first && el.clientWidth) {
            first = false;
            go((o.start || Math.ceil(kids.length / 2)) - 1, false);
          }
          paint();
        }, el),
        on(el, "keydown", (e) => {
          const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step || e.target !== el) return;
          e.preventDefault();
          go(at + (getComputedStyle(el).direction === "rtl" ? -step : step));
        }),
        on(el, "click", (e) => {
          const i = kids.findIndex((k) => k.contains(e.target));
          if (i >= 0 && i !== at) {
            e.preventDefault();
            go(i);
          }
        }, true)
      ];
      return () => {
        later.cancel();
        offs.forEach((f) => f());
        undo.forEach((f) => f());
        el.classList.remove("spark-coverflow--on");
        kids.forEach((k, i) => {
          k.classList.remove("is-active");
          if (saved[i] === null) k.removeAttribute("style");
          else k.setAttribute("style", saved[i]);
        });
      };
    }
  };

  // src/extras/fall.js
  var fall_default = {
    name: "fall",
    selector: ".spark-fall",
    defaults: { height: 220, gap: 4, tilt: 6 },
    init(el, o) {
      if (!motionOK()) return;
      const kids = [...el.children];
      if (!kids.length) return;
      const saved = [el, ...kids].map((k) => k.getAttribute("style"));
      const seed = kids.map(() => Math.random());
      el.classList.add("spark-fall--on");
      let width = 0, dropped = false, anims = [];
      const lay = () => {
        const W = el.clientWidth;
        if (!W || W === width) return;
        width = W;
        const floor = new Array(Math.ceil(W)).fill(0);
        const spots = kids.map((k, i) => {
          const w = Math.min(k.offsetWidth, W), h = k.offsetHeight;
          let best = null;
          for (let t = 0; t < 12; t++) {
            const x = Math.floor((seed[i] + t * 0.618) % 1 * Math.max(0, W - w));
            let y = 0;
            for (let c = x; c < x + w; c++) if (floor[c] > y) y = floor[c];
            if (!best || y < best.y) best = { x, y };
          }
          for (let c = best.x; c < best.x + w; c++) floor[c] = best.y + h + o.gap;
          return { ...best, h };
        });
        const H = Math.max(o.height, ...floor);
        el.style.height = H + "px";
        kids.forEach((k, i) => {
          const s = spots[i];
          Object.assign(k.style, { position: "absolute", margin: "0", left: s.x + "px", top: H - s.y - s.h + "px", rotate: ((seed[i] - 0.5) * o.tilt).toFixed(1) + "deg" });
        });
      };
      const drop = () => {
        if (dropped) return;
        dropped = true;
        el.classList.add("is-dropped");
        anims = kids.map((k, i) => k.animate(
          [{ translate: `0 -${k.offsetTop + k.offsetHeight + 20}px`, easing: "cubic-bezier(.5,0,1,.6)" }, { translate: "0 0", offset: 0.75, easing: "ease-out" }, { translate: "0 -8px", offset: 0.87, easing: "ease-in" }, { translate: "0 0" }],
          { duration: 900, delay: i * 90, fill: "backwards" }
        ));
      };
      const offs = [onResize(lay, el)];
      lay();
      const stop = onVisible(el, (v) => {
        if (v) {
          drop();
          stop && stop();
        }
      }, "0px 0px -15% 0px");
      offs.push(stop);
      return () => {
        offs.forEach((f) => f && f());
        anims.forEach((a) => a.cancel());
        el.classList.remove("spark-fall--on", "is-dropped");
        [el, ...kids].forEach((k, i) => saved[i] === null ? k.removeAttribute("style") : k.setAttribute("style", saved[i]));
      };
    }
  };

  // src/extras/fireworks.js
  var rnd = (a, b) => a + Math.random() * (b - a);
  var show = (colors, shots) => {
    const cv = document.createElement("canvas"), g = cv.getContext("2d");
    if (!g) return () => {
    };
    cv.className = "spark-fireworks__canvas";
    cv.setAttribute("aria-hidden", "true");
    const d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * d;
    cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    document.body.append(cv);
    const rockets = Array.from({ length: shots }, (_, i) => ({ x: rnd(0.15, 0.85) * W, top: rnd(0.15, 0.45) * H, t: -i * 18, c: colors[i % colors.length] }));
    let sparks = [], raf = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      cv.remove();
    };
    const frame = () => {
      g.clearRect(0, 0, W, H);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        if (++r.t < 0) continue;
        const k = Math.min(1, r.t / 40), y = H - (H - r.top) * (1 - (1 - k) * (1 - k));
        g.globalAlpha = 1;
        g.fillStyle = r.c;
        g.fillRect(r.x - 1.5, y, 3, 10);
        if (k === 1) {
          for (let n = 0; n < 60; n++) {
            const a = rnd(0, 6.283), v = rnd(1, 5.5);
            sparks.push({ x: r.x, y: r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: r.c });
          }
          rockets.splice(i, 1);
        }
      }
      sparks = sparks.filter((p) => {
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 0.06;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.016;
        if (p.life <= 0) return false;
        g.globalAlpha = p.life;
        g.strokeStyle = p.c;
        g.lineWidth = 2.5;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
        g.stroke();
        return true;
      });
      if (rockets.length || sparks.length) raf = requestAnimationFrame(frame);
      else cv.remove();
    };
    raf = requestAnimationFrame(frame);
    return stop;
  };
  var fireworks_default = {
    name: "fireworks",
    selector: ".spark-fireworks",
    defaults: { trigger: "click", shots: 5, colors: [] },
    init(el, o) {
      let stop = null;
      const fire = () => {
        if (!motionOK()) return;
        if (stop) stop();
        stop = show(o.colors.length ? o.colors : [themeColor(el), "#db2777", "#f59e0b", "#10b981"], Math.min(20, Math.max(1, o.shots | 0)));
      };
      let off;
      if (o.trigger === "view") {
        const seen = onVisible(el, (v) => {
          if (v) {
            fire();
            off && off();
          }
        }, "0px", 0.5);
        off = seen;
      } else off = on(el, o.trigger === "done" ? "spark:done" : "click", fire);
      return () => {
        off();
        if (stop) stop();
      };
    }
  };

  // src/extras/fly.js
  var find = (s) => {
    try {
      return s ? document.querySelector(s) : null;
    } catch (e) {
      return null;
    }
  };
  var fly_default = {
    name: "fly",
    selector: ".spark-fly",
    defaults: { to: "", from: "", duration: 800 },
    init(el, o) {
      const flying = /* @__PURE__ */ new Set();
      const off = on(el, "click", () => {
        const to = find(o.to), from = find(o.from) || el;
        if (!to) return;
        const land = () => {
          to.animate && motionOK() && to.animate({ scale: [1, 1.3, 0.9, 1] }, 400);
          el.dispatchEvent(new CustomEvent("spark:done", { bubbles: true }));
        };
        if (!motionOK() || !el.animate) return land();
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        const pic = from.matches("img") ? from : from.querySelector("img");
        const ghost = document.createElement(pic ? "img" : "span");
        if (pic) {
          ghost.src = pic.currentSrc || pic.src;
          ghost.alt = "";
        } else ghost.style.background = themeColor(el);
        const w = pic ? Math.min(a.width, 160) : 16, h = pic ? w * (a.height / (a.width || 1)) : 16;
        ghost.className = "spark-fly__ghost";
        ghost.setAttribute("aria-hidden", "true");
        ghost.style.cssText += `;left:${a.left + (a.width - w) / 2}px;top:${a.top + (a.height - h) / 2}px;width:${w}px;height:${h}px`;
        document.body.append(ghost);
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
        const lift = Math.min(160, Math.abs(dx) * 0.3 + 60);
        const run = ghost.animate([
          { translate: "0 0", scale: 1, opacity: 1 },
          { translate: `${dx * 0.5}px ${Math.min(0, dy) - lift}px`, scale: 0.7, opacity: 1, offset: 0.45 },
          { translate: `${dx}px ${dy}px`, scale: 0.15, opacity: 0.4 }
        ], { duration: o.duration, easing: "ease-in-out" });
        flying.add(ghost);
        run.onfinish = () => {
          flying.delete(ghost);
          ghost.remove();
          land();
        };
      });
      return () => {
        off();
        flying.forEach((g) => g.remove());
        flying.clear();
      };
    }
  };

  // src/extras/lean.js
  var lean_default = {
    name: "lean",
    selector: ".spark-lean",
    defaults: { max: 8, strength: 0.15 },
    init(el, o) {
      if (!motionOK()) return;
      const s = el.style, saved = s.transform;
      let last = null, want = 0, cur = 0, raf = 0, seen = false;
      const frame = () => {
        raf = 0;
        cur += (want - cur) * 0.15;
        want *= 0.85;
        const still = Math.abs(cur) < 0.05 && Math.abs(want) < 0.05;
        s.transform = still ? saved : `skewY(${cur.toFixed(2)}deg)`;
        if (!still) raf = requestAnimationFrame(frame);
      };
      const stopScroll = onScroll((y) => () => {
        if (last !== null && seen) want = Math.max(-o.max, Math.min(o.max, (y - last) * o.strength));
        last = y;
        if (seen && !raf && want) raf = requestAnimationFrame(frame);
      });
      const stopSeen = onVisible(el, (v) => {
        seen = v;
      });
      return () => {
        stopScroll();
        stopSeen();
        cancelAnimationFrame(raf);
        s.transform = saved;
      };
    }
  };

  // src/extras/menu.js
  var menu_default = {
    name: "menu",
    selector: "dialog.spark-menu",
    defaults: { type: "circle", duration: 500 },
    init(el, o) {
      if (!el.showModal) return;
      const own = el.querySelector("[data-spark-close]") ? null : document.createElement("button");
      if (own) {
        own.type = "button";
        own.className = "spark-menu__close";
        own.setAttribute("data-spark-close", "");
        own.setAttribute("aria-label", phrase("Close"));
        own.textContent = "\xD7";
        el.append(own);
      }
      const kind = o.type === "slide" ? "slide" : "circle", kids = [...el.children];
      el.classList.add("spark-menu--on", "spark-menu--" + kind);
      el.style.setProperty("--spark-menu-duration", o.duration + "ms");
      kids.forEach((k, i) => k.style.setProperty("--spark-i", i));
      let opener = null, timer = 0;
      const open = (by) => {
        if (el.open) return;
        opener = by;
        const r = by.getBoundingClientRect();
        el.style.setProperty("--spark-x", r.left + r.width / 2 + "px");
        el.style.setProperty("--spark-y", r.top + r.height / 2 + "px");
        el.showModal();
        void el.offsetWidth;
        el.classList.add("is-open");
      };
      const close = () => {
        if (!el.open) return;
        el.classList.remove("is-open");
        clearTimeout(timer);
        if (motionOK()) timer = setTimeout(() => el.close(), o.duration);
        else el.close();
      };
      const offs = [
        on(document, "click", (e) => {
          const t = e.target.closest && e.target.closest("[data-spark-open]");
          if (t && el.id && t.getAttribute("data-spark-open") === el.id) {
            e.preventDefault();
            open(t);
          }
        }),
        on(el, "click", (e) => {
          if (e.target.closest("[data-spark-close]")) return close();
          if (e.target.closest("a[href]")) {
            clearTimeout(timer);
            el.classList.remove("is-open");
            el.close();
          }
        }),
        on(el, "cancel", (e) => {
          e.preventDefault();
          close();
        }),
        on(el, "close", () => {
          el.classList.remove("is-open");
          if (opener && opener.focus) opener.focus();
          opener = null;
        })
      ];
      return () => {
        clearTimeout(timer);
        offs.forEach((f) => f());
        if (el.open) el.close();
        if (own) own.remove();
        el.classList.remove("spark-menu--on", "spark-menu--" + kind, "is-open");
        ["--spark-menu-duration", "--spark-x", "--spark-y"].forEach((p) => el.style.removeProperty(p));
        kids.forEach((k) => k.style.removeProperty("--spark-i"));
      };
    }
  };

  // src/extras/panels.js
  var panels_default = {
    name: "panels",
    selector: ".spark-panels",
    defaults: { start: 1 },
    init(el, o) {
      const kids = [...el.children];
      const undo = kids.map((k) => k.matches("a,button,[tabindex]") || k.querySelector("a,button") ? null : setAttr(k, "tabindex", "0"));
      const pick = (k) => kids.forEach((c) => c.classList.toggle("is-active", c === k));
      const from = (t) => kids.find((k) => k.contains(t));
      el.classList.add("spark-panels--on");
      pick(kids[Math.min(kids.length, Math.max(1, o.start | 0)) - 1]);
      const go = (e) => {
        const k = from(e.target);
        if (k) pick(k);
      };
      const offs = [on(el, "pointerover", (e) => {
        if (e.pointerType !== "touch") go(e);
      }), on(el, "focusin", go), on(el, "click", (e) => {
        const k = from(e.target);
        if (!k) return;
        if (!k.classList.contains("is-active")) e.preventDefault();
        pick(k);
      }, true)];
      return () => {
        offs.forEach((f) => f());
        undo.forEach((f) => f && f());
        el.classList.remove("spark-panels--on");
        kids.forEach((k) => k.classList.remove("is-active"));
      };
    }
  };

  // src/extras/preloader.js
  var preloader_default = {
    name: "preloader",
    selector: ".spark-preloader",
    defaults: { type: "curtain", min: 600, max: 8e3, count: false, once: false },
    init(el, o) {
      const done = () => el.dispatchEvent(new CustomEvent("spark:done", { bubbles: true }));
      const key = "spark-preloader:" + location.pathname;
      let seen = false;
      if (o.once) try {
        seen = !!sessionStorage.getItem(key);
        sessionStorage.setItem(key, "1");
      } catch (e) {
      }
      if (seen || !motionOK()) {
        done();
        return;
      }
      const num = o.count ? document.createElement("span") : null;
      el.classList.add("spark-preloader--on", `spark-preloader--${o.type === "fade" ? "fade" : "curtain"}`);
      el.setAttribute("role", "status");
      el.setAttribute("aria-label", phrase("Loading"));
      if (num) {
        num.className = "spark-preloader__count";
        num.setAttribute("aria-hidden", "true");
        num.textContent = "0%";
        el.append(num);
      }
      const start = performance.now();
      let loaded = document.readyState === "complete", shown = 0, raf = 0, leaving = 0;
      const leave = () => {
        cancelAnimationFrame(raf);
        if (num) num.textContent = "100%";
        el.classList.add("is-leaving");
        leaving = setTimeout(() => {
          el.classList.add("is-gone");
          done();
        }, 700);
      };
      const tick = (now) => {
        const t = now - start, over = loaded && t >= o.min || t >= o.max;
        shown += ((over ? 100 : 90 * Math.min(1, t / Math.max(o.min * 2, 1))) - shown) * 0.2;
        if (num) num.textContent = Math.round(shown) + "%";
        if (over && (!num || shown > 99)) return leave();
        raf = requestAnimationFrame(tick);
      };
      const off = on(window, "load", () => {
        loaded = true;
      });
      const safety = setTimeout(() => {
        if (!leaving) leave();
      }, o.max + 500);
      raf = requestAnimationFrame(tick);
      return () => {
        off();
        cancelAnimationFrame(raf);
        clearTimeout(leaving);
        clearTimeout(safety);
        if (num) num.remove();
        el.classList.remove("spark-preloader--on", "spark-preloader--fade", "spark-preloader--curtain", "is-leaving", "is-gone");
        el.removeAttribute("role");
        el.removeAttribute("aria-label");
      };
    }
  };

  // src/extras/status.js
  var NS = "http://www.w3.org/2000/svg";
  var status_default = {
    name: "status",
    selector: ".spark-status",
    defaults: { duration: 0, reset: 2e3 },
    init(el, o) {
      const unpin = relative(el), icon = document.createElementNS(NS, "svg"), live = document.createElement("span");
      icon.setAttribute("class", "spark-status__icon");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = '<circle class="spark-status__spin" cx="12" cy="12" r="9"/><path class="spark-status__ok" pathLength="1" d="M5 13l4 4L19 7"/><path class="spark-status__no" pathLength="1" d="M7 7l10 10M17 7L7 17"/>';
      live.className = "spark-status__live";
      live.setAttribute("aria-live", "polite");
      el.classList.add("spark-status--on");
      el.append(icon);
      el.after(live);
      let state = "idle", timer = 0;
      const set = (s) => {
        if (!["idle", "loading", "success", "error"].includes(s)) return;
        clearTimeout(timer);
        state = s;
        ["loading", "success", "error"].forEach((n) => el.classList.toggle("is-" + n, n === s));
        if (s === "loading") el.setAttribute("aria-busy", "true");
        else el.removeAttribute("aria-busy");
        live.textContent = s === "loading" ? phrase("Loading") : s === "success" ? phrase("Done") : s === "error" ? phrase("Failed") : "";
        if (s === "loading" && o.duration > 0) timer = setTimeout(() => set("success"), o.duration);
        else if ((s === "success" || s === "error") && o.reset > 0) timer = setTimeout(() => set("idle"), o.reset);
      };
      const offs = [
        on(el, "spark:status", (e) => set(e.detail)),
        on(el, "click", (e) => {
          if (state === "loading") {
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
          }
          if (el.form && el.type === "submit" && !el.form.noValidate && !el.form.checkValidity()) return;
          set("loading");
        })
      ];
      return () => {
        set("idle");
        offs.forEach((f) => f());
        icon.remove();
        live.remove();
        el.classList.remove("spark-status--on");
        unpin();
      };
    }
  };

  // src/spark-entry.js
  var defs = [aurora_default, beams_default, bgshift_default, coverflow_default, fall_default, fireworks_default, fly_default, lean_default, menu_default, panels_default, preloader_default, status_default];
  if (window.Spark) window.Spark.define(defs);
  else (window.SparkPending = window.SparkPending || []).push(...defs);
})();
