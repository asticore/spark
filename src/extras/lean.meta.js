/* Docs data for lean (not bundled). */
module.exports = {
  title: "Scroll lean",
  group: "Scroll",
  summary: "Content leans with the speed of your scrolling and straightens when you stop.",
  classes: [
    ["spark-lean", "The element that leans."],
  ],
  options: [
    ["data-spark-max", "8", "Largest lean in degrees."],
    ["data-spark-strength", "0.15", "How much each scrolled pixel counts."],
  ],
  vars: [],
  events: [],
  examples: [
    { html: `<div class="spark-lean"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 300'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230369a1'/%3E%3Cstop offset='1' stop-color='%23a78bfa'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='300' fill='url(%23g)'/%3E%3Ccircle cx='560' cy='90' r='128' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Sky" style="width:100%"></div>` },
  ],
};
