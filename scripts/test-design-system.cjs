const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const srcRoot = path.join(root, "src");

function walk(dir, ext) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full, ext));
    else if (!ext || ext.some((item) => entry.name.endsWith(item))) results.push(full);
  }
  return results;
}

// 1. Verify docs/DESIGN_SYSTEM.md exists and is substantial
const docPath = path.join(root, "docs", "DESIGN_SYSTEM.md");
assert.ok(fs.existsSync(docPath), "Missing docs/DESIGN_SYSTEM.md");
const docContent = fs.readFileSync(docPath, "utf8");
assert.ok(Buffer.byteLength(docContent, "utf8") > 1500, "docs/DESIGN_SYSTEM.md must be > 1500 bytes");

// 2. Verify required Tier 1/2 tokens and legacy aliases in src/styles/variables.scss
const variablesContent = fs.readFileSync(path.join(srcRoot, "styles", "variables.scss"), "utf8");
const requiredScssTokens = [
  "$color-bg-canvas",
  "$color-bg-surface",
  "$color-bg-subtle",
  "$color-ink",
  "$color-ink-secondary",
  "$color-brand",
  "$color-brand-soft",
  "$color-voice",
  "$color-voice-soft",
  "$color-reward",
  "$color-reward-soft",
  "$color-success",
  "$color-danger",
  "$parent-surface-muted",
  "$touch-min",
  "$touch-child",
  "$color-primary",
  "$color-primary-dark",
  "$color-cream",
  "$color-card",
  "$color-text",
  "$color-muted"
];
for (const token of requiredScssTokens) {
  assert.ok(variablesContent.includes(`${token}:`), `Missing SCSS token in variables.scss: ${token}`);
}

// 3. Verify global CSS custom properties and .page--parent in src/styles/global.scss
const globalContent = fs.readFileSync(path.join(srcRoot, "styles", "global.scss"), "utf8");
const requiredCssVars = [
  "--bg-canvas",
  "--bg-surface",
  "--bg-subtle",
  "--ink",
  "--ink-muted",
  "--brand",
  "--brand-soft",
  "--voice",
  "--voice-soft",
  "--reward",
  "--danger",
  "--line"
];
for (const cssVar of requiredCssVars) {
  assert.ok(globalContent.includes(`${cssVar}:`), `Missing CSS custom property in global.scss: ${cssVar}`);
}
assert.ok(globalContent.includes(".page--parent"), "Missing .page--parent modifier in global.scss");

// 4. Verify zero cyclic CSS custom properties (e.g. --ink: var(--ink)) in any .vue or .scss file
const styleFiles = walk(srcRoot, [".vue", ".scss"]);
const cyclicVarPattern = /--([a-z0-9-]+)\s*:\s*var\(--\1\b/i;
for (const file of styleFiles) {
  const content = fs.readFileSync(file, "utf8");
  const match = cyclicVarPattern.exec(content);
  assert.equal(match, null, `Cyclic CSS custom property found in ${path.relative(root, file)}: ${match?.[0]}`);
}

// 5. Verify all non-dark pages in src/pages.json use #FBF7EF canvas/navigationBar color
const pagesJson = JSON.parse(fs.readFileSync(path.join(srcRoot, "pages.json"), "utf8"));
const pageEntries = [
  ...pagesJson.pages.map((p) => ({ route: p.path, style: p.style || {} })),
  ...pagesJson.subPackages.flatMap((pkg) =>
    pkg.pages.map((p) => ({ route: `${pkg.root}/${p.path}`, style: p.style || {} }))
  )
];
assert.equal(pagesJson.globalStyle?.backgroundColor?.toUpperCase(), "#FBF7EF");
assert.equal(pagesJson.globalStyle?.navigationBarBackgroundColor?.toUpperCase(), "#FBF7EF");
for (const entry of pageEntries) {
  if (entry.route.startsWith("pkg-space/")) continue;
  for (const prop of ["backgroundColor", "navigationBarBackgroundColor"]) {
    if (entry.style[prop]) {
      assert.equal(
        entry.style[prop].toUpperCase(),
        "#FBF7EF",
        `Expected ${entry.route} ${prop} to equal #FBF7EF, found ${entry.style[prop]}`
      );
    }
  }
}

// 6. Verify pkg-buddy pages include PageTopbar and StorageFeedback chrome
for (const buddyPage of ["pkg-buddy/index/index.vue", "pkg-buddy/story-recorder/index.vue"]) {
  const source = fs.readFileSync(path.join(srcRoot, buddyPage), "utf8");
  assert.ok(source.includes("<PageTopbar"), `Missing <PageTopbar> in ${buddyPage}`);
  assert.ok(source.includes("<StorageFeedback"), `Missing <StorageFeedback> in ${buddyPage}`);
}

// 7. Verify all .vue files with <script blocks preserve exact <script setup lang="ts"> formatting
const vueFiles = walk(srcRoot, [".vue"]);
for (const file of vueFiles) {
  const source = fs.readFileSync(file, "utf8");
  if (source.includes("<script")) {
    assert.ok(
      source.includes('<script setup lang="ts">'),
      `Non-standard script setup tag in ${path.relative(root, file)}`
    );
  }
}

// 8. Disallow inline HTML style="... background: #hex" attributes in Vue templates
const inlineHexBackgroundPattern = /\sstyle="[^"]*background\s*:\s*#[0-9a-f]/i;
for (const file of vueFiles) {
  const source = fs.readFileSync(file, "utf8");
  assert.ok(
    !inlineHexBackgroundPattern.test(source),
    `Inline hex background style found in ${path.relative(root, file)}; extract to SCSS class with design tokens`
  );
}

