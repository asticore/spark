module.exports = {
  title: 'Searchable dropdown',
  group: 'Data',
  summary: 'Turns a normal <select> into a dropdown you can type in, with groups, tags for several choices and full keyboard use. The select stays the form field, so its value, change event, required, disabled and reset keep working, and without JavaScript people get the plain select.',
  classes: [
    ['spark-combobox', 'On a <select>. Add multiple to pick several.'],
    ['spark-combobox__box / __list', 'Injected field and list.'],
  ],
  options: [
    ['data-spark-placeholder', '', 'Text in the empty field. Otherwise the text of the option with an empty value.'],
    ['data-spark-empty', 'No matches', 'Text when nothing matches.'],
    ['data-spark-clear', 'true', 'Show the × that empties the field (on a single select this needs an option with an empty value).'],
    ['data-spark-limit', '200', 'Options shown at once. The rest is found by typing, so lists with thousands of options stay fast.'],
  ],
  events: [['change / input', 'On the <select> itself, as always. After changing its value from a script, dispatch change to update the field.']],
  vars: [['--sh-tone', 'primary', 'Focus ring, tags and highlight.']],
  examples: [
    { html: `<div class="grid md:grid-cols-2 gap-4">
<label class="field"><span class="label">Country</span>
<select class="select spark-combobox" name="country"><option value="">Choose a country…</option><optgroup label="Americas"><option>Brazil</option><option>Canada</option><option>Mexico</option><option>United States</option></optgroup><optgroup label="Europe"><option>Austria</option><option>France</option><option>Germany</option><option>Portugal</option><option>Sweden</option></optgroup></select></label>
<label class="field"><span class="label">Skills</span>
<select class="select spark-combobox" name="skills" multiple data-spark-placeholder="Add skills…"><option selected>Design</option><option selected>Writing</option><option>Research</option><option>Photography</option><option>Video</option><option>Translation</option></select></label>
</div>` },
  ],
};
