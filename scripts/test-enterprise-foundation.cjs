const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const srcRoot = path.join(root, "src");

function createRuntime({ withWx = true, maxConcurrentCap = 4 } = {}) {
  const storage = new Map();
  const files = new Map();
  const unlinked = [];
  const savedFiles = [];
  const logs = { info: [], warn: [], error: [] };
  const modals = [];
  const modules = new Map();
  const timers = new Map();
  let timerId = 0;
  let privacyListener = null;
  let currentConcurrentDownloads = 0;
  let peakConcurrentDownloads = 0;
  const downloadQueue = [];
  let failStorageWriteKeys = new Set();

  const fsManager = {
    accessSync(filePath) {
      if (!files.has(filePath)) throw new Error("ENOENT: " + filePath);
    },
    unlinkSync(filePath) {
      files.delete(filePath);
      unlinked.push(filePath);
    },
    unlink({ filePath, success }) {
      files.delete(filePath);
      unlinked.push(filePath);
      success?.();
    },
    saveFile({ tempFilePath, success }) {
      const savedFilePath = "/wx/saved/" + (savedFiles.length + 1) + "-" + path.basename(tempFilePath);
      files.set(savedFilePath, files.get(tempFilePath) || 1024);
      savedFiles.push(savedFilePath);
      success({ savedFilePath });
    },
    getFileInfo({ filePath, success }) {
      success({ size: files.get(filePath) || 1000 });
    }
  };

  const wx = withWx
    ? {
        getFileSystemManager: () => fsManager,
        getPrivacySetting: ({ success }) => success?.({ needAuthorization: true, privacyContractName: "《测试隐私指引》" }),
        onNeedPrivacyAuthorization: (cb) => {
          privacyListener = cb;
        },
        openPrivacyContract: ({ success }) => success?.(),
        getRealtimeLogManager: () => ({
          info: (...args) => logs.info.push(args),
          warn: (...args) => logs.warn.push(args),
          error: (...args) => logs.error.push(args)
        }),
        downloadFile(options) {
          currentConcurrentDownloads += 1;
          peakConcurrentDownloads = Math.max(peakConcurrentDownloads, currentConcurrentDownloads);
          assert.ok(currentConcurrentDownloads <= maxConcurrentCap, `Concurrent downloads exceeded ${maxConcurrentCap}: ${currentConcurrentDownloads}`);
          downloadQueue.push({
            url: options.url,
            complete(ok = true) {
              currentConcurrentDownloads -= 1;
              if (ok) options.success({ statusCode: 200, tempFilePath: "/wx/tmp/" + encodeURIComponent(options.url) });
              else options.fail(new Error("download failed"));
            }
          });
        }
      }
    : undefined;

  const uni = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync(key, value) {
      if (failStorageWriteKeys.has(key)) throw new Error("storage quota exceeded");
      storage.set(key, structuredClone(value));
    },
    removeStorageSync: (key) => storage.delete(key),
    removeSavedFile: ({ filePath }) => {
      files.delete(filePath);
      unlinked.push(filePath);
    },
    saveFile({ tempFilePath, success }) {
      const savedFilePath = "/uni/saved/" + (savedFiles.length + 1);
      files.set(savedFilePath, 1024);
      savedFiles.push(savedFilePath);
      success({ savedFilePath });
    },
    showModal: (opt) => modals.push(opt),
    showToast() {},
    showShareMenu() {},
    hideShareMenu() {}
  };

  function load(file) {
    if (modules.has(file)) return modules.get(file).exports;
    const module = { exports: {} };
    modules.set(file, module);
    const source = fs.readFileSync(file, "utf8");
    const code = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }
    }).outputText;

    const requireLocal = (id) => {
      if (id === "vue") return require("vue");
      if (id === "@dcloudio/uni-app") {
        return new Proxy({}, { get: () => () => {} });
      }
      if (id.startsWith("@/")) {
        return load(path.join(srcRoot, id.slice(2) + ".ts"));
      }
      return require(id);
    };

    const ctx = {
      module,
      exports: module.exports,
      require: requireLocal,
      uni,
      console: { log() {}, warn() {}, error() {} },
      Date,
      Math,
      JSON,
      setTimeout: (fn, ms) => {
        timers.set(++timerId, { fn, ms });
        return timerId;
      },
      clearTimeout: (id) => timers.delete(id),
      getCurrentPages: () => [{ route: "pages/index/index" }]
    };
    if (wx) ctx.wx = wx;
    ctx.globalThis = ctx;

    vm.runInNewContext(code, ctx, { filename: file });
    return module.exports;
  }

  return {
    storage,
    files,
    unlinked,
    savedFiles,
    logs,
    modals,
    failStorageWriteKeys,
    downloadQueue,
    getPeakDownloads: () => peakConcurrentDownloads,
    getPrivacyListener: () => privacyListener,
    load: (rel) => load(path.join(srcRoot, rel))
  };
}

