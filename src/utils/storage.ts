import { readonly, ref } from "vue";

const pendingWrites = new Map<string, unknown>();
const pendingCount = ref(0);
export const unsavedStorageCount = readonly(pendingCount);

export function getStorage<T>(key: string, fallback?: T): T | undefined {
  if (pendingWrites.has(key)) return pendingWrites.get(key) as T;
  try {
    const value = uni.getStorageSync(key);
    return value === undefined || value === null || value === "" ? fallback : (value as T);
  } catch (error) {
    console.warn(`Failed to read storage key: ${key}`, error);
    return fallback;
  }
}

export function setStorage<T>(key: string, value: T): boolean {
  try {
    uni.setStorageSync(key, value);
    pendingWrites.delete(key);
    pendingCount.value = pendingWrites.size;
    return true;
  } catch (error) {
    pendingWrites.set(key, value);
    pendingCount.value = pendingWrites.size;
    console.warn(`Failed to write storage key: ${key}`, error);
    return false;
  }
}

export function retryStorageWrites(): boolean {
  for (const [key, value] of [...pendingWrites]) setStorage(key, value);
  return pendingWrites.size === 0;
}

export function removeStorage(key: string): void {
  try {
    uni.removeStorageSync(key);
    pendingWrites.delete(key);
    pendingCount.value = pendingWrites.size;
  } catch (error) {
    console.warn(`Failed to remove storage key: ${key}`, error);
  }
}

interface UnlinkFsManager {
  unlink?: (options: { filePath: string; success?: () => void; fail?: () => void }) => void;
  unlinkSync?: (filePath: string) => void;
}

function getWxFsManager(): UnlinkFsManager | undefined {
  const runtime = globalThis as { wx?: { getFileSystemManager?: () => UnlinkFsManager } };
  return runtime.wx?.getFileSystemManager?.();
}

export function isLocalSavedFilePath(filePath: unknown): filePath is string {
  if (typeof filePath !== "string" || filePath.length === 0) return false;
  if (/^(?:data:|blob:|cloud:|https:\/\/)/i.test(filePath)) return false;
  if (/^http:\/\/(?!(?:usr|store)\/)/i.test(filePath)) return false;
  if (/^\/(?:static|pkg-[a-z0-9-]+\/static)\//i.test(filePath)) return false;
  return true;
}

export function removeSavedAudioFile(filePath: unknown): boolean {
  if (!isLocalSavedFilePath(filePath)) return false;
  try {
    const fsManager = getWxFsManager();
    if (fsManager?.unlink) {
      fsManager.unlink({ filePath, fail: () => {} });
      return true;
    }
    if (fsManager?.unlinkSync) {
      fsManager.unlinkSync(filePath);
      return true;
    }
    if (typeof uni !== "undefined" && typeof uni.removeSavedFile === "function") {
      uni.removeSavedFile({ filePath, fail: () => {} });
      return true;
    }
  } catch {
    // Ignore already-deleted or inaccessible local files.
  }
  return false;
}
