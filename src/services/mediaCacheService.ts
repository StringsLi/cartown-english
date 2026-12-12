import { ensureMediaPackage } from "@/services/packageService";
import { highResolutionAsset, isCloudAsset } from "@/services/assetService";
import { ensureCloudInitialized } from "@/services/cloudService";

type MediaKind = "audio" | "image";

interface CacheEntry {
  path: string;
  size: number;
  lastAccess: number;
  kind: MediaKind;
}

interface CacheIndex {
  version: string;
  entries: Record<string, CacheEntry>;
}

export interface MediaPreloadItem {
  source: string;
  kind: MediaKind;
}

interface CloudTempFile {
  fileID: string;
  tempFileURL: string;
  status: number;
  errMsg?: string;
}

interface FileSystemManagerLike {
  accessSync(path: string): void;
  unlinkSync(path: string): void;
  saveFile(options: {
    tempFilePath: string;
    success(result: { savedFilePath: string }): void;
    fail(error: unknown): void;
  }): void;
  getFileInfo(options: {
    filePath: string;
    success(result: { size: number }): void;
    fail(error: unknown): void;
  }): void;
}

declare const wx: {
  cloud?: {
    getTempFileURL(options: { fileList: string[] }): Promise<{ fileList: CloudTempFile[] }>;
  };
  downloadFile(options: {
    url: string;
    success(result: { statusCode: number; tempFilePath: string }): void;
    fail(error: unknown): void;
  }): unknown;
  getFileSystemManager(): FileSystemManagerLike;
};

const CACHE_VERSION = "explorer-media-2026-07-29-v3";
const CACHE_STORAGE_KEY = "cartown_media_cache_index";
const MAX_CACHE_BYTES = 80 * 1024 * 1024;
export const MAX_CONCURRENT_DOWNLOADS = 4;
const inFlight = new Map<string, Promise<string>>();
let cacheIndex: CacheIndex | null = null;
let cacheGeneration = 0;
let activeDownloads = 0;
const downloadWaiters: Array<() => void> = [];

function releaseDownloadSlot(): void {
  activeDownloads = Math.max(0, activeDownloads - 1);
  while (activeDownloads < MAX_CONCURRENT_DOWNLOADS && downloadWaiters.length > 0) {
    const next = downloadWaiters.shift();
    if (next) next();
  }
}

export async function resolveCachedMedia(source: string, kind: MediaKind): Promise<string> {
  const asset = highResolutionAsset(source);
  if (!asset || (!isCloudAsset(asset) && !/^https?:\/\//i.test(asset))) {
    await ensureMediaPackage(asset);
    return asset;
  }

  if (typeof wx === "undefined") return resolveNetworkUrl(asset);

  const cached = findCachedFile(asset);
  if (cached) {
    touchEntry(asset);
    return cached as string;
  }

  const pending = inFlight.get(asset);
  if (pending) {
    return await (pending as Promise<string>);
  }

  const request = downloadAndCache(asset, kind)
    .catch(async (error) => {
      console.warn("Media cache download failed; using network URL.", error);
      return resolveNetworkUrl(asset);
    })
    .finally(() => {
      if (inFlight.get(asset) === request) inFlight.delete(asset);
    });

  inFlight.set(asset, request);
  return request;
}

export async function preloadCachedMedia(items: MediaPreloadItem[]): Promise<void> {
  const uniqueItems = [...new Map(
    items.filter((item) => item.source).map((item) => [`${item.kind}:${item.source}`, item])
  ).values()];

  await Promise.allSettled(
    uniqueItems.map((item) => resolveCachedMedia(item.source, item.kind))
  );
}

export function clearMediaCache(): void {
  cacheGeneration += 1;
  inFlight.clear();
  const index = getCacheIndex();
  for (const entry of Object.values(index.entries)) {
    removeSavedFile(entry.path);
  }
  cacheIndex = { version: CACHE_VERSION, entries: {} };
  persistIndex();
}

export function trimMediaCache(retainRatio = 0.5): void {
  if (typeof wx === "undefined") return;
  const ratio = Math.max(0, Math.min(1, retainRatio));
  const index = getCacheIndex();
  const totalBytes = Object.values(index.entries).reduce((sum, entry) => sum + entry.size, 0);
  evictOldestFiles(Math.floor(totalBytes * ratio));
}

async function downloadAndCache(asset: string, kind: MediaKind): Promise<string> {
  const generation = cacheGeneration;
  const downloadUrl = await resolveNetworkUrl(asset);
  if (generation !== cacheGeneration) return downloadUrl;
  const tempFilePath = await downloadFile(downloadUrl);
  if (generation !== cacheGeneration) return downloadUrl;
  let savedFilePath: string;

  try {
    savedFilePath = await saveFile(tempFilePath);
  } catch {
    if (generation !== cacheGeneration) return downloadUrl;
    const currentTotal = Object.values(getCacheIndex().entries).reduce((sum, entry) => sum + entry.size, 0);
    const targetBytes = Math.min(Math.floor(MAX_CACHE_BYTES / 2), Math.floor(currentTotal / 2));
    evictOldestFiles(targetBytes, currentTotal > 0 ? 1 : 0);
    savedFilePath = await saveFile(tempFilePath);
  }

  const size = await fileSize(savedFilePath);
  if (generation !== cacheGeneration || size > MAX_CACHE_BYTES) { removeSavedFile(savedFilePath); return downloadUrl; }
  const index = getCacheIndex();
  index.entries[asset] = {
    path: savedFilePath,
    size,
    lastAccess: Date.now(),
    kind
  };
  enforceCacheLimit();
  persistIndex();
  return index.entries[asset]?.path ?? downloadUrl;
}

async function resolveNetworkUrl(asset: string): Promise<string> {
  if (!isCloudAsset(asset)) {
    return asset;
  }
  if (typeof wx === "undefined" || !wx.cloud) {
    throw new Error("WeChat CloudBase is unavailable.");
  }

  ensureCloudInitialized();
  const result = await wx.cloud.getTempFileURL({ fileList: [asset] });
  const file = result.fileList[0];
  if (!file || file.status !== 0 || !file.tempFileURL) {
    throw new Error(file?.errMsg || "CloudBase did not return a download URL.");
  }
  return file.tempFileURL;
}

function downloadFile(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const startDownload = () => {
      activeDownloads += 1;
      let settled = false;
      const finishSlot = () => {
        if (settled) return;
        settled = true;
        releaseDownloadSlot();
      };
      try {
        wx.downloadFile({
          url,
          success(result) {
            finishSlot();
            if (result.statusCode >= 200 && result.statusCode < 300 && result.tempFilePath) {
              resolve(result.tempFilePath);
            } else {
              reject(new Error(`Media download failed with HTTP ${result.statusCode}.`));
            }
          },
          fail(error) {
            finishSlot();
            reject(error);
          }
        });
      } catch (error) {
        finishSlot();
        reject(error);
      }
    };

    if (activeDownloads < MAX_CONCURRENT_DOWNLOADS) {
      startDownload();
    } else {
      downloadWaiters.push(startDownload);
    }
  });
}

