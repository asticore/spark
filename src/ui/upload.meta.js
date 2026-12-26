module.exports = {
  title: 'File upload box',
  group: 'Data',
  summary: 'Turns a normal file field into a box you can drop files on, with small previews, file sizes and a remove button for each file. Checks type, size and number before the form is sent. The files stay in the <input>, so the form sends them as usual; Spark uploads nothing itself.',
  classes: [
    ['spark-upload', 'On an <input type="file">. accept, multiple, required and disabled work as usual.'],
    ['spark-upload__zone', 'Injected drop box; gets is-over while files are dragged over it.'],
    ['spark-upload__list', 'Injected list of the chosen files.'],
  ],
  options: [
    ['data-spark-max-size', '', 'Biggest size per file: 500KB, 5MB, 1GB.'],
    ['data-spark-max-files', '0', 'Most files (with multiple). 0 = no limit.'],
    ['data-spark-previews', 'true', 'Show small pictures of images.'],
    ['data-spark-label', 'Drop files here or click to choose', 'Text in the box.'],
    ['data-spark-hint', '(from the limits)', 'Smaller text under it.'],
  ],
  events: [
    ['change', 'On the <input>, after files are added or removed. Read them from input.files.'],
    ['spark:reject', 'Some files were refused (bubbles). detail = { files: [{ file, reason }] }.'],
  ],
  vars: [['--sh-tone', 'primary', 'Icon, border and highlight.']],
  examples: [
    { html: `<form class="stack gap-3" onsubmit="return false">
<label class="label" for="up-photos">Photos</label>
<input type="file" id="up-photos" class="file spark-upload" name="photos" accept="image/*" multiple data-spark-max-size="5MB" data-spark-max-files="6" data-spark-label="Drop photos here or click to choose">
</form>` },
  ],
};
