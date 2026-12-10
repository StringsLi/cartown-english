import type { SavedRecording } from "@/services/recordService";
import { removeLocalFile } from "@/utils/storage";

const STORAGE_KEY = "cartown_story_library_v1";
export const MAX_STORIES = 60;
export const STORY_MAX_SECONDS = 300;
export const STORY_LANGUAGES = [
  { id: "zh", label: "中文" },
  { id: "en", label: "英文" },
  { id: "mixed", label: "中英都有" }
] as const;
export type StoryLanguage = typeof STORY_LANGUAGES[number]["id"];

export interface Story {
  id: string;
  title: string;
  body: string;
  language: StoryLanguage;
  recording?: SavedRecording;
  createdAt: number;
  updatedAt: number;
  draft: boolean;
}

export function newStory(): Story {
  const now = Date.now();
  return { id: "story-" + now + "-" + Math.random().toString(36).slice(2), title: "", body: "",
    language: "zh", createdAt: now, updatedAt: now, draft: true };
}

export function storyDate(timestamp: number): string {
  const date = new Date(timestamp);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join(".");
}

export function storyDuration(seconds: number): string {
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}

export function storyTitle(story: Story): string {
  return story.title.trim() || storyDate(story.createdAt) + " 的小故事";
}

export function formatStoryText(text: string): string {
  return text.replace(/\r\n?/g, "\n").trim().split("\n").map(line => line
    .trim()
    .replace(/[ \t\u3000]+/g, " ")
    .replace(/ +([，。！？；：、])/g, "$1")
    .replace(/([，。！？；：、]) +(?=[\u3400-\u9fff])/g, "$1")
    .replace(/ +([,.!?;:])(?= |$)/g, "$1")
  ).join("\n").replace(/\n{3,}/g, "\n\n");
}

export function readStories(): Story[] {
  const stored: unknown = uni.getStorageSync(STORAGE_KEY);
  if (stored === "" || stored == null) return [];
  if (!Array.isArray(stored)) throw new Error("故事收纳册暂时无法读取");
  return [...stored].sort((a: Story, b: Story) => b.updatedAt - a.updatedAt);
}

export function storeStory(story: Story): Story {
  const item = { ...story, title: story.title.trim(), body: story.body.trim(), updatedAt: Date.now() };
  if (!item.draft && !item.body && !item.recording) throw new Error("先录下故事，或写几句故事吧");
  const previous = readStories();
  const others = previous.filter(entry => entry.id !== item.id);
  const existing = previous.find(entry => entry.id === item.id);
  if (!existing && others.length >= MAX_STORIES) throw new Error(`故事收纳册最多保存 ${MAX_STORIES} 篇，请先删除旧故事再保存`);
  uni.setStorageSync(STORAGE_KEY, [item, ...others]);
  const oldPath = existing?.recording?.filePath;
  if (oldPath && oldPath !== item.recording?.filePath && !others.some(entry => entry.recording?.filePath === oldPath)) {
    removeLocalFile(oldPath);
  }
  return item;
}

export function removeStory(id: string): void {
  const items = readStories();
  const item = items.find(story => story.id === id);
  if (!item) return;
  const others = items.filter(story => story.id !== id);
  uni.setStorageSync(STORAGE_KEY, others);
  const path = item.recording?.filePath;
  if (path && !others.some(entry => entry.recording?.filePath === path)) {
    removeLocalFile(path);
  }
}

export function findStories(items: Story[], query: string, language: StoryLanguage | ""): Story[] {
  const keyword = query.trim().toLowerCase();
  return items.filter(item => (!language || item.language === language)
    && (!keyword || storyTitle(item).toLowerCase().includes(keyword) || item.body.toLowerCase().includes(keyword)));
}
