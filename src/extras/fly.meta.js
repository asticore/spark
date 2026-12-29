/* Docs data for fly (not bundled). */
module.exports = {
  title: "Fly to cart",
  group: "Buttons & borders",
  summary: "A copy of the product picture flies into the cart, which bumps when it lands.",
  classes: [
    ["spark-fly", "The button."],
  ],
  options: [
    ["data-spark-to", "", "Selector of the cart."],
    ["data-spark-from", "", "Selector of the picture (or an element holding one). Without a picture, a dot flies from the button."],
    ["data-spark-duration", "800", "Flight time in ms."],
  ],
  vars: [],
  events: [
    ["spark:done", "It landed: update your count here."],
  ],
  examples: [
    { html: `<div class="cluster gap-4"><img id="fly-pic" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%230f766e'/%3E%3Cstop offset='1' stop-color='%2384cc16'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='120' fill='url(%23g)'/%3E%3Ccircle cx='84' cy='36' r='19' fill='%23fef3c7'/%3E%3C/svg%3E" alt="Shoe" width="96" height="96"><button class="btn tone-primary spark-fly" data-spark-to="#fly-cart" data-spark-from="#fly-pic">Add to cart</button><span id="fly-cart" class="badge">Cart</span></div>` },
  ],
};
