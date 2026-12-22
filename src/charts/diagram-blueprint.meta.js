/* Docs data for diagram-blueprint (not bundled). */
module.exports = {
  title: 'Service blueprint',
  group: 'Diagrams',
  dataFormat: `Your own elements as direct children of the wrapper. Each card needs <code>data-spark-lane</code> (a lane name or 1-based number) and <code>data-spark-step</code> (a step name or 1-based number); give it an <code>id</code> to connect it.
<code>&lt;div class="spark-diagram-blueprint" data-spark-steps="Find|Book" data-spark-edges="a&gt;b|b~&gt;c"&gt;&lt;div id="a" data-spark-lane="Customer actions" data-spark-step="1"&gt;Searches&lt;/div&gt;&lt;/div&gt;</code>
Edges: <code>a&gt;b</code> solid, <code>a~&gt;b</code> dashed, joined with <code>|</code>. Lanes default to Evidence, Customer actions, Frontstage, Backstage, Support with the lines of interaction, visibility and internal interaction. Custom lanes: <code>data-spark-lanes="A|B|C"</code> and lines <code>data-spark-lines="1:Line of interaction|2:Line of visibility"</code> (number = how many lanes sit above the line).`,
  summary: 'A service blueprint laid out from plain elements: lanes by steps, labelled dashed lines of interaction / visibility / internal interaction, and elbow connectors between cards. Several cards may share a cell; the grid scrolls sideways when narrow.',
  classes: [['spark-diagram-blueprint', 'On a wrapper whose children carry data-spark-lane and data-spark-step.']],
  options: [
    ['data-spark-steps', '1..n', 'Step names (default: numbers up to the largest step used).'],
    ['data-spark-lanes', 'Evidence|Customer actions|Frontstage|Backstage|Support', 'Lane names, top to bottom.'],
    ['data-spark-lines', 'classic three', 'Labelled dashed lines: "count:Label|count:Label".'],
    ['data-spark-edges', '', 'Connectors between card ids: a>b|b~>c.'],
    ['data-spark-title', '', 'Accessible name.'],
  ],
  vars: [],
  events: [],
  examples: [
    { label: 'Restaurant booking', html: `<div class="card p-6"><div class="spark-diagram-blueprint" data-spark-steps="Discover|Book|Arrive|Pay" data-spark-edges="a>b|b>c|c>d|f>g|g~>h|b>g|d>h2" data-spark-title="Booking blueprint">
  <div id="e1" data-spark-lane="Evidence" data-spark-step="1">Website</div>
  <div id="e2" data-spark-lane="Evidence" data-spark-step="3">Menu card</div>
  <div id="a" data-spark-lane="Customer actions" data-spark-step="1">Searches</div>
  <div id="b" data-spark-lane="Customer actions" data-spark-step="2">Books table</div>
  <div id="c" data-spark-lane="Customer actions" data-spark-step="3">Arrives</div>
  <div id="d" data-spark-lane="Customer actions" data-spark-step="4">Pays</div>
  <div id="f" data-spark-lane="Frontstage" data-spark-step="1">Listing shown</div>
  <div id="g" data-spark-lane="Frontstage" data-spark-step="2">Confirms by SMS</div>
  <div id="h" data-spark-lane="Frontstage" data-spark-step="3">Greets guest</div>
  <div id="h2" data-spark-lane="Frontstage" data-spark-step="4">Takes payment</div>
  <div data-spark-lane="Backstage" data-spark-step="2">Update rota</div>
  <div data-spark-lane="Support" data-spark-step="2">Booking system</div>
  <div data-spark-lane="Support" data-spark-step="4">Card terminal</div></div></div>` },
    { label: 'Custom lanes and lines', html: `<div class="card p-6"><div class="spark-diagram-blueprint" data-spark-lanes="User|System|Ops" data-spark-lines="1:Line of visibility|2:Line of internal interaction" data-spark-steps="Request|Fulfil" data-spark-edges="u>s|s>o">
  <div id="u" data-spark-lane="1" data-spark-step="1">Submits form</div><div id="s" data-spark-lane="2" data-spark-step="1">Validates</div><div id="o" data-spark-lane="3" data-spark-step="2">Ships order</div></div></div>` },
  ],
};
