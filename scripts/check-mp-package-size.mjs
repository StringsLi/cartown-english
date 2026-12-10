import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const outputRoot = process.argv[2] ? path.resolve(process.argv[2]) : path.join(process.cwd(), "dist", "build", "mp-weixin");
const appConfig = JSON.parse(await readFile(path.join(outputRoot, "app.json"), "utf8"));
const packageRoots = (appConfig.subPackages || []).map((item) => item.root);
const packageLimit = 2 * 1024 * 1024;
const mainPackageLimit = 1.5 * 1024 * 1024;
// Use decimal KB so a file never slips between 200,000 and 204,800 bytes.
const mediaLimit = 200_000;
const mediaExtensions = new Set([".png", ".bmp", ".jpg", ".jpeg", ".gif", ".webp", ".mp3", ".wav", ".m4a", ".aac"]);
const forbiddenMainFiles = [
  "mock/bestSellingCars.js",
  "services/recordArchiveService.js"
];
const packageSizes = new Map();
const outputFiles = await listFiles(outputRoot);

// uni-app emits WXSS, but the native parser can still reject a selector.
const macCompiler = "/Applications/wechatwebdevtools.app/Contents/Resources/app.asar.unpacked/node_modules/wcc-exec/wcsc";
const compiler = process.env.WCSC_BIN || (existsSync(macCompiler) ? macCompiler : "wcsc");
const styles = outputFiles.filter(file => file.endsWith(".wxss"))
  .map(file => "./" + path.relative(outputRoot, file).split(path.sep).join("/"));
const wxss = spawnSync(compiler, ["-pc", String(styles.length), ...styles], {
  cwd: outputRoot, stdio: ["ignore", "ignore", "inherit"]
});
if (wxss.error?.code === "ENOENT" && !process.env.WCSC_BIN) {
  console.log("Native WXSS check skipped (wcsc unavailable).");
} else {
  if (wxss.error) throw wxss.error;
  if (wxss.status !== 0) throw new Error("Native WXSS compilation failed.");
  console.log(`Native WXSS compilation passed: ${styles.length} stylesheets.`);
}

packageSizes.set("main", await directorySize(outputRoot, new Set(packageRoots)));
for (const packageRoot of packageRoots) {
  packageSizes.set(packageRoot, await directorySize(path.join(outputRoot, packageRoot)));
}

let hasQualityFailure = false;
const totalBytes = [...packageSizes.values()].reduce((sum, bytes) => sum + bytes, 0);
console.log(`total: ${(totalBytes / 1024 / 1024).toFixed(3)} MiB`);
if (totalBytes >= 20 * 1024 * 1024) {
  console.error("Combined mini program packages must be smaller than 20 MiB.");
  hasQualityFailure = true;
}
for (const [name, bytes] of packageSizes) {
  const size = (bytes / 1024 / 1024).toFixed(3);
  console.log(`${name}: ${size} MiB`);
  const limit = name === "main" ? mainPackageLimit : packageLimit;
  if (bytes >= limit) {
    console.error(`${name} must be smaller than ${name === "main" ? "1.5" : "2"} MiB.`);
    hasQualityFailure = true;
  }
}

for (const relativePath of forbiddenMainFiles) {
  try {
    await stat(path.join(outputRoot, ...relativePath.split("/")));
    console.error(`Unused main-package module detected: ${relativePath}`);
    hasQualityFailure = true;
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

// 录音服务现在由 App 在切后台时停止录制/回放，放在主包供页面共享。
// 仍检查主包的服务是否有真实入口引用，避免旧构建残留被打包。
try {
  await stat(path.join(outputRoot, "services", "recordService.js"));
  const appJs = await readFile(path.join(outputRoot, "app.js"), "utf8");
  if (!/require\(["']\.\/services\/recordService\.js["']\)/.test(appJs)) {
    console.error("Unused main-package module detected: services/recordService.js");
    hasQualityFailure = true;
  }
} catch (error) {
  if (error?.code !== "ENOENT") throw error;
}

let mediaCount = 0;
let largestMedia = { path: "", bytes: 0 };
for (const filePath of outputFiles) {
  if (!mediaExtensions.has(path.extname(filePath).toLowerCase())) continue;
  const bytes = (await stat(filePath)).size;
  mediaCount++;
  if (bytes > largestMedia.bytes) largestMedia = { path: path.relative(outputRoot, filePath), bytes };
  if (bytes > mediaLimit) {
    console.error(`Media exceeds 200 KB (${mediaLimit} bytes): ${path.relative(outputRoot, filePath)} (${bytes} bytes)`);
    hasQualityFailure = true;
  }
}
console.log(`media: ${mediaCount} files, largest ${largestMedia.bytes} bytes (${largestMedia.path}); limit ${mediaLimit} bytes`);

for (const filePath of outputFiles.filter((item) => path.extname(item) === ".js")) {
  const content = await readFile(filePath, "utf8");
  if (/\bwx(?:\$\d+)?\.loadSubpackage\b/.test(content)) {
    console.error(`Mini-game-only API in mini-program output: ${path.relative(outputRoot, filePath)}`);
    hasQualityFailure = true;
  }
  for (const call of content.matchAll(/require\.async\(["']([^"']+)["']\)/g)) {
    const resolved = path.resolve(path.dirname(filePath), call[1]);
    if (!outputFiles.includes(resolved)) {
      console.error(`Async module missing after bundling: ${path.relative(outputRoot, filePath)} -> ${call[1]}`);
      hasQualityFailure = true;
    }
  }
  const requirePattern = /require\(["']([^"']+)["']\)/g;
  let match;
  while ((match = requirePattern.exec(content))) {
    const request = match[1];
    const prefix = content.slice(Math.max(0, match.index - 40), match.index);
    if (!request.startsWith(".") || /Promise\.resolve\(\)\.then\(\(\)=>\s*$/.test(prefix)) continue;

    const resolved = path.resolve(path.dirname(filePath), request);
    const relative = path.relative(outputRoot, resolved).split(path.sep).join("/");
    const targetPackage = packageRoots.find((root) => relative === root || relative.startsWith(`${root}/`));
    const ownerPackage = packageOf(filePath);
    if (targetPackage && targetPackage !== ownerPackage) {
      console.error(`${ownerPackage || "Main-package"} JS synchronously requires ${targetPackage}: ${path.relative(outputRoot, filePath)} -> ${request}`);
      hasQualityFailure = true;
    }
  }
}

if (hasQualityFailure) process.exit(1);

function packageOf(filePath) {
  const relative = path.relative(outputRoot, filePath).split(path.sep).join("/");
  return packageRoots.find(root => relative === root || relative.startsWith(`${root}/`));
}

async function directorySize(directory, excludedTopLevelDirectories = new Set()) {
  const entries = await readdir(directory, { withFileTypes: true });
  let total = 0;

  for (const entry of entries) {
    if (entry.isDirectory() && excludedTopLevelDirectories.has(entry.name)) continue;
    const entryPath = path.join(directory, entry.name);
    total += entry.isDirectory() ? await directorySize(entryPath) : (await stat(entryPath)).size;
  }

  return total;
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(entryPath));
    else files.push(entryPath);
  }
  return files;
}
