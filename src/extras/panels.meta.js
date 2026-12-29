/* Docs data for panels (not bundled). */
module.exports = {
  title: "Widening panels",
  group: "Images",
  summary: "A row of pictures where the one you point at, tap or tab to grows wide. Stacks on phones.",
  classes: [
    ["spark-panels", "Container; each child is a panel. A <figcaption> shows on the open one."],
    ["is-active", "The open panel."],
  ],
  options: [
    ["data-spark-start", "1", "Panel open at the start."],
  ],
  vars: [
    ["--spark-panels-height", "320px", "Height of the row."],
    ["--spark-panels-grow", "4", "How many times wider the open panel is."],
    ["--spark-panels-gap", ".5rem", "Space between panels."],
  ],
  events: [],
  examples: [
    { html: `<div class="spark-panels"><figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%234f46e5'/%3E%3Cstop offset='1' stop-color='%23db2777'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='800' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='240' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Coast"><figcaption>Coast</figcaption></figure><figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230f766e'/%3E%3Cstop offset='1' stop-color='%2384cc16'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='800' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='240' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Forest"><figcaption>Forest</figcaption></figure><figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23b45309'/%3E%3Cstop offset='1' stop-color='%23facc15'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='800' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='240' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Desert"><figcaption>Desert</figcaption></figure><figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 800'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230369a1'/%3E%3Cstop offset='1' stop-color='%23a78bfa'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='800' fill='url(%23g)'/%3E%3Ccircle cx='420' cy='240' r='96' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Sky"><figcaption>Sky</figcaption></figure></div>` },
  ],
};
