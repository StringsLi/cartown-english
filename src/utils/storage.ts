import { readonly, ref } from "vue";
declare const wx: { getFileSystemManager?: typeof uni.getFileSystemManager; env?: { USER_DATA_PATH?: string } };

const pendingWrites = new Map<string, { value: unknown; onSaved?: () => void }>();
const pendingCount = ref(0);
export const unsavedStorageCount = readonly(pendingCount);

export function getStorage<T>(key: string, fallback?: T): T | undefined {
  const pending = pendingWrites.get(key);
  if (pending) return pending.value as T;
  try {
    const value = uni.getStorageSync(key);
    return value === undefined || value === null || value === "" ? fallback : (value as T);
  } catch (error) {
    console.warn(`Failed to read storage key: ${key}`, error);
    return fallback;
  }
}

export function setStorage<T>(key: string, value: T, onSaved?: () => void): boolean {
  try {
    uni.setStorageSync(key, value);
  } catch (error) {
    pendingWrites.set(key, { value, onSaved });
    pendingCount.value = pendingWrites.size;
    console.warn(`Failed to write storage key: ${key}`, error);
    return false;
  }
  pendingWrites.delete(key);
  pendingCount.value = pendingWrites.size;
  onSaved?.();
  return true;
}

export function retryStorageWrites(): boolean {
  for (const [key, pending] of [...pendingWrites]) setStorage(key, pending.value, pending.onSaved);
  return pendingWrites.size === 0;
}

export interface LocalFileSystemManager {
  saveFile?: (options: {
    tempFilePath: string;
    success: (result: { savedFilePath: string }) => void;
    fail: (error: unknown) => void;
  }) => void;
  unlink?: (options: { filePath: string; success?: () => void; fail?: () => void }) => void;
  unlinkSync?: (filePath: string) => void;
}

export function getLocalFileSystem(): LocalFileSystemManager | undefined {
  const native = typeof wx !== "undefined" ? wx.getFileSystemManager?.() : undefined;
  if (native) return native as LocalFileSystemManager;
  const runtime = globalThis as { wx?: { getFileSystemManager?: () => LocalFileSystemManager } };
  const fromGlobal = runtime.wx?.getFileSystemManager?.();
  if (fromGlobal) return fromGlobal;
  return typeof uni !== "undefined" ? (uni.getFileSystemManager?.() as LocalFileSystemManager | undefined) : undefined;
}

export function isLocalSavedFilePath(filePath: unknown): filePath is string {
  if (typeof filePath !== "string" || filePath.length === 0) return false;
  if (/^(?:data:|blob:|cloud:)/i.test(filePath)) return false;
  const userRoot = (typeof wx !== "undefined" && wx.env?.USER_DATA_PATH)
    || (globalThis as { wx?: { env?: { USER_DATA_PATH?: string } } }).wx?.env?.USER_DATA_PATH;
  if (userRoot && filePath.startsWith(userRoot + "/")) return true;
  if (/^https:\/\//i.test(filePath)) return false;
  if (/^http:\/\/(?!(?:usr|store)\/)/i.test(filePath)) return false;
  if (/^\/(?:static|pkg-[a-z0-9-]+\/static)\//i.test(filePath)) return false;
  return true;
}

export function removeSavedAudioFile(filePath: unknown): boolean {
  if (!isLocalSavedFilePath(filePath)) return false;
  try {
    const fsManager = getLocalFileSystem();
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

export function removeLocalFile(filePath: string): void {
  removeSavedAudioFile(filePath);
}

export function removeStorage(key: string): boolean {
  try {
    uni.removeStorageSync(key);
    pendingWrites.delete(key);
    pendingCount.value = pendingWrites.size;
    return true;
  } catch (error) {
    console.warn(`Failed to remove storage key: ${key}`, error);
    return false;
  }
}
