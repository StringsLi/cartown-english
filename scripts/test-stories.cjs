const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

let stored = "";
let failWrite = false;
const deleted = [];
const uni = {
  getStorageSync: () => structuredClone(stored),
  setStorageSync(_, value) {
    if (failWrite) throw Error("storage full");
    stored = structuredClone(value);
  },
  removeSavedFile: ({ filePath }) => deleted.push(filePath)
};
function openLibrary() {
  const module = { exports: {} };
  const source = fs.readFileSync(path.join(__dirname, "../src/pkg-buddy/services/storyService.ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(js, { module, exports: module.exports, uni });
  return module.exports;
}

const library = openLibrary();
assert.equal(library.readStories().length, 0);
const story = library.newStory();
assert.notEqual(story.id, library.newStory().id);
assert.throws(() => library.storeStory({ ...story, draft: false }), /先录下故事/);

library.storeStory({ ...story, recording: { filePath: "/saved/story.mp3", durationSeconds: 233 } });
const reopened = openLibrary();
const draft = reopened.readStories()[0];
assert.equal(draft.draft, true);
assert.equal(draft.recording.filePath, "/saved/story.mp3");
assert.equal(reopened.storyDuration(draft.recording.durationSeconds), "03:53");

const rawText = "  一天 ， 小红车出发了。\r\n  \r\n\r\n  It found  a friend !  ";
const formatted = reopened.formatStoryText(rawText);
assert.equal(formatted, "一天，小红车出发了。\n\nIt found a friend!");
assert.equal(reopened.formatStoryText(formatted), formatted);

const finalized = { ...draft, title: "  小红车的旅行  ", body: formatted, language: "mixed", draft: false };
failWrite = true;
assert.throws(() => reopened.storeStory(finalized), /storage full/);
assert.equal(reopened.readStories()[0].draft, true);
assert.throws(() => reopened.removeStory(story.id), /storage full/);
assert.equal(deleted.length, 0, "Storage failure must not delete the only audio copy");
failWrite = false;
reopened.storeStory(finalized);
reopened.storeStory({ ...reopened.newStory(), title: "The Moon", body: "Up in space.", language: "en", draft: false });

const items = openLibrary().readStories();
assert.equal(items.length, 2, "Saving an existing draft must update the same story");
assert.equal(items.find(item => item.id === story.id).recording.filePath, "/saved/story.mp3");
assert.equal(reopened.findStories(items, "  A FRIEND  ", "mixed")[0].title, "小红车的旅行");
assert.equal(reopened.findStories(items, "旅行", "en").length, 0);
assert.equal(reopened.findStories(items, "moon", "")[0].title, "The Moon");
reopened.removeStory(story.id);
assert.equal(openLibrary().readStories().length, 1);
assert.deepEqual(deleted, ["/saved/story.mp3"]);
console.log("Story checks passed: recording drafts survive reopening, formatting keeps story text, updates preserve audio, search and filter work, storage failures preserve data, and deletion removes the recording.");
