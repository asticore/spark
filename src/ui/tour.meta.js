module.exports = {
  title: 'Guided tour',
  group: 'Components',
  summary: 'Walks people through a page: each step lights up one part and explains it in a small card with Back, Next and a counter. Written as a normal list, so it can hold any HTML and is still readable without JavaScript.',
  classes: [
    ['spark-tour', 'On a list; each item is a step. Hidden while Spark runs.'],
    ['spark-tour__card / __spot', 'Injected card and spotlight.'],
  ],
  options: [
    ['data-spark-target (on a step)', '', 'CSS selector of the part to point at. Without it, the step is shown in the middle of the screen. Steps whose target is missing or hidden are skipped.'],
    ['data-spark-start', '', 'CSS selector of the button(s) that start the tour.'],
    ['data-spark-auto', 'false', 'Start by itself after the page loads.'],
    ['data-spark-once', '', 'A name, such as "welcome-1". The browser remembers it, so with data-spark-auto the tour starts by itself only the first time. A new name shows it again.'],
    ['data-spark-title', 'Guided tour', 'Name of the tour for screen readers.'],
    ['data-spark-next / back / done', 'Next / Back / Done', 'Button texts.'],
    ['data-spark-padding', '8', 'Space in px between the target and the edge of the light.'],
  ],
  events: [
    ['spark:step', 'A step is shown (bubbles). detail = { index, target }.'],
    ['spark:end', 'The tour has ended (bubbles). detail = { done, index }; done is false when it was closed early.'],
    ['spark:start (listen)', 'Dispatch it on the list to start the tour from a script.'],
  ],
  vars: [['--spark-tour-shade', 'rgb(8 12 24 / .6)', 'Color over the rest of the page.'], ['--sh-tone', 'primary', 'Line around the target.']],
  examples: [
    { html: `<div class="card p-6 stack gap-3">
  <div class="flex items-center gap-3 flex-wrap"><input class="input" id="tour-search" style="max-width:14rem" placeholder="Search…" aria-label="Search"><button type="button" class="btn btn-outline" id="tour-new">New project</button><span class="avatar" id="tour-me">AB</span></div>
  <div><button type="button" class="btn" id="tour-start">Show me around</button></div>
  <ol class="spark-tour" data-spark-start="#tour-start" data-spark-title="Getting started">
    <li data-spark-target="#tour-search"><strong>Search</strong><p>Find any project, file or person from here.</p></li>
    <li data-spark-target="#tour-new"><strong>New project</strong><p>Start with an empty project or pick a template.</p></li>
    <li data-spark-target="#tour-me"><strong>Your account</strong><p>Change your settings and sign out here.</p></li>
  </ol>
</div>` },
  ],
};