function saveFile(tempFilePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().saveFile({
      tempFilePath,
      success: (result) => resolve(result.savedFilePath),
      fail: reject
    });
  });
}

function fileSize(filePath: string): Promise<number> {
  return new Promise((resolve) => {
    wx.getFileSystemManager().getFileInfo({
      filePath,
      success: (result) => resolve(result.size || 0),
      fail: () => resolve(0)
    });
  });
}

function getCacheIndex(): CacheIndex {
  if (cacheIndex) {
    return cacheIndex;
  }

  let stored: CacheIndex | undefined;
  try {
    stored = uni.getStorageSync(CACHE_STORAGE_KEY) as CacheIndex | undefined;
  } catch (error) {
    console.warn("Unable to read media cache index.", error);
    stored = undefined;
  }
  if (stored?.version === CACHE_VERSION && stored.entries) {
    cacheIndex = stored;
    return cacheIndex;
  }

  if (stored?.entries) {
    for (const entry of Object.values(stored.entries)) {
      removeSavedFile(entry.path);
    }
  }

  cacheIndex = { version: CACHE_VERSION, entries: {} };
  persistIndex();
  return cacheIndex;
}

function findCachedFile(asset: string): string | null {
  const entry = getCacheIndex().entries[asset];
  if (!entry) {
    return null;
  }

  try {
    wx.getFileSystemManager().accessSync(entry.path);
    return entry.path;
  } catch {
    delete getCacheIndex().entries[asset];
    persistIndex();
    return null;
  }
}

function touchEntry(asset: string): void {
  const entry = getCacheIndex().entries[asset];
  if (!entry || Date.now() - entry.lastAccess < 60_000) {
    return;
  }
  entry.lastAccess = Date.now();
  persistIndex();
}

function enforceCacheLimit(): void {
  const total = Object.values(getCacheIndex().entries).reduce((sum, entry) => sum + entry.size, 0);
  if (total > MAX_CACHE_BYTES) {
    evictOldestFiles(MAX_CACHE_BYTES * 0.8);
  }
}

function evictOldestFiles(targetBytes: number, minEvictCount = 0): void {
  const index = getCacheIndex();
  const entries = Object.entries(index.entries).sort(([, first], [, second]) => first.lastAccess - second.lastAccess);
  let total = entries.reduce((sum, [, entry]) => sum + entry.size, 0);
  let evicted = 0;

  for (const [asset, entry] of entries) {
    if (total <= targetBytes && evicted >= minEvictCount) {
      break;
    }
    removeSavedFile(entry.path);
    total -= entry.size;
    evicted += 1;
    delete index.entries[asset];
  }
  persistIndex();
}

function removeSavedFile(path: string): void {
  try {
    wx.getFileSystemManager().unlinkSync(path);
  } catch {
    // The client may already have cleared this cached file.
  }
}

function persistIndex(): void {
  if (!cacheIndex) return;
  try {
    uni.setStorageSync(CACHE_STORAGE_KEY, cacheIndex);
  } catch (error) {
    console.warn("Unable to persist media cache index.", error);
  }
}

export function invalidateCachedMedia(source: string): void {
  if (typeof wx === "undefined") return;
  const asset = highResolutionAsset(source);
  if (!isCloudAsset(asset) && !/^https?:\/\//i.test(asset)) return;
  const entry = getCacheIndex().entries[asset];
  if (!entry) return;
  removeSavedFile(entry.path); delete getCacheIndex().entries[asset]; persistIndex();
}
