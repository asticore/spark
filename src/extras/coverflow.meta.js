/* Docs data for coverflow (not bundled). */
module.exports = {
  title: "Cover flow carousel",
  group: "Components",
  summary: "A carousel where the middle card faces you and the others turn away in 3D. It is a normal scrolling row, so swipe, scroll, arrow keys and clicks all work.",
  classes: [
    ["spark-coverflow", "Container; each child is a card."],
    ["is-active", "The card in the middle."],
  ],
  options: [
    ["data-spark-angle", "45", "How far side cards turn, in degrees."],
    ["data-spark-scale", "0.8", "Size of the side cards."],
    ["data-spark-start", "0", "Card in the middle at the start; 0 picks the centre one."],
  ],
  vars: [
    ["--spark-coverflow-size", "14rem", "Width of a card."],
    ["--spark-coverflow-gap", "0px", "Space between cards."],
  ],
  events: [],
  examples: [
    { html: `<div class="spark-coverflow"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%234f46e5'/%3E%3Cstop offset='1' stop-color='%23db2777'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='600' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='180' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Coast"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230f766e'/%3E%3Cstop offset='1' stop-color='%2384cc16'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='600' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='180' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Forest"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23b45309'/%3E%3Cstop offset='1' stop-color='%23facc15'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='600' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='180' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Desert"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230369a1'/%3E%3Cstop offset='1' stop-color='%23a78bfa'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='600' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='180' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Sky"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23be123c'/%3E%3Cstop offset='1' stop-color='%23fb923c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='600' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='180' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Canyon"></div>` },
  ],
};
