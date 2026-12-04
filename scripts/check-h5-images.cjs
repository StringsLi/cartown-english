const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
let checked = 0;
for (const group of ["books", "topic-icons", "cartown-logos"]) {
  const originals = path.join(root, "docs/source-assets", group + "-original");
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) { walk(file); continue; }
      if (!/\.(png|jpe?g)$/i.test(entry.name)) continue;
      const output = path.join(root, "dist/build/h5/static", group, path.relative(originals, file));
      assert.ok(fs.existsSync(output), `Missing web asset: ${output}`);
      assert.ok(fs.readFileSync(file).equals(fs.readFileSync(output)), `Incomplete web asset: ${output}`);
      checked++;
    }
  }
  walk(originals);
}
console.log(`H5 image build checks passed: all ${checked} original images included with matching bytes.`);
for (const directory of ["pkg-phrases/static/audio/phrases", "pkg-speaking/static/audio/library"]) {
  for (const name of fs.readdirSync(path.join(root, "src", directory), { recursive: true })) {
    if (!name.endsWith(".mp3")) continue;
    const file = path.join(directory, name);
    assert.ok(fs.readFileSync(path.join(root, "src", file)).equals(fs.readFileSync(path.join(root, "dist/build/h5", file))), file);
  }
}
const speeches = JSON.parse(fs.readFileSync(path.join(root,'src/pkg-speech/audio-manifest.json')));
assert.equal(speeches.length,20);
for(const speech of speeches) {
  const file=path.join(root,'src',speech.audio),output=path.join(root,'dist/build/h5',speech.audio);
  assert.ok(fs.existsSync(output),`Missing speech audio: ${speech.id}`);
  assert.ok(fs.readFileSync(file).equals(fs.readFileSync(output)),`Incomplete speech audio: ${speech.id}`);
}
console.log('H5 speech checks passed: all 20 offline demonstrations included with matching bytes.');
