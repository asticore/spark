/* story: text steps scroll past while a chart or picture stays in place and changes with each step.
   <div class="spark-story">
     <div class="spark-story__stage"><div class="spark-chart-bar" data-spark-labels="Jan|Feb|Mar" data-spark-max="80"></div></div>
     <div class="spark-story__steps">
       <div data-spark-data="30,32,31">Orders were flat.</div>
       <div data-spark-data="30,32,62" data-spark-focus="Mar">Then the sale doubled them.</div>
     </div>
   </div>
   With several children in the stage (pictures, for example), step 1 shows the first, step 2 the second, and so on. */
import { onScroll } from '../core.js';

const parse = raw => {
  if (/^\s*[[{]/.test(raw)) try { const d = JSON.parse(raw); return Array.isArray(d) ? (d.some(x => x && typeof x === 'object') ? { series: d } : { data: d }) : d; } catch (e) { console.warn('[spark] story data', e); return {}; }
  return { series: raw.split('|').map(s => ({ values: s.split(',').map(v => (v.trim() === '' || isNaN(v) ? null : +v)) })) };
};

export default {
  name: 'story',
  selector: '.spark-story',
  defaults: { at: 0.6 },
  init(el, o) {
    const stage = el.querySelector('.spark-story__stage'), box = el.querySelector('.spark-story__steps');
    const steps = box ? [...box.children] : [];
    if (!stage || !steps.length) return;
    const shots = [...stage.children], many = shots.length > 1;
    const chart = many ? null : stage.querySelector('[class*="spark-chart-"]');
    const keep = chart && ['data-spark-data', 'data-spark-labels'].map(a => [a, chart.getAttribute(a)]);
    let now = -1;
    const light = () => { if (chart && now >= 0) chart.dispatchEvent(new CustomEvent('spark:highlight', { detail: steps[now].dataset.sparkFocus || null })); };
    const show = i => {
      if (i === now) return;
      now = i;
      const { sparkData: data, sparkLabels: labels } = steps[i].dataset;
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      if (many) shots.forEach((s, k) => { const v = k === Math.min(i, shots.length - 1); s.classList.toggle('is-active', v); s.inert = !v; });
      el.setAttribute('data-spark-step', i + 1);
      if (chart && data) { // the attributes cover a chart that has not started yet
        if (labels) chart.dataset.sparkLabels = labels;
        chart.dataset.sparkData = data;
        if (chart.hasAttribute('data-spark-ready')) chart.dispatchEvent(new CustomEvent('spark:data', { detail: { ...parse(data), ...(chart.dataset.sparkLabels ? { labels: chart.dataset.sparkLabels.split(/[|,]/).map(s => s.trim()) } : {}) } }));
      }
      light();
      el.dispatchEvent(new CustomEvent('spark:step', { bubbles: true, detail: { index: i } }));
    };
    el.classList.add('spark-story--on');
    if (many) stage.classList.add('spark-story__stage--many');
    const started = chart && new MutationObserver(light);
    if (started) started.observe(chart, { attributes: true, attributeFilter: ['data-spark-ready'] });
    const stop = onScroll((y, vh) => {
      // On a narrow screen the stage covers the top, so the reading line sits in the part that is left.
      const s = stage.getBoundingClientRect(), b = box.getBoundingClientRect();
      const over = s.left < b.right && s.right > b.left ? Math.max(0, Math.min(vh * .8, s.bottom)) : 0;
      const line = over + (vh - over) * o.at;
      let i = 0;
      steps.forEach((x, k) => { if (x.getBoundingClientRect().top <= line) i = k; });
      if (i !== now) return () => show(i);
    });
    return () => {
      stop(); if (started) started.disconnect();
      if (chart) {
        keep.forEach(([a, v]) => (v === null ? chart.removeAttribute(a) : chart.setAttribute(a, v)));
        chart.dispatchEvent(new CustomEvent('spark:highlight', { detail: null }));
      }
      steps.forEach(s => s.classList.remove('is-active'));
      if (many) shots.forEach(s => { s.classList.remove('is-active'); s.inert = false; });
      stage.classList.remove('spark-story__stage--many');
      el.classList.remove('spark-story--on'); el.removeAttribute('data-spark-step');
    };
  },
};
