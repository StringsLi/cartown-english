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
    stored = JSON.parse(JSON.stringify(value));
  },
  removeSavedFile: ({ filePath }) => deleted.push(filePath)
};
function loadSource(file, imports = {}, expose = []) {
  const module = { exports: {} };
  let source = fs.readFileSync(path.join(__dirname, "../src", file), "utf8");
  if (file.endsWith(".vue")) source = source.split('<script setup lang="ts">')[1].split("</script>")[0];
  source = source.replace(/\/\/ #ifdef H5[\s\S]*?\/\/ #endif/g, "");
  if (expose.length) source += "\nmodule.exports = {" + expose.join(", ") + "};";
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  vm.runInNewContext(js, {
    module, exports: module.exports, uni,
    require: id => imports[id] ?? (id.endsWith(".vue") ? {} : id === "@/composables/usePageShare" ? { usePageShare() {} } : require(id)),
    Error, console, setInterval, clearInterval
  });
  return module.exports;
}
const storage = loadSource("utils/storage.ts");
function openLibrary() {
  return loadSource("pkg-buddy/services/storyService.ts", { "@/utils/storage": storage });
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

async function testReRecording() {
  const original = reopened.storeStory({
    ...reopened.newStory(), draft: false, recording: { filePath: "/saved/old.mp3", durationSeconds: 8 }
  });
  let modal, failStart = false, started = Promise.resolve(), finish, saves = 0;
  uni.showModal = options => { modal = options; };
  uni.showToast = () => {};
  const record = {
    RecordPermissionError: class extends Error {},
    recordPlaybackState: { value: { phase: "idle", path: "" } },
    stopRecordPlayback() {},
    async startRecord() {
      if (failStart) throw new record.RecordPermissionError("需要允许使用麦克风才能录音");
      return { started, finished: new Promise(resolve => { finish = resolve; }) };
    },
    cancelPendingRecord() {},
    async stopRecord() { finish({ filePath: "/tmp/new.mp3", durationSeconds: 2 }); },
    async saveRecordFile() { return "/saved/new-" + ++saves + ".mp3"; }
  };
  const hooks = { onLoad() {}, onHide() {}, onUnload() {} };
  const page = loadSource("pkg-buddy/story-recorder/index.vue", {
    vue: { ...require("vue"), onBeforeUnmount() {} }, "@dcloudio/uni-app": hooks,
    "@/services/recordService": record, "../services/storyService": reopened, "@/utils/storage": storage
  }, ["loadInitialStories", "editStory", "confirmReRecord", "stopCapture", "viewRecording", "phase",
    "permissionDenied", "keepRecording", "discardPending", "startNewStory", "openEditor", "openLibrary", "editor", "viewMode", "leave"]);
  page.loadInitialStories();
  page.editStory(original);
  const oldPath = original.recording.filePath;
  const storedStory = () => reopened.readStories().find(entry => entry.id === original.id);
  const tick = () => new Promise(resolve => setImmediate(resolve));
  async function startReplacement(confirm) {
    page.confirmReRecord();
    modal.success({ confirm });
    await tick();
  }
  await startReplacement(false);
  assert.equal(page.phase.value, "idle");
  failStart = true;
  await startReplacement(true);
  assert.equal(page.permissionDenied.value, true);
  assert.equal(page.viewRecording.value.filePath, oldPath);
  failStart = false;
  let start;
  started = new Promise(resolve => { start = resolve; });
  await startReplacement(true);
  page.leave();
  start();
  await tick();
  assert.equal(saves, 0, "Hiding before native start must not replace a saved story with a short clip");
  page.editor.value.title = "Unsaved title";
  for (const discard of [true, false]) {
    await startReplacement(true);
    assert.equal(page.phase.value, "recording");
    assert.equal(page.viewRecording.value, undefined, "The stop button must be accessible while replacing an audio-only story");
    failWrite = true;
    page.stopCapture();
    await tick();
    assert.equal(storedStory().recording.filePath, oldPath);
    assert.ok(!deleted.includes(oldPath), "The previous recording survives failed writes");
    failWrite = false;
    if (discard) {
      page.discardPending();
      modal.success({ confirm: true });
      assert.equal(page.viewRecording.value.filePath, oldPath);
      assert.ok(deleted.includes("/saved/new-1.mp3"));
    } else {
      await page.keepRecording();
      assert.equal(saves, 2, "Retrying the index write reuses the new audio file");
      assert.equal(storedStory().recording.filePath, "/saved/new-2.mp3");
      assert.equal(storedStory().draft, false);
      assert.equal(deleted.filter(p => p === oldPath).length, 1);
      assert.equal(storedStory().title, original.title);
      assert.equal(page.editor.value.title, "Unsaved title");
      page.openLibrary();
      modal.success({ confirm: false, cancel: true });
      assert.equal(page.viewMode.value, "library");
      assert.equal(storedStory().recording.filePath, "/saved/new-2.mp3");
      assert.equal(page.editor.value.title, original.title);
    }
  }
  stored = Array.from({ length: reopened.MAX_STORIES + 1 }, (_, i) => ({
    ...reopened.newStory(), id: "legacy-" + i, draft: false, body: "Story"
  }));
  reopened.storeStory({ ...stored[0], body: "Edited" });
  assert.throws(() => reopened.storeStory({ ...reopened.newStory(), body: "New" }), /最多保存/);
  page.loadInitialStories();
  page.openEditor();
  page.startNewStory();
  assert.equal(page.viewMode.value, "library", "A full shelf stays accessible so a story can be deleted");
  console.log("Story checks passed: drafts, search, formatting, audio-only re-record, cancellation, failed saves, retry, discarding replacements and legacy shelves above capacity.");
}
testReRecording().catch(error => { console.error(error); process.exitCode = 1; });
