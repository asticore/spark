/*! Spark UI v0.10.0 | MIT | https://github.com/asticore/spark */
(() => {
  // spark-host:spark-core
  var get = (...a) => window.Spark.get(...a);
  var phrase = (...a) => window.Spark.phrase(...a);
  var parseCSV = (...a) => window.Spark.parseCSV(...a);
  var motionOK = (...a) => window.Spark.motionOK(...a);
  var finePointer = (...a) => window.Spark.finePointer(...a);
  var on = (...a) => window.Spark.on(...a);
  var onVisible = (...a) => window.Spark.onVisible(...a);
  var onScroll = (...a) => window.Spark.onScroll(...a);
  var onLoop = (...a) => window.Spark.onLoop(...a);
  var spark_core_default = window.Spark;

  // src/ui/_shine.js
  var yes = false;
  var shineWidgets = () => {
    if (yes || typeof document === "undefined" || !document.body) return yes;
    const p = document.createElement("div");
    p.className = "calendar";
    p.style.visibility = "hidden";
    document.body.appendChild(p);
    yes = getComputedStyle(p).display === "inline-block";
    p.remove();
    return yes;
  };

  // src/ui/calendar.js
  var pad = (n) => String(n).padStart(2, "0");
  var key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  var parse = (v) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  var addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  function parseICS(text) {
    const lines = String(text).replace(/\r?\n[ \t]/g, "").split(/\r?\n/), out = [];
    let ev = null;
    const day = (v, p) => {
      const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/.exec(v);
      if (!m) return null;
      if (m[7]) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
      return new Date(+m[1], +m[2] - 1, +m[3]);
    };
    for (const l of lines) {
      if (l === "BEGIN:VEVENT") ev = {};
      else if (l === "END:VEVENT") {
        if (ev && ev.s) {
          const s = ev.s, allDay = ev.allDay, e = ev.e ? allDay ? addDays(ev.e, -1) : ev.e : s;
          out.push({ date: key(s), end: key(e < s ? s : e), title: ev.title || "" });
        }
        ev = null;
      } else if (ev) {
        const i = l.indexOf(":");
        if (i < 0) continue;
        const name = l.slice(0, i).split(";")[0], val = l.slice(i + 1);
        if (name === "SUMMARY") ev.title = val.replace(/\\([,;nN\\])/g, (_, c) => c === "n" || c === "N" ? " " : c);
        else if (name === "DTSTART") {
          ev.s = day(val);
          ev.allDay = !/T/.test(val);
        } else if (name === "DTEND") ev.e = day(val);
      }
    }
    return out;
  }
  var calendar_default = {
    name: "calendar",
    selector: ".spark-calendar",
    defaults: { events: "", range: false, picker: true, firstDay: 0, locale: "", month: "", value: "", min: "", max: "", name: "", label: "Calendar" },
    init(el, o) {
      const saved = el.innerHTML, offs = [], sh = shineWidgets(), cls0 = el.getAttribute("class"), label0 = el.getAttribute("aria-label");
      const c = (shine, own) => sh ? shine : own;
      el.classList.add(...sh ? ["calendar"] : ["spark-calendar--own"]);
      const jsonTag = el.querySelector(':scope > script[type="application/json"]');
      let dead = false, events = [], sel = [null, null], view, focus;
      let loc = o.locale.replace(/_/g, "-") || void 0;
      try {
        new Intl.DateTimeFormat(loc);
      } catch (e) {
        console.warn("[spark] calendar: unknown locale", o.locale);
        loc = void 0;
      }
      const mn = parse(o.min), mx = parse(o.max), fd = (Math.round(o.firstDay) % 7 + 7) % 7;
      const [v0, v1] = String(o.value).split("/").map(parse);
      if (v0) sel = [v0, o.range ? v1 || null : null];
      const m0 = parse(o.month + "-01") || v0 || /* @__PURE__ */ new Date();
      view = new Date(m0.getFullYear(), m0.getMonth(), 1);
      focus = v0 || (view.getMonth() === (/* @__PURE__ */ new Date()).getMonth() && view.getFullYear() === (/* @__PURE__ */ new Date()).getFullYear() ? /* @__PURE__ */ new Date() : view);
      el.textContent = "";
      const head = document.createElement("div"), title = document.createElement("div"), grid = document.createElement("div"), list = document.createElement("ul");
      const mkBtn = (cls, txt, label) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = sh ? "btn btn-ghost btn-icon btn-sm" : cls;
        b.textContent = txt;
        b.setAttribute("aria-label", label);
        return b;
      };
      const prev = mkBtn("spark-calendar__nav", "\u2039", phrase("Previous month")), nextB = mkBtn("spark-calendar__nav", "\u203A", phrase("Next month"));
      head.className = c("calendar-head", "spark-calendar__head");
      title.className = "spark-calendar__title";
      title.setAttribute("aria-live", "polite");
      grid.className = c("calendar-grid", "spark-calendar__grid");
      grid.setAttribute("role", "grid");
      list.className = "spark-calendar__events";
      head.append(prev, title, nextB);
      el.append(head, grid, list);
      el.setAttribute("aria-label", phrase(o.label));
      const input = o.name ? Object.assign(document.createElement("input"), { type: "hidden", name: o.name }) : null;
      const sync = () => {
        if (input) input.value = sel[0] ? key(sel[0]) + (sel[1] ? "/" + key(sel[1]) : "") : "";
      };
      if (input) {
        sync();
        el.append(input);
      }
      const fmtM = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }), fmtD = new Intl.DateTimeFormat(loc, { dateStyle: "full" });
      const wk = new Intl.DateTimeFormat(loc, { weekday: "short" }), wkL = new Intl.DateTimeFormat(loc, { weekday: "long" });
      const eventsOn = (k) => events.filter((e) => k >= e.date && k <= (e.end || e.date));
      const disabled = (d) => mn && d < mn || mx && d > mx;
      const same = (a, b) => a && b && key(a) === key(b);
      const render = () => {
        title.textContent = fmtM.format(view);
        grid.textContent = "";
        const hr = document.createElement("div");
        hr.setAttribute("role", "row");
        hr.className = "spark-calendar__row";
        if (sh) hr.style.display = "contents";
        for (let i = 0; i < 7; i++) {
          const d = new Date(2023, 0, 1 + (fd + i) % 7), c2 = document.createElement("div"), cc = (a, b) => sh ? a : b;
          c2.setAttribute("role", "columnheader");
          c2.className = cc("calendar-dow", "spark-calendar__dow");
          c2.textContent = wk.format(d);
          c2.setAttribute("aria-label", wkL.format(d));
          hr.append(c2);
        }
        grid.append(hr);
        const first = new Date(view.getFullYear(), view.getMonth(), 1), lead = (first.getDay() - fd + 7) % 7;
        const dim = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate(), weeks = Math.ceil((lead + dim) / 7);
        const fk = key(focus), inView = focus.getMonth() === view.getMonth() && focus.getFullYear() === view.getFullYear();
        const lo = sel[0] && sel[1] ? sel[0] < sel[1] ? sel[0] : sel[1] : sel[0], hi = sel[0] && sel[1] ? sel[0] < sel[1] ? sel[1] : sel[0] : sel[0];
        for (let w = 0; w < weeks; w++) {
          const row = document.createElement("div");
          row.setAttribute("role", "row");
          row.className = "spark-calendar__row";
          if (sh) row.style.display = "contents";
          for (let i = 0; i < 7; i++) {
            const d = addDays(first, w * 7 + i - lead), k = key(d), out = d.getMonth() !== view.getMonth();
            const cell = document.createElement("div");
            cell.setAttribute("role", "gridcell");
            if (sh) cell.style.display = "contents";
            const b = document.createElement("button");
            b.type = "button";
            b.className = sh ? "calendar-day" : "spark-calendar__day";
            b.dataset.date = k;
            b.textContent = d.getDate();
            b.tabIndex = k === fk && inView || !inView && !out && d.getDate() === 1 ? 0 : -1;
            const ev = eventsOn(k);
            b.setAttribute("aria-label", fmtD.format(d) + (ev.length ? ", " + phrase(ev.length > 1 ? "{0} events" : "{0} event", ev.length) : ""));
            if (out) b.classList.add(sh ? "outside" : "is-outside");
            if (same(d, /* @__PURE__ */ new Date())) b.setAttribute("aria-current", "date");
            if (disabled(d)) b.setAttribute("aria-disabled", "true");
            const picked = o.picker && lo && d >= lo && d <= hi;
            if (picked) {
              cell.setAttribute("aria-selected", "true");
              b.classList.add("is-selected");
              if (same(d, lo)) b.classList.add("is-start");
              if (same(d, hi)) b.classList.add("is-end");
              if (sh) {
                const ends = same(d, lo) || same(d, hi), span = !same(lo, hi);
                if (ends) b.setAttribute("aria-selected", "true");
                else b.classList.add("in-range");
                if (span && same(d, lo)) b.classList.add("range-start");
                if (span && same(d, hi)) b.classList.add("range-end");
              }
            }
            if (ev.length) {
              b.classList.add("has-events");
              const dots = document.createElement("span");
              dots.className = sh ? "calendar-dots" : "spark-calendar__dots";
              dots.setAttribute("aria-hidden", "true");
              ev.slice(0, 3).forEach((e) => {
                const dot = document.createElement("i");
                if (e.color && /^[\w#(),.% -]+$/.test(e.color)) dot.style.background = e.color;
                dots.append(dot);
              });
              b.append(dots);
            }
            cell.append(b);
            row.append(cell);
          }
          grid.append(row);
        }
        renderList();
      };
      const renderList = () => {
        list.textContent = "";
        const ref = sel[0] || focus, hi = sel[1] && sel[1] > ref ? sel[1] : ref;
        const shown = events.filter((e) => e.date <= key(hi) && (e.end || e.date) >= key(ref));
        const items = sel[0] ? shown : events.filter((e) => {
          const a = parse(e.date), b = parse(e.end || e.date);
          return a < new Date(view.getFullYear(), view.getMonth() + 1, 1) && b >= view;
        });
        items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 50).forEach((e) => {
          const li = document.createElement("li"), t = document.createElement("time"), s = document.createElement("span");
          t.dateTime = e.date;
          t.textContent = e.end && e.end !== e.date ? `${e.date} \u2013 ${e.end}` : e.date;
          s.textContent = e.title;
          li.append(t, " ", s);
          list.append(li);
        });
        list.hidden = !list.children.length;
      };
      const go = (d, keep) => {
        focus = d;
        if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) view = new Date(d.getFullYear(), d.getMonth(), 1);
        render();
        if (keep) {
          const b = grid.querySelector(`[data-date="${key(d)}"]`);
          if (b) b.focus();
        }
      };
      const pick = (d) => {
        if (!o.picker || disabled(d)) return;
        if (o.range) {
          if (!sel[0] || sel[1]) sel = [d, null];
          else sel = d < sel[0] ? [d, sel[0]] : [sel[0], d];
        } else sel = [d, null];
        const done = !o.range || !!sel[1];
        sync();
        focus = d;
        render();
        const b = grid.querySelector(`[data-date="${key(d)}"]`);
        if (b) b.focus();
        if (done) {
          const a = sel[0], z = sel[1];
          el.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { value: key(a), end: z ? key(z) : "", events: events.filter((e) => e.date <= key(z || a) && (e.end || e.date) >= key(a)) } }));
        }
      };
      offs.push(on(prev, "click", () => {
        view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
        focus = new Date(view);
        render();
      }));
      offs.push(on(nextB, "click", () => {
        view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
        focus = new Date(view);
        render();
      }));
      offs.push(on(grid, "click", (e) => {
        const b = e.target.closest("[data-date]");
        if (b) pick(parse(b.dataset.date));
      }));
      offs.push(on(grid, "keydown", (e) => {
        const b = e.target.closest("[data-date]");
        if (!b) return;
        const d = parse(b.dataset.date), k = e.key;
        const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[k];
        if (mv) go(addDays(d, mv), true);
        else if (k === "Home") go(addDays(d, -((d.getDay() - fd + 7) % 7)), true);
        else if (k === "End") go(addDays(d, 6 - (d.getDay() - fd + 7) % 7), true);
        else if (k === "PageUp" || k === "PageDown") {
          const n = k === "PageUp" ? -1 : 1, t = new Date(d.getFullYear(), d.getMonth() + n + (e.shiftKey ? 11 * n : 0), 1);
          t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
          go(t, true);
        } else return;
        e.preventDefault();
      }));
      const setEvents = (raw) => {
        let a = raw;
        if (typeof a === "string") a = a.trim()[0] === "[" || a.trim()[0] === "{" ? JSON.parse(a) : parseICS(a);
        if (a && !Array.isArray(a)) a = a.events;
        events = (Array.isArray(a) ? a : []).filter((e) => e && parse(e.date)).map((e) => ({ date: String(e.date).slice(0, 10), end: e.end ? String(e.end).slice(0, 10) : "", title: String(e.title || e.name || ""), color: e.color }));
        if (!dead) render();
      };
      offs.push(on(el, "spark:data", (e) => {
        try {
          setEvents(e.detail);
        } catch (err) {
          console.warn("[spark] calendar data", err);
        }
      }));
      const src = (o.events || "").trim();
      try {
        if (!src && jsonTag) setEvents(jsonTag.textContent);
        else if (src && /^(\[|\{|BEGIN:VCALENDAR)/.test(src)) setEvents(src);
        else if (src) fetch(src).then((r) => r.text()).then((t) => {
          if (!dead) setEvents(t);
        }).catch((err) => console.warn("[spark] calendar events", err));
      } catch (err) {
        console.warn("[spark] calendar events", err);
      }
      render();
      return () => {
        dead = true;
        offs.forEach((f) => f());
        el.innerHTML = saved;
        label0 === null ? el.removeAttribute("aria-label") : el.setAttribute("aria-label", label0);
        cls0 === null ? el.removeAttribute("class") : el.setAttribute("class", cls0);
      };
    }
  };

  // src/features/_dom.js
  var setAttr = (el, k, v) => {
    const old = el.getAttribute(k);
    el.setAttribute(k, v);
    return () => old === null ? el.removeAttribute(k) : el.setAttribute(k, old);
  };

  // src/ui/combobox.js
  var uid = 0;
  var plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  var make = (tag, cls, attrs) => {
    const n = document.createElement(tag);
    if (cls) n.className = "spark-combobox__" + cls;
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  var combobox_default = {
    name: "combobox",
    selector: "select.spark-combobox",
    defaults: { placeholder: "", empty: "No matches", limit: 200, clear: true },
    init(el, o) {
      const id = "spark-cb" + ++uid, multi = el.multiple, undo = [], offs = [];
      const box = make("div", "box"), input = make("input", "input", { type: "text", role: "combobox", autocomplete: "off", autocapitalize: "none", spellcheck: "false", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": id });
      const list = make("div", "list", { id, role: "listbox", tabindex: "-1" }), live = make("div", "live", { role: "status" }), x = make("button", "clear", { type: "button", tabindex: "-1", "aria-label": phrase("Clear") });
      x.textContent = "\xD7";
      if (multi) list.setAttribute("aria-multiselectable", "true");
      const canPop = "popover" in list;
      if (canPop) list.setAttribute("popover", "manual");
      else list.hidden = true;
      box.append(input, x, live, list);
      const labels = [...el.labels || []], around = labels.find((l) => l.contains(el));
      if (around) {
        const c = around.cloneNode(true);
        c.querySelectorAll("select").forEach((n) => n.remove());
        [input, list].forEach((n) => n.setAttribute("aria-label", c.textContent.trim().replace(/\s+/g, " ")));
      } else {
        const ids = labels.map((l, i) => {
          if (!l.id) {
            l.id = `${id}-l${i}`;
            undo.push(() => l.removeAttribute("id"));
          }
          return l.id;
        }).join(" ") || el.getAttribute("aria-labelledby") || "";
        [input, list].forEach((n) => ids ? n.setAttribute("aria-labelledby", ids) : n.setAttribute("aria-label", el.getAttribute("aria-label") || phrase("Choose")));
      }
      if (el.getAttribute("aria-describedby")) input.setAttribute("aria-describedby", el.getAttribute("aria-describedby"));
      undo.push(setAttr(el, "tabindex", "-1"), setAttr(el, "aria-hidden", "true"));
      el.classList.add("spark-combobox--on");
      el.after(box);
      const opts = () => [...el.options].filter((p) => !p.hidden);
      const isBlank = (p) => p.value === "";
      const text = (p) => (p.label || p.text).trim();
      const picked = () => opts().filter((p) => p.selected && !isBlank(p));
      let open = false, shown = [], active = -1, typed = false, stopPlace = null;
      const sync = () => {
        const now = picked(), blank = opts().find(isBlank), hint = o.placeholder || blank && text(blank) || (multi ? phrase("Search\u2026") : "");
        box.querySelectorAll(".spark-combobox__tag").forEach((n) => n.remove());
        if (multi) now.forEach((p) => {
          const t = make("span", "tag"), b = make("button", "x", { type: "button", tabindex: "-1", "aria-label": phrase("Remove {0}", text(p)) });
          t.append(text(p));
          b.textContent = "\xD7";
          b.disabled = el.disabled;
          b.addEventListener("click", (e) => {
            e.stopPropagation();
            pick(p);
            input.focus();
          });
          t.append(b);
          input.before(t);
        });
        if (!typed) input.value = multi ? "" : now[0] ? text(now[0]) : "";
        input.placeholder = multi && now.length ? "" : hint;
        input.disabled = el.disabled;
        if (el.required) input.setAttribute("aria-required", "true");
        const bad = el.getAttribute("aria-invalid");
        if (bad) input.setAttribute("aria-invalid", bad);
        else input.removeAttribute("aria-invalid");
        box.classList.toggle("is-disabled", el.disabled);
        box.classList.toggle("is-invalid", el.classList.contains("is-invalid") || bad === "true");
        box.classList.toggle("has-clear", !(x.hidden = !o.clear || el.disabled || !now.length || !multi && !blank));
      };
      const paint = () => {
        const q = typed ? plain(input.value.trim()) : "", hits = opts().filter((p) => !isBlank(p) && (!q || plain(text(p)).includes(q)));
        list.textContent = "";
        shown = hits.slice(0, o.limit);
        let group = null, into = list;
        shown.forEach((p, i) => {
          const g = p.parentElement.tagName === "OPTGROUP" ? p.parentElement : null;
          if (g !== group) {
            group = g;
            into = list;
            if (g) {
              into = make("div", "group", { role: "group", "aria-label": g.label });
              const h = make("div", "heading", { "aria-hidden": "true" });
              h.textContent = g.label;
              into.append(h);
              list.append(into);
            }
          }
          const n = make("div", "option", { role: "option", id: `${id}-${i}`, "aria-selected": String(p.selected) }), t = text(p);
          if (p.disabled || g && g.disabled) n.setAttribute("aria-disabled", "true");
          const at = q ? plain(t).indexOf(q) : -1;
          if (at >= 0 && plain(t).length === t.length) {
            const m = document.createElement("mark");
            m.textContent = t.slice(at, at + q.length);
            n.append(t.slice(0, at), m, t.slice(at + q.length));
          } else n.textContent = t;
          n.dataset.i = i;
          into.append(n);
        });
        if (!hits.length || hits.length > shown.length) {
          const n = make("div", "none");
          n.textContent = hits.length ? phrase("{0} more, keep typing to find them", hits.length - shown.length) : phrase(o.empty);
          list.append(n);
        }
        if (typed) live.textContent = hits.length ? phrase(hits.length === 1 ? "{0} match" : "{0} matches", hits.length) : phrase(o.empty);
        mark(typed ? shown.findIndex(ok) : shown.findIndex((p) => p.selected));
      };
      const ok = (p) => p && !p.disabled && !(p.parentElement.tagName === "OPTGROUP" && p.parentElement.disabled);
      const mark = (i) => {
        const was = list.querySelector(".is-active");
        if (was) was.classList.remove("is-active");
        active = i;
        const n = i >= 0 && list.querySelector(`[data-i="${i}"]`);
        if (!n) {
          input.removeAttribute("aria-activedescendant");
          return;
        }
        n.classList.add("is-active");
        input.setAttribute("aria-activedescendant", n.id);
        if (n.offsetTop < list.scrollTop + 30) list.scrollTop = n.offsetTop - 30;
        else if (n.offsetTop + n.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = n.offsetTop + n.offsetHeight - list.clientHeight + 4;
      };
      const move = (d) => {
        let i = active;
        for (let k = 0; k < shown.length; k++) {
          i = (i + d + shown.length) % shown.length;
          if (ok(shown[i])) return mark(i);
        }
      };
      const place = () => {
        const r = box.getBoundingClientRect(), vh = innerHeight, under = vh - r.bottom - 12, over = r.top - 12, up = under < Math.min(240, list.scrollHeight) && over > under;
        return () => {
          Object.assign(list.style, { left: Math.max(4, Math.min(r.left, document.documentElement.clientWidth - r.width - 4)) + "px", width: r.width + "px", maxHeight: Math.max(96, Math.min(320, up ? over : under)) + "px", top: up ? "auto" : r.bottom + 4 + "px", bottom: up ? vh - r.top + 4 + "px" : "auto" });
        };
      };
      const show = () => {
        if (open || el.disabled) return;
        open = true;
        box.classList.add("is-open");
        input.setAttribute("aria-expanded", "true");
        if (canPop) list.showPopover();
        else list.hidden = false;
        paint();
        stopPlace = onScroll(place);
      };
      const hide = () => {
        if (!open) return;
        open = false;
        box.classList.remove("is-open");
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
        if (canPop) list.hidePopover();
        else list.hidden = true;
        stopPlace();
        live.textContent = "";
      };
      const tell = () => {
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const pick = (p) => {
        if (!ok(p)) return;
        const was = p.selected;
        p.selected = multi ? !was : true;
        typed = false;
        sync();
        if (multi) {
          if (open) {
            const i = active, top = list.scrollTop;
            paint();
            mark(Math.min(i, shown.length - 1));
            list.scrollTop = top;
            onScrollNow();
          }
        } else {
          hide();
          if (document.activeElement === input) input.select();
        }
        if (multi || !was) tell();
      };
      const onScrollNow = () => place()();
      const clear = () => {
        opts().forEach((p) => {
          p.selected = !multi && isBlank(p);
        });
        typed = false;
        sync();
        if (open) paint();
        tell();
      };
      offs.push(
        on(box, "mousedown", (e) => {
          if (e.target !== input) e.preventDefault();
          else if (!multi && document.activeElement !== input) {
            e.preventDefault();
            input.focus();
          }
        }),
        on(box, "click", (e) => {
          const n = e.target.closest(".spark-combobox__option");
          if (n) return pick(shown[+n.dataset.i]);
          if (list.contains(e.target) || x.contains(e.target)) return;
          input.focus();
          if (open && e.target !== input) hide();
          else show();
        }),
        on(x, "click", () => {
          clear();
          input.focus();
        }),
        on(list, "pointermove", (e) => {
          const n = e.target.closest(".spark-combobox__option");
          if (n && +n.dataset.i !== active && ok(shown[+n.dataset.i])) {
            const top = list.scrollTop;
            mark(+n.dataset.i);
            list.scrollTop = top;
          }
        }),
        on(input, "input", () => {
          typed = true;
          if (open) paint();
          else show();
        }),
        on(input, "focus", () => {
          sync();
          if (!multi) input.select();
        }),
        on(input, "blur", () => {
          typed = false;
          hide();
          sync();
        }),
        // text that is not a choice is dropped
        on(input, "keydown", (e) => {
          const k = e.key;
          if (e.isComposing) return;
          if (k === "ArrowDown" || k === "ArrowUp") {
            if (!open) show();
            else move(k === "ArrowDown" ? 1 : -1);
            if (open && active < 0) move(1);
          } else if ((k === "PageDown" || k === "PageUp") && open) for (let i = 0; i < 8; i++) {
            if (k === "PageDown" ? active >= shown.length - 1 : active <= 0) break;
            move(k === "PageDown" ? 1 : -1);
          }
          else if (k === "Enter" && open) {
            if (active >= 0) pick(shown[active]);
          } else if (k === "Escape" && (open || typed)) {
            typed = false;
            hide();
            sync();
            e.stopPropagation();
          } else if (k === "Backspace" && multi && !input.value) {
            const p = picked().pop();
            if (p) pick(p);
            return;
          } else return;
          e.preventDefault();
        }),
        on(el, "focus", () => input.focus()),
        // from its label, or from the browser when a required field is empty
        on(el, "change", () => {
          if (!typed) sync();
        }),
        on(el, "invalid", () => box.classList.add("is-invalid")),
        on(document, "reset", (e) => {
          if (e.target === el.form) setTimeout(() => {
            typed = false;
            sync();
          });
        })
      );
      const mo = new MutationObserver(() => {
        sync();
        if (open) paint();
      });
      mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "required", "label", "aria-invalid", "hidden"] });
      sync();
      return () => {
        hide();
        mo.disconnect();
        offs.forEach((f) => f());
        undo.forEach((f) => f());
        box.remove();
        el.classList.remove("spark-combobox--on");
      };
    }
  };

  // src/ui/lottie.js
  var LIB = "https://cdn.jsdelivr.net/npm/@lottiefiles/dotlottie-web@0.84.0/+esm";
  var libP = null;
  var libUrl = () => {
    const u = get("config", "lottie-url") || typeof window !== "undefined" && window.SparkConfig && window.SparkConfig.lottieUrl;
    return typeof u === "string" && u ? u : LIB;
  };
  var safeSrc = (s) => {
    try {
      const u = new URL(s, location.href);
      return /^https?:$/.test(u.protocol);
    } catch (e) {
      return false;
    }
  };
  var loadLib = () => libP || (libP = (async () => {
    const url = libUrl();
    if (window.DotLottie) return window.DotLottie;
    const custom = get("lottie-lib", "default");
    const mod = custom ? await custom() : await import(
      /* @vite-ignore */
      url
    );
    return mod.DotLottie || mod.default && mod.default.DotLottie || mod.default;
  })().catch((e) => {
    libP = null;
    throw e;
  }));
  var lottie_default = {
    name: "lottie",
    selector: ".spark-lottie",
    lazy: true,
    defaults: { src: "", autoplay: true, loop: true, speed: 1, trigger: "auto", still: 0, label: "" },
    init(el, o) {
      if (!o.src || !safeSrc(o.src)) return;
      const canvas = document.createElement("canvas");
      canvas.className = "spark-lottie__canvas";
      el.append(canvas);
      const a0 = ["role", "aria-label"].map((a) => [a, el.getAttribute(a)]);
      if (o.label) {
        el.setAttribute("role", "img");
        el.setAttribute("aria-label", o.label);
      } else canvas.setAttribute("aria-hidden", "true");
      const offs = [];
      let dead = false, player = null, ready = false, inView = true;
      const reduced = !motionOK(), trig = ["auto", "visible", "hover", "click", "scroll"].includes(o.trigger) ? o.trigger : "auto";
      const total = () => Math.max(1, player.totalFrames || 1);
      const start = () => {
        if (dead || !ready) return;
        const still = Math.min(1, Math.max(0, o.still));
        if (reduced) {
          player.setFrame(Math.round(still * (total() - 1)));
          return;
        }
        if (trig === "auto") {
          if (o.autoplay) player.play();
          else player.setFrame(Math.round(still * (total() - 1)));
        } else if (trig === "visible") {
          offs.push(onLoop(el, (v) => {
            inView = v;
            if (v) player.play();
            else player.pause();
          }, "0px", 0.25));
        } else if (trig === "hover") {
          player.setFrame(Math.round(still * (total() - 1)));
          offs.push(on(el, "pointerenter", () => player.play()), on(el, "pointerleave", () => player.pause()));
        } else if (trig === "click") {
          player.setFrame(Math.round(still * (total() - 1)));
          offs.push(on(el, "click", () => {
            if (player.isPlaying) player.pause();
            else player.play();
          }));
        } else if (trig === "scroll") {
          offs.push(onScroll((y, h) => {
            const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (h - r.top) / (h + r.height)));
            return () => player.setFrame(p * (total() - 1));
          }));
        }
      };
      loadLib().then((DotLottie) => {
        if (dead) return;
        player = new DotLottie({ canvas, src: o.src, autoplay: false, loop: o.loop && !reduced, speed: o.speed, renderConfig: { autoResize: true } });
        const done = () => {
          if (dead || ready) return;
          ready = true;
          el.classList.add("is-ready");
          el.dispatchEvent(new CustomEvent("spark:ready", { bubbles: true }));
          start();
        };
        player.addEventListener("load", done);
        player.addEventListener("loadError", () => {
          if (!dead) el.classList.add("is-error");
        });
        player.addEventListener("complete", () => el.dispatchEvent(new CustomEvent("spark:done", { bubbles: true })));
      }).catch((e) => {
        if (!dead) {
          el.classList.add("is-error");
          console.warn("[spark] lottie player failed to load", e);
        }
      });
      return () => {
        dead = true;
        offs.forEach((f) => f());
        try {
          player && player.destroy();
        } catch (e) {
        }
        canvas.remove();
        el.classList.remove("is-ready", "is-error");
        a0.forEach(([a, v]) => v === null ? el.removeAttribute(a) : el.setAttribute(a, v));
      };
    }
  };

  // src/ui/rating.js
  var uid2 = 0;
  var rating_default = {
    name: "rating",
    selector: ".spark-rating",
    defaults: { value: -1, count: 5, half: false, readonly: true, name: "", label: "Rating" },
    init(el, o) {
      const label = phrase(o.label), text = (v) => phrase("{0} of {1}", v, count);
      const saved = el.innerHTML, attrs = ["role", "tabindex", "aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext", "aria-readonly"].map((a) => [a, el.getAttribute(a)]);
      const count = Math.max(1, Math.min(20, Math.round(o.count))), step = o.half ? 0.5 : 1;
      const clamp = (v) => Math.max(0, Math.min(count, Math.round(v / step) * step));
      let value = clamp(o.value >= 0 ? o.value : parseFloat(el.textContent) || 0), preview = null;
      const stars = [], offs = [];
      if (shineWidgets() && count === 5) {
        const cls0 = el.getAttribute("class"), style0 = el.getAttribute("style");
        el.textContent = "";
        el.setAttribute("aria-label", label);
        if (o.readonly) {
          el.classList.add("rating", "is-readonly");
          el.style.setProperty("--sh-rating", value);
          el.setAttribute("role", "img");
          el.setAttribute("aria-label", `${label}: ${text(value)}`);
        } else {
          const id = "spark-rt" + ++uid2, nm = o.name || id;
          el.classList.add("rating-input");
          if (o.half) el.classList.add("rating-half");
          el.setAttribute("role", "radiogroup");
          for (let k = 1; k <= 5 / step; k++) {
            const v = k * step, r = document.createElement("input"), l = document.createElement("label");
            r.type = "radio";
            r.name = nm;
            r.id = `${id}-${k}`;
            r.value = v;
            r.checked = v === value;
            l.htmlFor = r.id;
            l.textContent = v;
            l.title = text(v);
            el.append(r, l);
          }
          offs.push(on(el, "change", (e) => {
            if (e.target === el) return;
            e.stopPropagation();
            value = parseFloat(e.target.value);
            el.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { value } }));
          }));
        }
        return () => {
          offs.forEach((f) => f());
          el.innerHTML = saved;
          cls0 === null ? el.removeAttribute("class") : el.setAttribute("class", cls0);
          style0 === null ? el.removeAttribute("style") : el.setAttribute("style", style0);
          attrs.forEach(([a, v]) => v === null ? el.removeAttribute(a) : el.setAttribute(a, v));
        };
      }
      const input = o.name ? Object.assign(document.createElement("input"), { type: "hidden", name: o.name }) : null;
      el.textContent = "";
      for (let i = 0; i < count; i++) {
        const st = document.createElement("span");
        st.className = "spark-rating__star";
        st.setAttribute("aria-hidden", "true");
        st.textContent = "\u2605";
        el.append(st);
        stars.push(st);
      }
      if (input) el.append(input);
      const paint = (v) => stars.forEach((st, i) => st.style.setProperty("--spark-fill", Math.max(0, Math.min(1, v - i))));
      const set = (v, fire) => {
        v = clamp(v);
        const changed = v !== value;
        value = v;
        preview = null;
        paint(v);
        el.setAttribute("aria-valuenow", v);
        el.setAttribute("aria-valuetext", text(v));
        if (input) input.value = v;
        if (fire && changed) el.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { value: v } }));
      };
      el.classList.add("spark-rating--own");
      el.classList.toggle("is-readonly", o.readonly);
      el.setAttribute("aria-label", label);
      if (o.readonly) {
        el.setAttribute("role", "img");
        el.setAttribute("aria-label", `${label}: ${text(value)}`);
        paint(value);
        if (input) input.value = value;
      } else {
        el.setAttribute("role", "slider");
        el.tabIndex = 0;
        el.setAttribute("aria-valuemin", 0);
        el.setAttribute("aria-valuemax", count);
        set(value);
        const at = (e) => {
          const i = Math.max(0, Math.min(count - 1, stars.findIndex((s) => s.contains(e.target))));
          if (!stars.some((s) => s.contains(e.target))) return null;
          if (!o.half) return i + 1;
          const r = stars[i].getBoundingClientRect(), rtl = getComputedStyle(el).direction === "rtl";
          const left = rtl ? e.clientX > r.left + r.width / 2 : e.clientX < r.left + r.width / 2;
          return i + (left ? 0.5 : 1);
        };
        if (finePointer()) {
          offs.push(on(el, "pointermove", (e) => {
            const v = at(e);
            if (v != null && v !== preview) {
              preview = v;
              paint(v);
            }
          }));
          offs.push(on(el, "pointerleave", () => {
            preview = null;
            paint(value);
          }));
        }
        offs.push(on(el, "click", (e) => {
          const v = at(e);
          if (v != null) set(v === value ? 0 : v, true);
        }));
        offs.push(on(el, "keydown", (e) => {
          const k = e.key, d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[k];
          if (d != null) set(value + d, true);
          else if (k === "Home") set(0, true);
          else if (k === "End") set(count, true);
          else return;
          e.preventDefault();
        }));
      }
      return () => {
        offs.forEach((f) => f());
        el.innerHTML = saved;
        el.classList.remove("is-readonly", "spark-rating--own");
        attrs.forEach(([a, v]) => v === null ? el.removeAttribute(a) : el.setAttribute(a, v));
      };
    }
  };

  // src/ui/steps.js
  var uid3 = 0;
  var steps_default = {
    name: "steps",
    selector: ".spark-steps",
    defaults: { start: 0, hash: false, linear: true, native: true, validate: "", back: "Back", next: "Next", finish: "Finish", label: "Progress" },
    init(el, o) {
      const panels = [...el.children].filter((c) => c.classList.contains("spark-step"));
      if (!panels.length) return;
      const n = panels.length, key2 = el.id || "spark-steps-" + ++uid3, offs = [], sh = shineWidgets();
      const saved = panels.map((p) => [p.hidden, p.getAttribute("aria-labelledby"), p.getAttribute("role"), p.id]);
      const bits = [];
      const mk2 = (tag, cls, txt) => {
        const x = document.createElement(tag);
        x.className = cls;
        if (txt != null) x.textContent = txt;
        return x;
      };
      const list = mk2("ol", sh ? "stepper" : "spark-steps__list"), bar = mk2("div", "spark-steps__bar"), status = mk2("div", "spark-steps__status");
      const nav = mk2("div", "spark-steps__nav"), back = mk2("button", "btn btn-outline spark-steps__back", phrase(o.back)), next = mk2("button", "btn spark-steps__next", phrase(o.next));
      back.type = next.type = "button";
      status.setAttribute("aria-live", "polite");
      list.setAttribute("aria-label", phrase(o.label));
      bar.setAttribute("aria-hidden", "true");
      const items = panels.map((p, i) => {
        const li = mk2("li", sh ? "step" : "spark-steps__item"), b = mk2("button", sh ? "step-marker" : "spark-steps__btn"), t = mk2("span", sh ? "step-label" : "spark-steps__title", p.dataset.sparkTitle || phrase("Step {0}", i + 1));
        b.type = "button";
        if (sh) {
          b.textContent = i + 1;
          li.append(b, t);
        } else {
          b.append(mk2("span", "spark-steps__num", i + 1), " ", t);
          li.append(b);
        }
        list.append(li);
        if (!p.id) {
          p.id = `${key2}-panel-${i + 1}`;
          bits.push(p);
        }
        p.setAttribute("role", "group");
        b.id = `${key2}-tab-${i + 1}`;
        p.setAttribute("aria-labelledby", b.id);
        b.setAttribute("aria-label", `${phrase("Step {0}", i + 1)} ${t.textContent}`);
        offs.push(on(b, "click", () => go(i, true)));
        return { li, b, p, t };
      });
      nav.append(back, next);
      el.prepend(list);
      el.prepend(bar);
      el.append(status, nav);
      el.classList.add("spark-steps--on");
      let cur = -1, doneAll = false;
      const valid = (i) => {
        const p = panels[i];
        if (o.native) {
          const bad = [...p.querySelectorAll("input,select,textarea")].find((f) => !f.disabled && f.willValidate && !f.checkValidity());
          if (bad) {
            bad.reportValidity();
            return false;
          }
        }
        const fn = o.validate && get("step-validate", o.validate);
        if (typeof fn === "function") {
          try {
            if (fn(p, i) === false) return false;
          } catch (e) {
            console.warn("[spark] steps validate", e);
          }
        }
        return p.dispatchEvent(new CustomEvent("spark:validate", { bubbles: true, cancelable: true, detail: { index: i } }));
      };
      function show(i, quiet) {
        const prevI = cur;
        cur = i;
        items.forEach((it, k) => {
          it.p.hidden = k !== i;
          const d = k < i || doneAll, cur2 = sh ? it.li : it.b;
          it.li.classList.toggle("is-active", k === i);
          it.li.classList.toggle("is-done", d);
          it.li.classList.toggle("done", sh && d);
          if (k === i) cur2.setAttribute("aria-current", "step");
          else cur2.removeAttribute("aria-current");
          it.b.disabled = o.linear && k > i && !(k < reached + 1);
        });
        el.style.setProperty("--spark-steps-progress", n > 1 ? i / (n - 1) : 1);
        el.setAttribute("data-spark-step", i);
        back.disabled = i === 0;
        next.textContent = phrase(i === n - 1 ? o.finish : o.next);
        next.classList.toggle("is-last", i === n - 1);
        status.textContent = `${phrase("Step {0} of {1}", i + 1, n)}: ${items[i].t.textContent}`;
        if (o.hash && !quiet) {
          const h = `#${key2}=${i + 1}`;
          if (location.hash !== h) history.replaceState(null, "", h);
        }
        if (!quiet || prevI < 0) el.dispatchEvent(new CustomEvent("spark:step", { bubbles: true, detail: { index: i, count: n, previous: prevI } }));
      }
      let reached = 0;
      function go(i, userNav) {
        i = Math.max(0, Math.min(n - 1, i));
        if (i === cur) return;
        if (i > cur) {
          if (o.linear && userNav && i > reached) return;
          for (let k = cur; k < i; k++) if (!valid(k)) return;
        }
        reached = Math.max(reached, i);
        show(i);
        const focus = panels[i].querySelector("[autofocus],input,select,textarea,button,a[href]");
        if (userNav !== "quiet" && focus) try {
          focus.focus({ preventScroll: true });
        } catch (e) {
        }
      }
      offs.push(on(back, "click", () => go(cur - 1)));
      offs.push(on(next, "click", () => {
        if (cur < n - 1) return go(cur + 1);
        if (!valid(cur)) return;
        doneAll = true;
        items.forEach((it) => {
          it.li.classList.add("is-done");
          if (sh) it.li.classList.add("done");
        });
        el.classList.add("is-done");
        el.dispatchEvent(new CustomEvent("spark:done", { bubbles: true }));
      }));
      offs.push(on(el, "keydown", (e) => {
        const f = e.target;
        if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || cur >= n - 1 || f.tagName !== "INPUT" || /^(button|submit|reset|image|file)$/.test(f.type) || !panels[cur].contains(f)) return;
        e.preventDefault();
        go(cur + 1);
      }));
      offs.push(on(el, "spark:goto", (e) => {
        const i = Math.round(e.detail && e.detail.index);
        if (Number.isFinite(i)) {
          reached = Math.max(reached, i);
          go(i, "quiet");
        }
      }));
      const fromHash = () => {
        const m = new RegExp(`[#&]${key2.replace(/[^\w-]/g, "")}=(\\d+)`).exec(location.hash);
        return m ? +m[1] - 1 : null;
      };
      if (o.hash) offs.push(on(window, "hashchange", () => {
        const i = fromHash();
        if (i != null && i >= 0 && i < n && i !== cur) {
          reached = Math.max(reached, i);
          show(i, true);
        }
      }));
      const h0 = o.hash ? fromHash() : null, s0 = Math.max(0, Math.min(n - 1, Math.round(h0 != null ? h0 : o.start)));
      reached = s0;
      show(s0, true);
      return () => {
        offs.forEach((f) => f());
        [list, bar, status, nav].forEach((x) => x.remove());
        panels.forEach((p, i) => {
          p.hidden = saved[i][0];
          [["aria-labelledby", saved[i][1]], ["role", saved[i][2]]].forEach(([a, v]) => v === null ? p.removeAttribute(a) : p.setAttribute(a, v));
          if (bits.includes(p)) p.removeAttribute("id");
        });
        el.classList.remove("spark-steps--on", "is-done");
        el.style.removeProperty("--spark-steps-progress");
        el.removeAttribute("data-spark-step");
      };
    }
  };

  // src/ui/table.js
  var num = (v) => {
    const t = String(v).replace(/[\s,$£€%]/g, "");
    return t !== "" && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN;
  };
  var mk = (tag, cls, txt) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  var csvCell = (v) => {
    let t = String(v);
    if (/^[=+\-@\t\r]/.test(t) && Number.isNaN(num(t))) t = "'" + t;
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  function normalise(d) {
    if (typeof d === "string") d = parseCSV(d);
    if (d && !Array.isArray(d) && typeof d === "object") {
      const cols = d.columns || (d.rows && d.rows[0] && !Array.isArray(d.rows[0]) ? Object.keys(d.rows[0]) : null);
      return normalise(cols ? [cols, ...(d.rows || []).map((r) => Array.isArray(r) ? r : cols.map((c) => r[c]))] : d.rows || []);
    }
    if (!Array.isArray(d) || !d.length) return { columns: [], rows: [] };
    if (!Array.isArray(d[0]) && typeof d[0] === "object") {
      const columns = [...new Set(d.flatMap((r) => Object.keys(r)))];
      return { columns, rows: d.map((r) => columns.map((c) => r[c] == null ? "" : String(r[c]))) };
    }
    return { columns: d[0].map(String), rows: d.slice(1).map((r) => r.map((c) => c == null ? "" : String(c))) };
  }
  var table_default = {
    name: "table",
    selector: ".spark-table",
    defaults: {
      data: "",
      sort: true,
      search: false,
      filters: false,
      pageSize: 0,
      sticky: false,
      height: "",
      columns: false,
      select: false,
      stack: false,
      csv: false,
      filename: "table",
      empty: "No results",
      placeholder: "Search\u2026"
    },
    init(el, o) {
      const table = el.tagName === "TABLE" ? el : el.querySelector("table");
      if (!table) return;
      const parent = table.parentNode;
      const kids = [...table.childNodes], bodies = [...table.tBodies].map((b) => [b, [...b.childNodes]]), undo = [], quiet = (e) => e.stopPropagation();
      const keep = (n, a) => {
        const v = n.getAttribute(a);
        undo.push(() => v === null ? n.removeAttribute(a) : n.setAttribute(a, v));
      };
      const restore = () => {
        undo.splice(0).reverse().forEach((f) => f());
        table.replaceChildren(...kids);
        bodies.forEach(([b, n]) => b.replaceChildren(...n));
      };
      const sh = shineWidgets();
      const cls0 = table.className, bar = mk("div", sh ? "dt-toolbar" : "spark-table__bar"), pager = mk("div", sh ? "dt-pagebar" : "spark-table__pager");
      const mark = (tr, on_) => {
        tr.classList.toggle("is-selected", on_);
        if (sh) tr.setAttribute("aria-selected", String(on_));
      };
      const live = mk("span", "spark-table__live");
      live.setAttribute("aria-live", "polite");
      const offs = [];
      let dead = false, rows = [], cols = [], wrap = null, order = [], view = [], page = 0;
      let sortCol = -1, sortDir = 1, query = "", hiddenCols = /* @__PURE__ */ new Set(), selected = /* @__PURE__ */ new Set();
      const colF = [];
      const fromMarkup = () => {
        const ths = [...table.querySelectorAll("thead tr:first-child > *")];
        cols = ths.map((th) => th.textContent.trim());
        rows = [...table.querySelectorAll(":scope > tbody > tr")].map((tr) => {
          const tds = [...tr.children];
          while (tds.length < cols.length) tds.push(null);
          const cells = tds.map((td) => td ? td.textContent.trim() : "");
          return { tr, cells, vals: tds.map((td, i) => {
            var _a;
            return (_a = td && td.dataset.sparkValue) != null ? _a : cells[i];
          }) };
        });
        if (!cols.length && rows[0]) cols = rows[0].cells.map((_, i) => phrase("Column {0}", i + 1));
      };
      const fromData = (d) => {
        const n = normalise(d);
        cols = n.columns;
        rows = n.rows.map((r) => ({ cells: cols.map((_, i) => {
          var _a;
          return (_a = r[i]) != null ? _a : "";
        }), vals: cols.map((_, i) => {
          var _a;
          return (_a = r[i]) != null ? _a : "";
        }) }));
        table.textContent = "";
        const th = table.createTHead().insertRow();
        cols.forEach((c) => th.appendChild(mk("th", "", c)).setAttribute("scope", "col"));
        const tb = table.createTBody();
        rows.forEach((r) => {
          r.tr = tb.insertRow();
          r.cells.forEach((c) => r.tr.insertCell().textContent = c);
        });
      };
      const pass = (r) => {
        if (query && !r.cells.some((c, i) => !hiddenCols.has(i) && c.toLowerCase().includes(query))) return false;
        return colF.every((f, i) => !f || r.cells[i].toLowerCase().includes(f));
      };
      const cmp = (a, b) => {
        const x = a.vals[sortCol], y = b.vals[sortCol], nx = num(x), ny = num(y);
        return (Number.isNaN(nx) || Number.isNaN(ny) ? String(x).localeCompare(String(y), void 0, { numeric: true, sensitivity: "base" }) : nx - ny) * sortDir;
      };
      const selectedRows = () => rows.filter((r) => selected.has(r)).map((r) => r.cells);
      const fire = () => el.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { selected: selectedRows(), count: selected.size } }));
      const tbody = () => table.tBodies[0] || table.createTBody();
      let empty = null, all = null, colsKept = false;
      function render(announce) {
        view = rows.filter(pass);
        if (sortCol >= 0) view = view.map((r, i) => [r, i]).sort((a, b) => cmp(a[0], b[0]) || a[1] - b[1]).map((x) => x[0]);
        const size3 = o.pageSize > 0 ? Math.max(1, Math.floor(o.pageSize)) : view.length || 1, pages = Math.max(1, Math.ceil(view.length / size3));
        page = Math.min(page, pages - 1);
        const shown = view.slice(page * size3, page * size3 + size3);
        const tb = tbody();
        tb.replaceChildren(...shown.map((r) => r.tr));
        if (empty) {
          empty.remove();
          empty = null;
        }
        if (!shown.length) {
          empty = mk("tr", "spark-table__empty");
          const td = mk("td", "", sh ? null : phrase(o.empty));
          td.colSpan = Math.max(1, cols.length + (o.select ? 1 : 0));
          if (sh) td.append(mk("div", "dt-empty", phrase(o.empty)));
          empty.append(td);
          tb.append(empty);
        }
        table.querySelectorAll("thead tr:first-child th[aria-sort]").forEach((th) => th.setAttribute("aria-sort", "none"));
        if (sortCol >= 0) {
          const th = headCell(sortCol);
          if (th) th.setAttribute("aria-sort", sortDir > 0 ? "ascending" : "descending");
        }
        if (all) {
          all.checked = !!shown.length && shown.every((r) => selected.has(r));
          all.indeterminate = !all.checked && shown.some((r) => selected.has(r));
        }
        if (o.pageSize > 0) {
          pager.hidden = pages < 2;
          pager.querySelector(".dt-info, .spark-table__info").textContent = view.length ? phrase("{0}\u2013{1} of {2}", page * size3 + 1, page * size3 + shown.length, view.length) : phrase("{0} of {1}", 0, 0);
          pager.querySelector('[data-p="prev"]').disabled = page <= 0;
          pager.querySelector('[data-p="next"]').disabled = page >= pages - 1;
        }
        if (announce) live.textContent = phrase(view.length === 1 ? "{0} row" : "{0} rows", view.length);
      }
      const headCell = (i) => table.querySelector(`thead tr:first-child > :nth-child(${i + 1 + (o.select ? 1 : 0)})`);
      const prep = () => {
        const row0 = table.querySelector("thead tr:first-child");
        if (!row0) return;
        if (o.select) {
          const th = mk("th", "spark-table__sel");
          th.scope = "col";
          all = mk("input", "checkbox");
          all.type = "checkbox";
          all.setAttribute("aria-label", phrase("Select all rows"));
          th.append(all);
          row0.prepend(th);
          undo.push(() => th.remove());
          offs.push(on(all, "change", (e) => {
            quiet(e);
            const shown = [...tbody().children].map((tr) => rows.find((r) => r.tr === tr)).filter(Boolean);
            shown.forEach((r) => {
              all.checked ? selected.add(r) : selected.delete(r);
              r.box.checked = all.checked;
              mark(r.tr, all.checked);
            });
            render();
            fire();
          }));
        }
        rows.forEach((r) => {
          if (o.select) {
            const td = mk("td", "spark-table__sel"), b = mk("input", "checkbox");
            b.type = "checkbox";
            b.setAttribute("aria-label", phrase("Select row"));
            keep(r.tr, "class");
            keep(r.tr, "aria-selected");
            undo.push(() => td.remove());
            td.append(b);
            r.tr.prepend(td);
            r.box = b;
            offs.push(on(b, "change", (e) => {
              quiet(e);
              b.checked ? selected.add(r) : selected.delete(r);
              mark(r.tr, b.checked);
              render();
              fire();
            }));
          }
          if (o.stack) [...r.tr.children].forEach((td, i) => {
            const k = i - (o.select ? 1 : 0);
            if (k >= 0 && cols[k]) {
              keep(td, "data-label");
              td.dataset.label = cols[k];
            }
          });
        });
        cols.forEach((c, i) => {
          const th = headCell(i);
          if (!th || !o.sort) return;
          const b = mk("button", sh ? "" : "spark-table__sort");
          b.type = "button";
          keep(th, "aria-sort");
          th.setAttribute("aria-sort", "none");
          undo.push(() => b.replaceWith(...b.childNodes));
          while (th.firstChild) b.append(th.firstChild);
          th.append(b);
          offs.push(on(b, "click", () => {
            sortDir = sortCol === i ? -sortDir : 1;
            sortCol = i;
            render(true);
          }));
        });
        if (o.filters) {
          const fr = mk("tr", "spark-table__filters");
          if (o.select) fr.append(mk("th", ""));
          cols.forEach((c, i) => {
            const th = mk("th", ""), inp = mk("input", "input input-sm");
            inp.type = "search";
            inp.placeholder = phrase("Filter");
            inp.setAttribute("aria-label", phrase("Filter {0}", c));
            colF[i] = "";
            th.append(inp);
            fr.append(th);
            offs.push(on(inp, "change", quiet), on(inp, "input", () => {
              colF[i] = inp.value.trim().toLowerCase();
              page = 0;
              render(true);
            }));
          });
          row0.after(fr);
          undo.push(() => fr.remove());
        }
      };
      const buildBar = () => {
        if (o.search) {
          const inp = mk("input", sh ? "input input-sm dt-search" : "input input-sm spark-table__search");
          inp.type = "search";
          inp.placeholder = phrase(o.placeholder);
          inp.setAttribute("aria-label", phrase("Search table"));
          bar.append(inp);
          offs.push(on(inp, "change", quiet), on(inp, "input", () => {
            query = inp.value.trim().toLowerCase();
            page = 0;
            render(true);
          }));
        }
        if (o.columns && cols.length) {
          const d = mk("details", "spark-table__cols"), sm = mk("summary", "btn btn-sm btn-outline", phrase("Columns")), list = mk("div", "spark-table__colist");
          cols.forEach((c, i) => {
            const lab = mk("label", ""), cb = mk("input", "checkbox");
            cb.type = "checkbox";
            cb.checked = true;
            lab.append(cb, document.createTextNode(" " + c));
            list.append(lab);
            offs.push(on(cb, "change", (e) => {
              quiet(e);
              cb.checked ? hiddenCols.delete(i) : hiddenCols.add(i);
              if (hiddenCols.size >= cols.length) {
                hiddenCols.delete(i);
                cb.checked = true;
              }
              applyCols();
              render(true);
            }));
          });
          d.append(sm, list);
          bar.append(d);
          offs.push(on(d, "toggle", () => {
            list.style.left = "";
            const r = list.getBoundingClientRect(), over = r.right - document.documentElement.clientWidth + 8;
            if (d.open && over > 0) list.style.left = -Math.min(over, Math.max(0, r.left - 8)) + "px";
          }));
        }
        if (o.csv) {
          const b = mk("button", "btn btn-sm btn-outline spark-table__csv", phrase("Download CSV"));
          b.type = "button";
          bar.append(b);
          offs.push(on(b, "click", () => {
            const keep2 = cols.map((_, i) => i).filter((i) => !hiddenCols.has(i));
            const src = selected.size ? view.filter((r) => selected.has(r)) : view;
            const text = [keep2.map((i) => cols[i]), ...src.map((r) => keep2.map((i) => r.cells[i]))].map((r) => r.map(csvCell).join(",")).join("\r\n");
            const a = document.createElement("a"), url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
            a.href = url;
            a.download = (o.filename || "table").replace(/[^\w.-]+/g, "_") + ".csv";
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1e3);
          }));
        }
        if (o.pageSize > 0) {
          pager.append(mk("span", sh ? "dt-info" : "spark-table__info"));
          ["prev", "next"].forEach((k) => {
            const b = mk("button", "btn btn-sm btn-outline", phrase(k === "prev" ? "Previous" : "Next"));
            b.type = "button";
            b.dataset.p = k;
            pager.append(b);
            offs.push(on(b, "click", () => {
              page += k === "prev" ? -1 : 1;
              render(true);
            }));
          });
        }
      };
      const trs = () => [...table.querySelectorAll("thead tr"), ...rows.map((r) => r.tr)];
      const applyCols = () => {
        const off = o.select ? 1 : 0;
        if (!colsKept) {
          colsKept = true;
          trs().forEach((tr) => [...tr.children].forEach((c) => keep(c, "hidden")));
        }
        trs().forEach((tr) => {
          [...tr.children].forEach((c, i) => {
            c.hidden = i >= off && hiddenCols.has(i - off);
          });
        });
      };
      const start = (d) => {
        if (dead) return;
        offs.splice(0).forEach((f) => f());
        restore();
        colsKept = false;
        bar.textContent = "";
        pager.textContent = "";
        sortCol = -1;
        query = "";
        page = 0;
        selected = /* @__PURE__ */ new Set();
        hiddenCols = /* @__PURE__ */ new Set();
        colF.length = 0;
        all = null;
        if (d === void 0) fromMarkup();
        else fromData(d);
        buildBar();
        prep();
        render();
        bar.hidden = !bar.children.length;
        el.setAttribute("data-spark-rows", rows.length);
      };
      const parse2 = (src) => /^\s*[[{]/.test(src) ? JSON.parse(src) : src;
      const load = async () => {
        const d = o.data.trim();
        if (!d) return start();
        let src = d;
        if (/^(https?:\/\/|\/|\.\.?\/)\S+$|^[^\s,{[]+\.(csv|json)(\?\S*)?$/i.test(d)) {
          try {
            src = await (await fetch(d)).text();
          } catch (e) {
            console.warn("[spark] table data", e);
            return start();
          }
        }
        try {
          start(parse2(src));
        } catch (e) {
          console.warn("[spark] table data", e);
          start();
        }
      };
      table.classList.add("spark-table--on");
      if (o.stack) table.classList.add("spark-table--stack");
      const size2 = /^\d+$/.test(o.height) ? o.height + "px" : o.height;
      let unit = table, tw = null, dt = null, unitStyle = null;
      if (sh) {
        if (parent.classList.contains("table-wrap")) unit = parent;
        else {
          tw = mk("div", "table-wrap");
          parent.insertBefore(tw, table);
          tw.append(table);
          unit = tw;
        }
        unitStyle = unit.getAttribute("style");
        if (o.height) unit.style.maxHeight = size2;
        if (o.sticky || o.height) table.classList.add("table-sticky-head");
        dt = mk("div", "dt");
        unit.before(dt);
        dt.append(bar, unit, pager);
        dt.after(live);
      } else {
        if (o.height) {
          wrap = mk("div", "spark-table__wrap");
          wrap.style.maxHeight = size2;
          parent.insertBefore(wrap, table);
          wrap.append(table);
          unit = wrap;
        }
        if (o.sticky || o.height) table.classList.add("spark-table--sticky");
        unit.before(bar);
        unit.after(pager, live);
      }
      bar.hidden = pager.hidden = true;
      const stat = [on(el, "spark:data", (e) => start(e.detail))];
      load();
      return () => {
        dead = true;
        offs.forEach((f) => f());
        stat.forEach((f) => f());
        restore();
        table.className = cls0;
        bar.remove();
        pager.remove();
        live.remove();
        if (wrap) {
          wrap.before(table);
          wrap.remove();
        }
        if (dt) {
          dt.before(unit);
          dt.remove();
          unitStyle === null ? unit.removeAttribute("style") : unit.setAttribute("style", unitStyle);
          if (tw) {
            tw.before(table);
            tw.remove();
          }
        }
        el.removeAttribute("data-spark-rows");
      };
    }
  };

  // src/ui/timeline.js
  var LAYOUTS = ["vertical", "alternate", "horizontal"];
  var timeline_default = {
    name: "timeline",
    selector: ".spark-timeline",
    defaults: { layout: "vertical", reveal: true, progress: false, threshold: 0.2 },
    init(el, o) {
      const items = [...el.querySelectorAll(":scope > .spark-timeline__item")];
      if (!items.length) return;
      const layout = LAYOUTS.includes(o.layout) ? o.layout : "vertical";
      const cls0 = el.getAttribute("class"), role0 = el.getAttribute("role");
      const added = [], shClass = [], offs = [], saved = items.map((i) => i.getAttribute("role"));
      const sh = shineWidgets();
      el.classList.add("spark-timeline--on");
      if (sh) el.classList.add("timeline", ...layout === "alternate" ? ["timeline-alt"] : layout === "horizontal" ? ["timeline-horizontal"] : []);
      else el.classList.add("spark-timeline--own", "spark-timeline--" + layout);
      if (el.tagName !== "OL" && el.tagName !== "UL") el.setAttribute("role", "list");
      items.forEach((it) => {
        if (it.tagName !== "LI") it.setAttribute("role", "listitem");
        const m = document.createElement("span");
        m.className = "spark-timeline__marker" + (sh ? " timeline-marker" : "");
        m.setAttribute("aria-hidden", "true");
        if (it.dataset.sparkIcon) m.textContent = it.dataset.sparkIcon;
        else m.classList.add("is-dot");
        if (sh) {
          it.classList.add("timeline-item");
          shClass.push(it);
          it.querySelectorAll(":scope > .spark-timeline__time").forEach((x) => {
            x.classList.add("timeline-date");
            shClass.push(x);
          });
          it.querySelectorAll(":scope > .spark-timeline__body").forEach((x) => {
            x.classList.add("timeline-body");
            shClass.push(x);
          });
        }
        it.prepend(m);
        added.push(m);
      });
      if (o.reveal && motionOK()) {
        el.classList.add("spark-timeline--reveal");
        items.forEach((it, i) => {
          it.style.setProperty("--i", i % 6);
          it.classList.add("spark-timeline__pending");
          offs.push(onVisible(it, (v, e) => {
            if (!v) return;
            it.classList.remove("spark-timeline__pending");
            it.classList.add("is-in");
          }, "0px 0px -8% 0px", o.threshold));
        });
      }
      if (o.progress && !sh && layout !== "horizontal") {
        offs.push(onScroll((y, h) => {
          const r = el.getBoundingClientRect(), p = Math.max(0, Math.min(1, (h / 2 - r.top) / (r.height || 1)));
          return () => el.style.setProperty("--spark-timeline-progress", p.toFixed(3));
        }));
      }
      return () => {
        offs.forEach((f) => f());
        added.forEach((m) => m.remove());
        items.forEach((it, i) => {
          it.classList.remove("spark-timeline__pending", "is-in");
          it.style.removeProperty("--i");
          saved[i] === null ? it.removeAttribute("role") : it.setAttribute("role", saved[i]);
        });
        el.style.removeProperty("--spark-timeline-progress");
        shClass.forEach((x) => x.classList.remove("timeline-item", "timeline-date", "timeline-body"));
        cls0 === null ? el.removeAttribute("class") : el.setAttribute("class", cls0);
        role0 === null ? el.removeAttribute("role") : el.setAttribute("role", role0);
      };
    }
  };

  // src/ui/tour.js
  var uid4 = 0;
  var running = null;
  var make2 = (tag, cls, attrs, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  };
  var find = (q) => {
    try {
      return q ? document.querySelector(q) : null;
    } catch (e) {
      return null;
    }
  };
  var visible = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== "hidden";
  var store = { get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }, set: (k) => {
    try {
      localStorage.setItem(k, "1");
    } catch (e) {
    }
  } };
  var tour_default = {
    name: "tour",
    selector: ".spark-tour",
    defaults: { start: "", auto: false, once: "", title: "", padding: 8, next: "Next", back: "Back", done: "Done" },
    init(el, o) {
      const id = "spark-tour" + ++uid4, was = el.hidden, offs = [], key2 = "spark-tour:" + o.once;
      el.hidden = true;
      let end = null, timer = 0;
      const start = () => {
        if (running) running(false);
        const steps = [...el.children].filter((li) => {
          const q = li.getAttribute("data-spark-target");
          return !q || visible(find(q));
        });
        if (!steps.length) {
          console.warn("[spark] tour: no step has a visible target");
          return;
        }
        const d = make2("dialog", "spark-tour__dialog", { "aria-label": o.title || el.getAttribute("aria-label") || phrase("Guided tour") });
        const spot = make2("div", "spark-tour__spot", { "aria-hidden": "true" }), card = make2("div", "spark-tour__card"), body = make2("div", "spark-tour__body", { id, "aria-live": "polite" }), foot = make2("div", "spark-tour__foot");
        const count = make2("span", "spark-tour__count"), back = make2("button", "btn btn-sm btn-ghost spark-tour__btn", { type: "button" }, phrase(o.back)), next = make2("button", "btn btn-sm spark-tour__btn spark-tour__btn--next", { type: "button", "aria-describedby": id }), skip = make2("button", "spark-tour__x", { type: "button", "aria-label": phrase("End the tour") }, "\xD7");
        foot.append(count, back, next);
        card.append(skip, body, foot);
        d.append(spot, card);
        document.body.append(d);
        const opener = document.activeElement;
        let i = 0, target = null, stop = null, closed = false;
        const place = () => {
          const vw = document.documentElement.clientWidth, vh = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, p = o.padding, m = 12;
          const r = target && target.getBoundingClientRect(), cs = target && getComputedStyle(target);
          return () => {
            if (!r) {
              Object.assign(spot.style, { left: vw / 2 + "px", top: vh / 2 + "px", width: 0, height: 0, borderRadius: 0 });
              Object.assign(card.style, { left: (vw - cw) / 2 + "px", top: Math.max(m, (vh - ch) / 2) + "px" });
              return;
            }
            const L = Math.max(4, r.left - p), T = Math.max(4, r.top - p), R = Math.min(vw - 4, r.right + p), B = Math.min(vh - 4, r.bottom + p);
            Object.assign(spot.style, { left: L + "px", top: T + "px", width: Math.max(0, R - L) + "px", height: Math.max(0, B - T) + "px", borderRadius: (parseFloat(cs.borderTopLeftRadius) || 4) + p / 2 + "px" });
            const mid = (a, b, size2, full) => Math.max(m, Math.min(full - size2 - m, (a + b - size2) / 2));
            const spots = [
              [vh - B - m >= ch + m, mid(L, R, cw, vw), B + m],
              [T - m >= ch + m, mid(L, R, cw, vw), T - m - ch],
              [vw - R - m >= cw + m, R + m, mid(T, B, ch, vh)],
              [L - m >= cw + m, L - m - cw, mid(T, B, ch, vh)]
            ];
            const [, x, y] = spots.find((q) => q[0]) || [0, mid(L, R, cw, vw), vh - ch - m];
            card.style.left = x + "px";
            card.style.top = y + "px";
          };
        };
        const go = (k, first) => {
          i = k;
          const li = steps[i];
          target = find(li.getAttribute("data-spark-target"));
          body.replaceChildren(...[...li.childNodes].map((n) => n.cloneNode(true)));
          body.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
          count.textContent = phrase("{0} of {1}", i + 1, steps.length);
          back.hidden = !i;
          next.textContent = phrase(i === steps.length - 1 ? o.done : o.next);
          if (target) {
            const r = target.getBoundingClientRect(), room = 40;
            if (r.top < room || r.bottom > innerHeight - card.offsetHeight - room) target.scrollIntoView({ block: r.height > innerHeight * 0.6 ? "start" : "center", inline: "nearest", behavior: motionOK() && !first ? "smooth" : "instant" });
          }
          place()();
          el.dispatchEvent(new CustomEvent("spark:step", { bubbles: true, detail: { index: i, target } }));
        };
        const finish = (done) => {
          if (closed) return;
          closed = true;
          running = end = null;
          stop();
          ro.disconnect();
          offD.forEach((f) => f());
          if (d.open) d.close();
          d.remove();
          [root.overflow, root.scrollbarGutter] = kept;
          if (opener && opener.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
          if (o.once) store.set(key2);
          el.dispatchEvent(new CustomEvent("spark:end", { bubbles: true, detail: { done, index: i } }));
        };
        const step = (k) => {
          if (k < 0) return;
          if (k >= steps.length) finish(true);
          else go(k);
        };
        const offD = [
          on(next, "click", () => step(i + 1)),
          on(back, "click", () => {
            step(i - 1);
            if (!i) next.focus();
          }),
          // the Back button is gone on the first step
          on(skip, "click", () => finish(false)),
          on(d, "cancel", (e) => {
            e.preventDefault();
            finish(false);
          }),
          // Esc
          on(d, "close", () => finish(false)),
          on(d, "keydown", (e) => {
            const rtl = getComputedStyle(d).direction === "rtl", k = e.key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : e.key === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0;
            if (!k || k > 0 && i === steps.length - 1) return;
            e.preventDefault();
            step(i + k);
            if (!i) next.focus();
          })
        ];
        const ro = new ResizeObserver(() => place()());
        const root = document.documentElement.style, kept = [root.overflow, root.scrollbarGutter];
        root.overflow = "visible";
        root.scrollbarGutter = "auto";
        running = end = finish;
        d.showModal();
        go(0, true);
        next.focus({ preventScroll: true });
        stop = onScroll(place);
        ro.observe(card);
        ro.observe(document.body);
      };
      if (o.start) offs.push(on(document, "click", (e) => {
        let b = null;
        try {
          b = e.target.closest(o.start);
        } catch (err) {
        }
        if (b) {
          e.preventDefault();
          start();
        }
      }));
      offs.push(on(el, "spark:start", start));
      if (o.auto && !(o.once && store.get(key2))) timer = setTimeout(start, 400);
      return () => {
        clearTimeout(timer);
        if (end) end(false);
        offs.forEach((f) => f());
        el.hidden = was;
      };
    }
  };

  // src/ui/upload.js
  var UNITS = { b: 1, kb: 1024, mb: 1048576, gb: 1073741824 };
  var bytes = (s) => {
    const m = /^\s*([\d.]+)\s*([kmg]?b)?/i.exec(s);
    return m ? parseFloat(m[1]) * UNITS[(m[2] || "b").toLowerCase()] : 0;
  };
  var size = (n) => {
    const u = ["B", "KB", "MB", "GB"];
    let i = 0;
    while (n >= 1024 && i < 3) {
      n /= 1024;
      i++;
    }
    return `${n < 10 && i ? +n.toFixed(1) : Math.round(n)} ${u[i]}`;
  };
  var accepts = (f, rule) => !rule.trim() || rule.split(",").some((r) => {
    r = r.trim().toLowerCase();
    const t = (f.type || "").toLowerCase();
    return r[0] === "." ? f.name.toLowerCase().endsWith(r) : r.endsWith("/*") ? t.startsWith(r.slice(0, -1)) : t === r;
  });
  var make3 = (tag, cls, attrs) => {
    const n = document.createElement(tag);
    n.className = "spark-upload__" + cls;
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  var uid5 = 0;
  var upload_default = {
    name: "upload",
    selector: 'input[type="file"].spark-upload',
    defaults: { label: "Drop files here or click to choose", hint: "", maxSize: "", maxFiles: 0, previews: true },
    init(el, o) {
      const id = "spark-up" + ++uid5, max = bytes(o.maxSize), most = el.multiple ? Math.max(0, Math.floor(o.maxFiles)) : 1;
      const wrap = make3("div", "wrap"), zone = make3("div", "zone"), text = make3("span", "label"), hint = make3("span", "hint", { id }), list = make3("ul", "list"), errs = make3("div", "errors", { role: "alert" }), live = make3("div", "live", { role: "status" });
      zone.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
      text.textContent = phrase(o.label);
      hint.textContent = o.hint || [max ? phrase("Up to {0} each", size(max)) : "", most > 1 ? phrase("{0} files at most", most) : ""].filter(Boolean).join(" \xB7 ");
      zone.append(text, hint);
      const next = el.nextSibling, parent = el.parentNode, desc = el.getAttribute("aria-describedby"), named = el.labels && el.labels.length || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby");
      if (hint.textContent) el.setAttribute("aria-describedby", [desc, id].filter(Boolean).join(" "));
      const around = [...el.labels || []].find((l) => l.contains(el)), said = el.getAttribute("aria-label");
      if (around || !named) el.setAttribute("aria-label", said || (around ? around.textContent.trim().replace(/\s+/g, " ") : text.textContent));
      parent.insertBefore(wrap, el);
      zone.prepend(el);
      wrap.append(zone, errs, list, live);
      el.classList.add("spark-upload--on");
      let files = [], urls = [];
      const free = () => {
        urls.forEach((u) => URL.revokeObjectURL(u));
        urls = [];
      };
      const store2 = () => {
        const dt = new DataTransfer();
        files.forEach((f) => dt.items.add(f));
        el.files = dt.files;
      };
      const draw = () => {
        free();
        list.textContent = "";
        files.forEach((f, i) => {
          const li = make3("li", "file"), pic = make3("span", "pic", { "aria-hidden": "true" }), name = make3("span", "name"), sz = make3("span", "size"), x = make3("button", "x", { type: "button", "aria-label": phrase("Remove {0}", f.name) });
          const ext = (/\.([^.]{1,5})$/.exec(f.name) || [])[1] || "";
          pic.textContent = ext.toUpperCase();
          if (o.previews && /^image\//.test(f.type)) {
            const u = URL.createObjectURL(f), img = new Image();
            urls.push(u);
            img.alt = "";
            img.src = u;
            img.onload = () => pic.replaceChildren(img);
          }
          name.textContent = f.name;
          name.title = f.name;
          sz.textContent = size(f.size);
          x.textContent = "\xD7";
          x.disabled = el.disabled;
          x.addEventListener("click", () => {
            files.splice(i, 1);
            store2();
            errs.textContent = "";
            draw();
            live.textContent = phrase("{0} removed", f.name);
            const b = list.querySelectorAll("button");
            (b[Math.min(i, b.length - 1)] || el).focus();
            tell();
          });
          li.append(pic, name, sz, x);
          list.append(li);
        });
        zone.classList.toggle("is-disabled", el.disabled);
      };
      let own = false;
      const tell = () => {
        own = true;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        own = false;
      };
      const take = (more, quiet) => {
        const bad = [], same = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
        let good = more.filter((f) => {
          const why = !accepts(f, el.accept) ? phrase("{0} is not an accepted type of file.", f.name) : max && f.size > max ? phrase("{0} is too big ({1}). The limit is {2}.", f.name, size(f.size), size(max)) : "";
          if (why) bad.push({ file: f, reason: why });
          return !why;
        });
        if (el.multiple) {
          good = good.filter((f, i) => !files.some((g) => same(f, g)) && good.findIndex((g) => same(f, g)) === i);
          if (most && files.length + good.length > most) good.splice(most - files.length).forEach((f) => bad.push({ file: f, reason: phrase("{0} was left out: {1} files at most.", f.name, most) }));
          files = files.concat(good);
        } else {
          good.splice(1).forEach((f) => bad.push({ file: f, reason: phrase("{0} was left out: only one file.", f.name) }));
          if (good.length) files = good;
        }
        store2();
        draw();
        errs.replaceChildren(...bad.map((b) => {
          const p = document.createElement("p");
          p.textContent = b.reason;
          return p;
        }));
        if (good.length) live.textContent = phrase(good.length === 1 ? "{0} file added" : "{0} files added", good.length);
        if (bad.length) el.dispatchEvent(new CustomEvent("spark:reject", { bubbles: true, detail: { files: bad } }));
        if (good.length && !quiet) tell();
      };
      const over = (v) => zone.classList.toggle("is-over", v);
      const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
      const offs = [
        on(wrap, "click", (e) => {
          if (around && e.target !== el) e.preventDefault();
        }),
        // or the label would open the file dialog
        // picked in the file dialog: add to what is there already. Capture: page listeners see the final list.
        on(el, "change", (e) => {
          if (own) return;
          const got = [...el.files];
          if (!got.length) {
            store2();
            e.stopImmediatePropagation();
            return;
          }
          const n = files.length, was = files;
          take(got, true);
          if (files === was || files.length === n && el.multiple) e.stopImmediatePropagation();
        }, true),
        on(zone, "dragenter", (e) => {
          if (hasFiles(e) && !el.disabled) {
            e.preventDefault();
            over(true);
          }
        }),
        on(zone, "dragover", (e) => {
          if (hasFiles(e)) {
            e.preventDefault();
            e.dataTransfer.dropEffect = el.disabled ? "none" : "copy";
          }
        }),
        on(zone, "dragleave", (e) => {
          if (!zone.contains(e.relatedTarget)) over(false);
        }),
        on(zone, "drop", (e) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          over(false);
          if (el.disabled) return;
          const its = [...e.dataTransfer.items || []], got = [...e.dataTransfer.files];
          const dirs = its.filter((i) => i.kind === "file").map((i) => {
            const q = i.webkitGetAsEntry && i.webkitGetAsEntry();
            return !!q && q.isDirectory;
          });
          take(got.filter((_, i) => !dirs[i]));
        }),
        on(el, "paste", (e) => {
          const got = [...e.clipboardData ? e.clipboardData.files : []];
          if (got.length && !el.disabled) {
            e.preventDefault();
            take(got);
          }
        }),
        on(document, "reset", (e) => {
          if (e.target === el.form) setTimeout(() => {
            files = [];
            errs.textContent = "";
            draw();
          });
        })
      ];
      const mo = new MutationObserver(draw);
      mo.observe(el, { attributes: true, attributeFilter: ["disabled"] });
      if (el.files.length) {
        files = [...el.files];
      }
      draw();
      return () => {
        offs.forEach((f) => f());
        mo.disconnect();
        free();
        if (next && next.parentNode === parent) parent.insertBefore(el, next);
        else parent.insertBefore(el, wrap);
        wrap.remove();
        el.classList.remove("spark-upload--on");
        if (desc === null) el.removeAttribute("aria-describedby");
        else el.setAttribute("aria-describedby", desc);
        if (said === null) el.removeAttribute("aria-label");
      };
    }
  };

  // src/spark-entry.js
  var defs = [calendar_default, combobox_default, lottie_default, rating_default, steps_default, table_default, timeline_default, tour_default, upload_default];
  if (window.Spark) window.Spark.define(defs);
  else (window.SparkPending = window.SparkPending || []).push(...defs);
})();
