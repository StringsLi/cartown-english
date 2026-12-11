import { clearCartownProgress } from "@/services/cartownProgressService";
import { clearLearningData } from "@/services/progressService";
import { getStorage, removeSavedAudioFile, removeStorage } from "@/utils/storage";

export const DEFAULT_PROFILE_ID = "default";

export type StorageCategory = "learning" | "ugc" | "preference" | "cache";

export interface StorageKeySpec {
  key: string;
  category: StorageCategory;
  schemaVersion: number;
  syncable: boolean;
  description: string;
}

export const STORAGE_REGISTRY: readonly StorageKeySpec[] = [
  {
    key: "little_english_book_progress",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "绘本阅读进度、连读打卡、儿童昵称与最近 30 条跟读索引"
  },
  {
    key: "cartown_english_progress",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "主题星星、汽车探索、冒险任务与乐园完成度"
  },
  {
    key: "cartown_playground_learning",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "乐园单词熟悉度、艾宾浩斯复习计划与断点续玩会话"
  },
  {
    key: "cartown_space_learning_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "太阳系行星探索护照与测验进度"
  },
  {
    key: "cartown_life_routines_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "生活情景英语 90 天打卡足迹"
  },
  {
    key: "cartown_listening_queue_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "故事陪听室播放队列、定时与续听位置"
  },
  {
    key: "cartown_daily_speech_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "小小演说家语言偏好与每日完成状态"
  },
  {
    key: "cartown_explored_countries",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "已探索世界国家足迹列表"
  },
  {
    key: "cartown_daily_countries",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "今日探索国家打卡"
  },
  {
    key: "cartown_favorite_words_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: true,
    description: "我的单词本收藏词汇"
  },
  {
    key: "cartown_book_filters_v1",
    category: "learning",
    schemaVersion: 1,
    syncable: false,
    description: "绘本馆最近筛选条件"
  },
  {
    key: "cartown_country_view",
    category: "learning",
    schemaVersion: 1,
    syncable: false,
    description: "世界探索页国旗或地图视图偏好"
  },
  {
    key: "cartown_story_library_v1",
    category: "ugc",
    schemaVersion: 1,
    syncable: true,
    description: "故事录音机原创图文与本地音频索引"
  },
  {
    key: "cartown_speech_draft_v1",
    category: "ugc",
    schemaVersion: 1,
    syncable: false,
    description: "小小演说家未保存草稿暂存"
  },
  {
    key: "cartown_read_along_contexts_v1",
    category: "ugc",
    schemaVersion: 1,
    syncable: false,
    description: "跟读页上下文恢复缓存"
  },
  {
    key: "cartown_audio_volume",
    category: "preference",
    schemaVersion: 1,
    syncable: false,
    description: "全局点读与回听音量设置"
  },
  {
    key: "cartown_media_cache_index",
    category: "cache",
    schemaVersion: 3,
    syncable: false,
    description: "云端音视频本地磁盘缓存索引"
  }
] as const;

export interface SyncEnvelope<T = unknown> {
  profileId: string;
  key: string;
  schemaVersion: number;
  updatedAt: number;
  payload: T;
}

export interface SyncAdapter {
  name: string;
  push(envelopes: SyncEnvelope[]): Promise<void>;
  pull(profileId: string): Promise<SyncEnvelope[]>;
}

let activeSyncAdapter: SyncAdapter | null = null;

export function registerSyncAdapter(adapter: SyncAdapter | null): void {
  activeSyncAdapter = adapter;
}

export function getSyncAdapter(): SyncAdapter | null {
  return activeSyncAdapter;
}

export function exportSyncSnapshot(profileId = DEFAULT_PROFILE_ID): SyncEnvelope[] {
  const now = Date.now();
  const envelopes: SyncEnvelope[] = [];
  for (const spec of STORAGE_REGISTRY) {
    if (!spec.syncable) continue;
    const payload = getStorage<unknown>(spec.key);
    if (payload === undefined) continue;
    envelopes.push({
      profileId,
      key: spec.key,
      schemaVersion: spec.schemaVersion,
      updatedAt: now,
      payload
    });
  }
  return envelopes;
}

export function getLocalDataSummary(): { recordingCount: number; storyCount: number; syncableKeyCount: number } {
  const progress = getStorage<{ repeatRecords?: unknown[] }>("little_english_book_progress");
  const stories = getStorage<unknown>("cartown_story_library_v1");
  return {
    recordingCount: Array.isArray(progress?.repeatRecords) ? progress.repeatRecords.length : 0,
    storyCount: Array.isArray(stories) ? stories.length : 0,
    syncableKeyCount: STORAGE_REGISTRY.filter((spec) => spec.syncable).length
  };
}

export function wipeAllLearningData(): { removedKeys: string[]; removedAudioFiles: number } {
  const audioPaths = new Set<string>();
  const progress = getStorage<{ repeatRecords?: Array<{ audioUrl?: unknown }> }>("little_english_book_progress");
  if (Array.isArray(progress?.repeatRecords)) {
    for (const record of progress.repeatRecords) {
      if (typeof record?.audioUrl === "string" && record.audioUrl) {
        audioPaths.add(record.audioUrl);
      }
    }
  }

  const stories = getStorage<unknown>("cartown_story_library_v1");
  if (Array.isArray(stories)) {
    for (const story of stories) {
      const filePath = (story as { recording?: { filePath?: unknown } })?.recording?.filePath;
      if (typeof filePath === "string" && filePath) {
        audioPaths.add(filePath);
      }
    }
  }

  const speechDraft = getStorage<{ tempFilePath?: unknown }>("cartown_speech_draft_v1");
  if (typeof speechDraft?.tempFilePath === "string" && speechDraft.tempFilePath) {
    audioPaths.add(speechDraft.tempFilePath);
  }

  let removedAudioFiles = 0;
  for (const filePath of audioPaths) {
    if (removeSavedAudioFile(filePath)) {
      removedAudioFiles += 1;
    }
  }

  clearLearningData();
  clearCartownProgress();

  const removedKeys: string[] = [];
  for (const spec of STORAGE_REGISTRY) {
    if (spec.category === "learning" || spec.category === "ugc") {
      removeStorage(spec.key);
      removedKeys.push(spec.key);
    }
  }

  return { removedKeys, removedAudioFiles };
}
