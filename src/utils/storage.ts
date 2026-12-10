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

export function getLocalFileSystem() {
  const native = typeof wx !== "undefined" ? wx.getFileSystemManager?.() : undefined;
  return native ?? uni.getFileSystemManager?.();
}

export function removeLocalFile(filePath: string): void {
  if (typeof filePath !== "string" || !filePath || filePath.startsWith("data:")) return;
  const userRoot = typeof wx !== "undefined" && wx.env?.USER_DATA_PATH;
  if (/^https?:\/\//i.test(filePath) && !(userRoot && filePath.startsWith(userRoot + "/"))) return;
  try {
    const fsManager = getLocalFileSystem();
    if (fsManager && typeof fsManager.unlink === "function") {
      fsManager.unlink({ filePath, fail: () => {} });
      return;
    }
    if (typeof uni.removeSavedFile === "function") {
      uni.removeSavedFile({ filePath, fail: () => {} });
    }
  } catch {
    // Local file may already be cleaned up.
  }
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
