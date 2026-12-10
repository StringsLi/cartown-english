// Generate short English demonstrations using the installed macOS Samantha voice.
// Encoded as compact mono 24 kHz 32 kbps MP3 for consistent iOS/Android WeChat playback.
import { readFile, mkdir, mkdtemp, rm, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
const root = process.cwd();
const source = await readFile(path.join(root, "src/pkg-family/catalog.ts"), "utf8");
const steps = [...source.matchAll(/\{ id: "([^"]+)", english: "([^"]+)", chinese:/g)];
if (steps.length !== 18) throw new Error("Expected all 18 routine phrases.");
const output = path.join(root, "src/pkg-family/static/audio");
await mkdir(output, { recursive: true });
const temporary = await mkdtemp(path.join(tmpdir(), "cartown-routines-"));
const run = (command, args) => { const result = spawnSync(command, args, { stdio: "inherit" }); if (result.error || result.status !== 0) throw result.error || new Error(command + " failed"); };
try {
  for (const [, id, text] of steps) {
    const target = path.join(output, id + ".mp3");
    const intermediate = path.join(temporary, id + ".aiff");
    run("/usr/bin/say", ["-v", "Samantha", "-r", "145", "-o", intermediate, text]);
    run("ffmpeg", ["-v", "error", "-y", "-i", intermediate, "-ac", "1", "-c:a", "libmp3lame", "-ar", "24000", "-b:a", "32k", "-id3v2_version", "3", target]);
    const bytes = (await stat(target)).size;
    const mp3 = await readFile(target);
    if (bytes < 1024 || bytes > 200 * 1024 || mp3.toString("ascii", 0, 3) !== "ID3") throw new Error("Empty or oversized speech: " + id);
    console.log(`${id}: ${bytes} bytes`);
  }
} finally { await rm(temporary, { recursive: true, force: true }); }
