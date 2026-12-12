import { getStorage, removeLocalFile, removeStorage, setStorage } from "@/utils/storage";
import { getDeliveryMission, getRoleplayScene } from "@/mock/adventures";
import { recordPlaygroundListening, recordAdventureToday, clearPlaygroundLearning } from "@/services/playgroundLearningService";

const STORAGE_KEY = "cartown_english_progress";
const DEBOUNCE_MS = 300;

let cachedProgress: CartownProgress | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

export interface CartownProgress {
  stars: number;
  learnedVehicleIndex: number;
  learnedVehicleIds: string[];
  logoIndex: number;
  logoQuizDone: number;
  storyBookIndex: number;
  storyPageIndex: number;
  colorQuestionsDone: number;
  countQuestionsDone: number;
  trafficTurnsDone: number;
  playgroundCompletedTopicIds: string[];
  playgroundHeardWordIds: string[];
  completedDeliveryMissionIds: string[];
  completedRoleplaySceneIds: string[];
}

const defaultProgress: CartownProgress = {
  stars: 0,
  learnedVehicleIndex: 0,
  learnedVehicleIds: [],
  logoIndex: 0,
  logoQuizDone: 0,
  storyBookIndex: 0,
  storyPageIndex: 0,
  colorQuestionsDone: 0,
  countQuestionsDone: 0,
  trafficTurnsDone: 0,
  playgroundCompletedTopicIds: [],
  playgroundHeardWordIds: [],
  completedDeliveryMissionIds: [],
  completedRoleplaySceneIds: []
};

const counter = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
const stringIds = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0))] : [];

export function getCartownProgress(): CartownProgress {
  if (!cachedProgress) {
    const stored = getStorage<CartownProgress>(STORAGE_KEY);
    cachedProgress = {
      ...defaultProgress,
      ...(stored ?? {}),
      trafficTurnsDone: counter(stored?.trafficTurnsDone),
      countQuestionsDone: counter(stored?.countQuestionsDone),
      colorQuestionsDone: counter(stored?.colorQuestionsDone),
      storyPageIndex: counter(stored?.storyPageIndex),
      storyBookIndex: counter(stored?.storyBookIndex),
      logoQuizDone: counter(stored?.logoQuizDone),
      logoIndex: counter(stored?.logoIndex),
      learnedVehicleIndex: counter(stored?.learnedVehicleIndex),
      stars: counter(stored?.stars),
      learnedVehicleIds: stringIds(stored?.learnedVehicleIds),
      playgroundCompletedTopicIds: stringIds(stored?.playgroundCompletedTopicIds),
      playgroundHeardWordIds: stringIds(stored?.playgroundHeardWordIds),
      completedDeliveryMissionIds: stringIds(stored?.completedDeliveryMissionIds),
      completedRoleplaySceneIds: stringIds(stored?.completedRoleplaySceneIds)
    };
  }
  return cachedProgress;
}

export function saveCartownProgress(progress: Partial<CartownProgress>): CartownProgress {
  cachedProgress = { ...getCartownProgress(), ...progress };
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (cachedProgress) setStorage(STORAGE_KEY, cachedProgress);
    saveTimer = null;
  }, DEBOUNCE_MS);
  return cachedProgress;
}

export function flushCartownProgress(): void {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (cachedProgress) setStorage(STORAGE_KEY, cachedProgress);
}

export function addCartownStar(count = 1): CartownProgress {
  const current = getCartownProgress();

  return saveCartownProgress({
    stars: current.stars + count
  });
}

export function completePlaygroundTopic(topicId: string): { earned: boolean; progress: CartownProgress } {
  const current = getCartownProgress();
  if (!topicId || current.playgroundCompletedTopicIds.includes(topicId)) {
    return { earned: false, progress: current };
  }

  const progress = saveCartownProgress({
    playgroundCompletedTopicIds: [...current.playgroundCompletedTopicIds, topicId],
    stars: current.stars + 1
  });
  return { earned: true, progress };
}

export function recordPlaygroundWord(topicId: string, itemId: string): CartownProgress {
  recordPlaygroundListening(topicId, itemId);
  const current = getCartownProgress();
  const wordId = `${topicId}:${itemId}`;
  if (current.playgroundHeardWordIds.includes(wordId)) return current;
  return saveCartownProgress({
    playgroundHeardWordIds: [...current.playgroundHeardWordIds, wordId]
  });
}

function completeAdventure(key: "completedDeliveryMissionIds" | "completedRoleplaySceneIds", id: string): { earned: boolean; progress: CartownProgress } {
  const current = getCartownProgress();
  const valid = key === "completedDeliveryMissionIds" ? getDeliveryMission(id) : getRoleplayScene(id);
  if (valid) recordAdventureToday(`${key}:${id}`);
  if (!valid || current[key].includes(id)) return { earned: false, progress: current };
  return { earned: true, progress: saveCartownProgress({ [key]: [...current[key], id], stars: current.stars + 1 }) };
}
export function completeDeliveryMission(id: string) { return completeAdventure("completedDeliveryMissionIds", id); }
export function completeRoleplayScene(id: string) { return completeAdventure("completedRoleplaySceneIds", id); }

export function completeCartownVehicle(vehicleId: string): { earned: boolean; progress: CartownProgress } {
  const current = getCartownProgress();
  if (!vehicleId || current.learnedVehicleIds.includes(vehicleId)) {
    return { earned: false, progress: current };
  }

  const progress = saveCartownProgress({
    learnedVehicleIds: [...current.learnedVehicleIds, vehicleId],
    stars: current.stars + 1
  });
  return { earned: true, progress };
}

export function clearCartownProgress(): boolean {
  let cleared = clearPlaygroundLearning();
  const storyKey = "cartown_story_library_v1";
  const stories = getStorage<Array<{ recording?: { filePath?: unknown } }>>(storyKey);
  if (!removeStorage(storyKey)) cleared = false;
  else if (Array.isArray(stories)) {
    for (const story of stories) {
      if (typeof story?.recording?.filePath === "string" && story.recording.filePath) {
        removeLocalFile(story.recording.filePath);
      }
    }
  }
  const speechDraftKey = "cartown_speech_draft_v1";
  const speechDraft = getStorage<{ path?: unknown; tempFilePath?: unknown }>(speechDraftKey);
  if (!removeStorage(speechDraftKey)) cleared = false;
  else {
    for (const candidate of new Set([speechDraft?.path, speechDraft?.tempFilePath])) {
      if (typeof candidate === "string" && candidate) removeLocalFile(candidate);
    }
  }
  for (const key of [
    "cartown_space_learning_v1", "cartown_life_routines_v1", "cartown_listening_queue_v1",
    "cartown_daily_speech_v1", "cartown_read_along_contexts_v1",
    "cartown_book_filters_v1", "cartown_country_view", "cartown_explored_countries", "cartown_daily_countries"
  ]) {
    if (!removeStorage(key)) cleared = false;
  }
  if (!removeStorage(STORAGE_KEY)) return false;
  cachedProgress = null;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  return cleared;
}
