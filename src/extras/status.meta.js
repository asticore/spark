/* Docs data for status (not bundled). */
module.exports = {
  title: "Loading button",
  group: "Buttons & borders",
  summary: "A button that shows a spinner while working, then a tick or a cross.",
  classes: [
    ["spark-status", "The button."],
    ["is-loading / is-success / is-error", "Its state."],
  ],
  options: [
    ["data-spark-duration", "0", "Finish by itself after this many ms (for demos). 0 waits for your event."],
    ["data-spark-reset", "2000", "Go back to the label after this many ms; 0 keeps the result."],
  ],
  vars: [],
  events: [
    ["spark:status", "Send this to the button: detail = \"success\", \"error\", \"idle\" or \"loading\"."],
  ],
  examples: [
    { html: `<button class="btn tone-primary spark-status" data-spark-duration="1500">Save changes</button>` },
  ],
};