(async () => {
  // 1. Dead Pinia zombie stores removed & package.json / manifest checks
  assert.equal(fs.existsSync(path.join(srcRoot, "stores")), false, "Unused src/stores directory must be removed");
  const mainTs = fs.readFileSync(path.join(srcRoot, "main.ts"), "utf8");
  assert.equal(mainTs.includes("pinia"), false, "src/main.ts must not initialize unused Pinia runtime");

  const manifest = JSON.parse(fs.readFileSync(path.join(srcRoot, "manifest.json"), "utf8"));
  assert.equal(manifest["mp-weixin"].__usePrivacyCheck__, true, "manifest.json must enable __usePrivacyCheck__");

  // 2. Verify PrivacySheet mounted on all 5 recording / file-import pages
  const privacyPages = [
    "pkg-speaking/record/index.vue",
    "pkg-buddy/index/index.vue",
    "pkg-buddy/story-recorder/index.vue",
    "pkg-speech/index/index.vue",
    "pkg-reading/recordings/index.vue"
  ];
  for (const rel of privacyPages) {
    const src = fs.readFileSync(path.join(srcRoot, rel), "utf8");
    assert.ok(src.includes("<PrivacySheet"), `Missing <PrivacySheet> in ${rel}`);
  }

  // 3. Verify 100% route share-title coverage in usePageShare.ts
  const shareRuntime = createRuntime();
  const shareMod = shareRuntime.load("composables/usePageShare.ts");
  const pagesJson = JSON.parse(fs.readFileSync(path.join(srcRoot, "pages.json"), "utf8"));
  const allRoutes = [
    ...pagesJson.pages.map((p) => p.path),
    ...pagesJson.subPackages.flatMap((pkg) => pkg.pages.map((p) => `${pkg.root}/${p.path}`))
  ];
  for (const route of allRoutes) {
    assert.ok(shareMod.PAGE_SHARE_TITLES[route], `Missing share title in usePageShare.ts for route: ${route}`);
  }

  // 4. Verify storageRegistry has no cross-subpackage imports & wipes all learning+ugc keys + audio files
  const registrySource = fs.readFileSync(path.join(srcRoot, "services/storageRegistry.ts"), "utf8");
  assert.equal(/@\/pkg-/.test(registrySource), false, "storageRegistry.ts must not import from subpackages");

  const r1 = createRuntime();
  const registry = r1.load("services/storageRegistry.ts");
  const progress = r1.load("services/progressService.ts");
  const cartown = r1.load("services/cartownProgressService.ts");
  assert.equal(registry.STORAGE_REGISTRY.length, 17, "Expected 17 registered storage keys");

  r1.files.set("wxfile://usr/rec-1.mp3", 2048);
  r1.files.set("wxfile://usr/story-1.mp3", 4096);
  r1.files.set("wxfile://usr/draft-1.mp3", 1024);

  progress.saveRepeatRecord({ bookId: "book_red_car_001", sentence: "Hi", audioUrl: "wxfile://usr/rec-1.mp3", durationSeconds: 2 });
  progress.saveRepeatRecord({ bookId: "book_red_car_001", sentence: "Remote", audioUrl: "https://example.com/a.mp3", durationSeconds: 2 });
  progress.flushLearningState();
  cartown.addCartownStar(5);
  cartown.flushCartownProgress();

  for (const spec of registry.STORAGE_REGISTRY) {
    if (!r1.storage.has(spec.key)) {
      if (spec.key === "cartown_story_library_v1") {
        r1.storage.set(spec.key, [{ id: "s1", recording: { filePath: "wxfile://usr/story-1.mp3", durationSeconds: 5 } }]);
      } else if (spec.key === "cartown_speech_draft_v1") {
        r1.storage.set(spec.key, { tempFilePath: "wxfile://usr/draft-1.mp3" });
      } else {
        r1.storage.set(spec.key, spec.key === "cartown_audio_volume" ? 0.6 : { test: true });
      }
    }
  }

  const snapshot = registry.exportSyncSnapshot("child-alpha");
  assert.ok(snapshot.some((item) => item.profileId === "child-alpha" && item.schemaVersion === 1));
  const summaryBefore = registry.getLocalDataSummary();
  assert.equal(summaryBefore.recordingCount, 2);
  assert.equal(summaryBefore.storyCount, 1);

  const wipeResult = registry.wipeAllLearningData();
  assert.equal(wipeResult.removedKeys.length, 15, "Must remove all 15 learning and ugc storage keys");
  for (const spec of registry.STORAGE_REGISTRY) {
    if (spec.category === "learning" || spec.category === "ugc") {
      assert.equal(r1.storage.has(spec.key), false, `Expected cleared key: ${spec.key}`);
    } else {
      assert.equal(r1.storage.has(spec.key), true, `Must preserve preference/cache key: ${spec.key}`);
    }
  }
  assert.ok(r1.unlinked.includes("wxfile://usr/rec-1.mp3"));
  assert.ok(r1.unlinked.includes("wxfile://usr/story-1.mp3"));
  assert.ok(r1.unlinked.includes("wxfile://usr/draft-1.mp3"));
  assert.equal(r1.unlinked.includes("https://example.com/a.mp3"), false, "Must never attempt to unlink HTTPS URLs");
  assert.equal(cartown.getCartownProgress().stars, 0, "wipeAllLearningData must reset cartown memory cache");

  // 5. Verify progressService 30-record retention + repairExisting file eviction GC
  const r2 = createRuntime();
  const prog2 = r2.load("services/progressService.ts");
  for (let i = 0; i < 32; i += 1) {
    const p = `/saved/r-${i}.mp3`;
    r2.files.set(p, 512);
    prog2.saveRepeatRecord({ bookId: "book_a", sentence: `Sentence ${i}`, audioUrl: p, durationSeconds: 2 });
  }
  assert.equal(prog2.getRepeatRecords().length, 30);
  assert.ok(r2.unlinked.includes("/saved/r-0.mp3") && r2.unlinked.includes("/saved/r-1.mp3"), "Evicted oldest records unlink local audio files");
  const targetRec = prog2.getRepeatRecords()[0];
  prog2.mergeRepeatRecords([{ ...targetRec, audioUrl: "/saved/repaired.mp3" }], true);
  assert.ok(r2.unlinked.includes(targetRec.audioUrl), "Replaced audioUrl during repair unlinks superseded audio file");

  // 6. Verify mediaCacheService concurrency cap (<= 4), storage quota safety, and trimMediaCache(0.5)
  const r3 = createRuntime({ maxConcurrentCap: 4 });
  const cache = r3.load("services/mediaCacheService.ts");
  assert.equal(cache.MAX_CONCURRENT_DOWNLOADS, 4);
  const items = Array.from({ length: 10 }, (_, idx) => ({ source: `https://media.test/item-${idx}.png`, kind: "image" }));
  const preloadPromise = cache.preloadCachedMedia(items);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(r3.downloadQueue.length, 4, "At most 4 downloads start concurrently");
  while (r3.downloadQueue.length > 0) {
    const task = r3.downloadQueue.shift();
    task.complete(true);
    await Promise.resolve();
    await Promise.resolve();
  }
  await preloadPromise;
  assert.ok(r3.getPeakDownloads() <= 4, "Peak concurrent downloads never exceeded 4");
  assert.equal(Object.keys(r3.storage.get("cartown_media_cache_index").entries).length, 10);

  r3.failStorageWriteKeys.add("cartown_media_cache_index");
  cache.trimMediaCache(0.5); // Must not throw even if persistIndex hits storage quota!
  r3.failStorageWriteKeys.clear();
  const remainingFiles = [...r3.files.keys()].filter((k) => k.startsWith("/wx/saved/"));
  assert.ok(remainingFiles.length <= 5, `trimMediaCache(0.5) expected <=5 remaining saved files, got ${remainingFiles.length}`);

  // 7. Verify privacyService listener queueing and resolve semantics
  const r4 = createRuntime();
  const privacy = r4.load("services/privacyService.ts");
  privacy.initPrivacyAuthorizationListener();
  assert.equal(privacy.privacyState.contractName, "《测试隐私指引》");
  const resolutions = [];
  r4.getPrivacyListener()((res) => resolutions.push(res), { referrer: "wx.startRecord" });
  r4.getPrivacyListener()((res) => resolutions.push(res), { referrer: "wx.chooseMessageFile" });
  assert.equal(privacy.privacyState.visible, true);
  privacy.agreePrivacyAuthorization("agree-privacy-btn");
  assert.equal(privacy.privacyState.visible, false);
  assert.deepEqual(JSON.parse(JSON.stringify(resolutions)), [
    { buttonId: "agree-privacy-btn", event: "agree" },
    { buttonId: "agree-privacy-btn", event: "agree" }
  ]);
  const declineResolutions = [];
  privacy.triggerPrivacyAuthorizationForTest((res) => declineResolutions.push(res));
  assert.equal(privacy.privacyState.visible, true);
  privacy.disagreePrivacyAuthorization();
  assert.deepEqual(JSON.parse(JSON.stringify(declineResolutions)), [{ event: "disagree" }]);

  // 8. Verify parentGate challenge & session window
  const gateRuntime = createRuntime();
  const gate = gateRuntime.load("utils/parentGate.ts");
  gate.lockParentGate();
  assert.equal(gate.isParentGateUnlocked(1000), false);
  const challenge = gate.createParentGateChallenge();
  assert.equal(challenge.options.length, 4);
  assert.equal(new Set(challenge.options).size, 4);
  assert.ok(challenge.options.includes(challenge.answer));
  const wrongOption = challenge.options.find((opt) => opt !== challenge.answer);
  assert.equal(gate.verifyParentGateAnswer(challenge, wrongOption, 1000), false);
  assert.equal(gate.isParentGateUnlocked(1000), false);
  assert.equal(gate.verifyParentGateAnswer(challenge, challenge.answer, 1000), true);
  assert.equal(gate.isParentGateUnlocked(1000 + 60_000), true);
  assert.equal(gate.isParentGateUnlocked(1000 + 6 * 60_000), false);

  // 9. Verify loggerService ring buffer & entitlementService seam
  const opsRuntime = createRuntime();
  const logger = opsRuntime.load("services/loggerService.ts");
  logger.clearRecentLogs();
  for (let i = 0; i < 75; i += 1) {
    logger.logInfo("test.tag", `Message ${i}`, { i });
  }
  logger.logError("test.err", "Boom", new Error("failure"));
  const recentLogs = logger.getRecentLogs();
  assert.equal(recentLogs.length, 60, "Ring buffer must stay bounded at 60 entries");
  assert.equal(recentLogs.at(-1).level, "error");
  assert.equal(opsRuntime.logs.info.length, 75);
  assert.equal(opsRuntime.logs.error.length, 1);

  const entitlement = opsRuntime.load("services/entitlementService.ts");
  assert.equal(entitlement.getCurrentTier(), "free");
  assert.equal(entitlement.canAccessContent("book", "book_red_car_001").allowed, true);
  entitlement.registerEntitlementProvider({
    getTier: () => "member",
    checkAccess: (domain) => ({ allowed: domain !== "space", tier: "member", reason: "preview" }),
    isFeatureEnabled: (flag) => flag === "cloud-sync"
  });
  assert.equal(entitlement.getCurrentTier(), "member");
  assert.equal(entitlement.canAccessContent("space").allowed, false);
  assert.equal(entitlement.isFeatureEnabled("cloud-sync"), true);
  entitlement.registerEntitlementProvider(null);
  assert.equal(entitlement.getCurrentTier(), "free");

  // 10. Verify recordService prefers wx.getFileSystemManager().saveFile when present
  const recRuntime = createRuntime();
  const recSvc = recRuntime.load("services/recordService.ts");
  const wxSaved = await recSvc.saveRecordFile("/tmp/mic.mp3");
  assert.match(wxSaved, /^\/wx\/saved\//);

  console.log("Enterprise foundation checks passed: 17 storage keys & GC, bounded media downloads, WeChat privacy auth, parent gate, logger ring buffer, entitlement seam, share routes & Pinia cleanup.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