// 9. Prevent regression of sharp 6rpx/8rpx card corners in polished visual modules
const sharpRadiusFiles = [
  "src/pkg-cars/car-learn/index.vue",
  "src/pkg-cars/BestSellingCarPhoto.vue",
  "src/pkg-world/world/index.vue"
];
for (const relPath of sharpRadiusFiles) {
  const source = fs.readFileSync(path.join(root, relPath), "utf8");
  assert.ok(
    !/border-radius:\s*[68]rpx/i.test(source),
    `Sharp 6rpx/8rpx border-radius found in ${relPath}; use design system radius tokens`
  );
}

// 10. Ensure stateful progress/recording pages mount <StorageFeedback
const storageFeedbackPages = [
  "src/pages/index/index.vue",
  "src/pages/books/index.vue",
  "src/pkg-adventure/index/index.vue",
  "src/pkg-adventure/delivery/index.vue",
  "src/pkg-adventure/roleplay/index.vue",
  "src/pkg-buddy/index/index.vue",
  "src/pkg-buddy/story-recorder/index.vue",
  "src/pkg-cars/car-colors/index.vue",
  "src/pkg-cars/car-count/index.vue",
  "src/pkg-cars/car-garage/index.vue",
  "src/pkg-cars/car-learn/index.vue",
  "src/pkg-cars/car-logos/index.vue",
  "src/pkg-cars/car-traffic/index.vue",
  "src/pkg-family/listen/index.vue",
  "src/pkg-learning/playground-game/index.vue",
  "src/pkg-reading/game/index.vue",
  "src/pkg-reading/reader/index.vue",
  "src/pkg-reading/recordings/index.vue",
  "src/pkg-space/body/index.vue",
  "src/pkg-space/index/index.vue",
  "src/pkg-space/quiz/index.vue",
  "src/pkg-speaking/record/index.vue",
  "src/pkg-speech/index/index.vue",
  "src/pkg-user/parent/index.vue",
  "src/pkg-user/profile/index.vue",
  "src/pkg-world/world/index.vue"
];
for (const relPath of storageFeedbackPages) {
  const source = fs.readFileSync(path.join(root, relPath), "utf8");
  assert.ok(
    source.includes("<StorageFeedback"),
    `Missing <StorageFeedback /> feedback banner in stateful page ${relPath}`
  );
}

// 11. Ensure book-detail and reader expose /pkg-reading/game/index
for (const relPath of ["src/pkg-reading/book-detail/index.vue", "src/pkg-reading/reader/index.vue"]) {
  const source = fs.readFileSync(path.join(root, relPath), "utf8");
  assert.ok(
    source.includes("/pkg-reading/game/index"),
    `Missing /pkg-reading/game/index entry link in ${relPath}`
  );
}

// 12. Guard against personal-entity WeChat review trigger phrases across src/
const bannedAuditPhrases = [
  "电台",
  "MUSIC RADIO",
  "FM电台",
  "有声书",
  "故事陪听室",
  "播放列表",
  "定时停止",
  "声音小书架",
  "暗色陪听",
  "阅读打卡",
  "连续打卡"
];
const auditFiles = walk(srcRoot, [".vue", ".ts", ".json"]);
for (const file of auditFiles) {
  const rel = path.relative(root, file);
  const content = fs.readFileSync(file, "utf8");
  for (const phrase of bannedAuditPhrases) {
    assert.ok(
      !content.includes(phrase),
      `Banned WeChat personal-entity review phrase "${phrase}" found in ${rel}`
    );
  }
}

// 13. Guard WXSS compatibility: no 8-digit hex colors or non-100 numeric font-weight
const wxssStyleFiles = walk(srcRoot, [".vue", ".scss", ".css"]);
for (const file of wxssStyleFiles) {
  const rel = path.relative(root, file);
  const content = fs.readFileSync(file, "utf8");
  const hex8 = content.match(/#[0-9a-fA-F]{8}\b/);
  assert.equal(hex8, null, `8-digit hex color "${hex8?.[0]}" found in ${rel}; use rgba() for WXSS compatibility`);
  for (const match of content.matchAll(/font-weight\s*:\s*(\d+)/g)) {
    const weight = Number(match[1]);
    assert.equal(
      weight % 100,
      0,
      `Non-standard numeric font-weight "${weight}" found in ${rel}; use multiples of 100`
    );
  }
}

// 14. Guard WeChat native button width reset & flag-only world view compliance
const globalScss = fs.readFileSync(path.join(srcRoot, "styles", "global.scss"), "utf8");
assert.ok(
  globalScss.includes('button:not([size="mini"])') && globalScss.includes("width: auto"),
  'src/styles/global.scss must reset WeChat native button:not([size="mini"]) width to auto'
);
const worldPage = fs.readFileSync(path.join(srcRoot, "pkg-world", "world", "index.vue"), "utf8");
assert.ok(
  !worldPage.includes("country-view-toggle"),
  "src/pkg-world/world/index.vue must not expose non-standard map toggle (country-view-toggle)"
);

console.log(
  `Design system checks passed: ${requiredScssTokens.length} SCSS tokens, ${requiredCssVars.length} CSS vars, ${pageEntries.length} routes, ${vueFiles.length} Vue components, ${storageFeedbackPages.length} StorageFeedback pages, ${bannedAuditPhrases.length} WeChat audit & WXSS guards verified.`
);
