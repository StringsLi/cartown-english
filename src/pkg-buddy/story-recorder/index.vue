<template>
  <view class="page stories">
    <PageTopbar section="我的声音与小故事" />
    <StorageFeedback />
    <view class="studio-hero">
      <view class="studio-copy">
        <text class="studio-kicker">MY STORY STUDIO</text>
        <text class="page-title">故事录音机</text>
        <text class="studio-note">今天想讲什么？把你的声音和故事一起留下来。</text>
      </view>
      <view class="reel" aria-hidden="true"><text>♪</text></view>
    </view>

    <view class="studio-tabs" aria-label="故事录音机栏目">
      <button role="button" class="studio-tab" :class="{ 'is-active': viewMode === 'editor' }"
        :disabled="busy" :aria-pressed="viewMode === 'editor'" @tap="openEditor">{{ editor.draft ? '讲故事' : '编辑故事' }}</button>
      <button role="button" class="studio-tab" :class="{ 'is-active': viewMode === 'library' }"
        :disabled="busy" :aria-pressed="viewMode === 'library'" @tap="openLibrary">我的故事 · {{ stories.length }}</button>
    </view>

    <view v-if="loadError" class="sheet" role="status">
      <text class="studio-note">{{ loadError }}</text>
      <button role="button" class="studio-button" @tap="loadInitialStories">重新读取</button>
    </view>

    <view v-else-if="viewMode === 'editor'">
      <view v-if="!editor.recording && editor.draft" class="story-starters" aria-label="讲故事提示">
        <view><text class="starter-label">开头</text><text class="studio-note">谁在哪里？</text></view>
        <view><text class="starter-label">中间</text><text class="studio-note">发生了什么？</text></view>
        <view><text class="starter-label">结尾</text><text class="studio-note">最后怎么样？</text></view>
      </view>

      <view class="sheet record-sheet">
        <view class="sheet-heading">
          <view>
            <text class="sheet-title">{{ viewRecording ? '我的原声' : '录下我的故事' }}</text>
            <text class="studio-note">{{ recordHint }}</text>
          </view>
          <text class="timer" :class="{ 'is-recording': phase === 'recording' }">
            {{ storyDuration(viewRecording ? viewRecording.durationSeconds : elapsed) }}
          </text>
        </view>
        <view v-if="viewRecording" class="button-row">
          <button role="button" class="studio-button studio-button--secondary" :disabled="busy" @tap="togglePlayback(viewRecording.filePath)">
            {{ isPlaying(viewRecording.filePath) ? '■ 停止回听' : '▶ 回听原声' }}
          </button>
          <!-- #ifdef MP-WEIXIN -->
          <button v-if="!pendingRecording" role="button" class="studio-button studio-button--secondary" :disabled="busy" @tap="confirmReRecord">
            ↻ 重新录制
          </button>
          <!-- #endif -->
        </view>
        <!-- #ifdef MP-WEIXIN -->
        <button v-else role="button" class="studio-button studio-button--record" :disabled="busy && phase !== 'recording'" @tap="toggleRecording">
          {{ captureLabel }}
        </button>
        <button v-if="permissionDenied" role="button" class="studio-button studio-button--secondary" :disabled="busy" @tap="openMicSettings">打开麦克风设置</button>
        <view v-if="pendingRecording && !busy" class="button-row">
          <button role="button" class="studio-button" @tap="keepRecording">重试保存录音</button>
          <button role="button" class="studio-button studio-button--secondary" @tap="discardPending">舍弃这次录音</button>
        </view>
        <!-- #endif -->
        <text v-if="playbackFailed" class="status-note status-note--error" role="status">录音暂时无法播放，可能已被清理。</text>
      </view>

      <view class="sheet">
        <text class="sheet-title">整理成文字</text>
        <text class="studio-note">可以边听边记，写下开头、经过和结尾。也可以只保存原声。</text>
        <text class="field-label">故事标题</text>
        <input v-model="editor.title" class="studio-input" :disabled="busy" :maxlength="48" placeholder="比如：迷路的小红车" aria-label="故事标题" @blur="autosave()" />
        <text class="field-label">故事语言</text>
        <view class="chip-row" aria-label="故事语言">
          <button role="button" v-for="language in STORY_LANGUAGES" :key="language.id" class="chip"
            :disabled="busy" :class="{ 'is-active': editor.language === language.id }"
            :aria-pressed="editor.language === language.id" @tap="setLanguage(language.id)">{{ language.label }}</button>
        </view>
        <text class="field-label">故事正文</text>
        <textarea v-model="editor.body" class="studio-input story-text" :disabled="busy" :maxlength="3000"
          placeholder="从「有一天……」开始吧，每段另起一行。" aria-label="故事正文" @blur="autosave()" />
        <button role="button" class="studio-button studio-button--secondary" :disabled="busy || !editor.body.trim()" @tap="tidyText">整理空格和段落</button>
        <text v-if="feedback" class="status-note" :class="{ 'status-note--error': feedback.error }" role="status" aria-live="polite">{{ feedback.text }}</text>
        <button role="button" class="studio-button" :disabled="busy || !!pendingRecording" @tap="finishStory">{{ editor.draft ? '保存到我的故事' : '保存修改' }}</button>
      </view>
    </view>

    <view v-else>
      <view class="sheet shelf">
        <view class="sheet-heading">
          <view>
            <text class="sheet-title">我的故事</text>
            <text class="studio-note">{{ savedCount }} 篇已保存 · {{ stories.length - savedCount }} 篇草稿</text>
          </view>
          <button role="button" class="studio-button shelf-new" @tap="startNewStory">＋ 新故事</button>
        </view>
        <input v-model="query" class="studio-input" placeholder="搜标题或故事内容" aria-label="搜索故事" confirm-type="search" />
        <view class="chip-row" aria-label="按语言筛选">
          <button role="button" class="chip" :class="{ 'is-active': !filter }" :aria-pressed="!filter" @tap="filter = ''">全部</button>
          <button role="button" v-for="language in STORY_LANGUAGES" :key="language.id" class="chip"
            :class="{ 'is-active': filter === language.id }" :aria-pressed="filter === language.id" @tap="filter = language.id">{{ language.label }}</button>
        </view>
      </view>
      <view v-if="!shownStories.length" class="sheet shelf-empty">
        <text class="sheet-title">{{ stories.length ? '没找到这个故事' : '第一篇故事等着你' }}</text>
        <text class="studio-note">{{ stories.length ? '换个关键词或试试其他语言。' : '可以录一段声音，也可以写几句文字。' }}</text>
      </view>
      <view v-for="story in shownStories" :key="story.id" class="sheet shelf-story">
        <view class="sheet-heading">
          <text class="sheet-title story-name">{{ storyTitle(story) }}</text>
          <text v-if="story.draft" class="draft-tag">草稿</text>
        </view>
        <text class="studio-note">{{ storyDate(story.createdAt) }} · {{ languageLabel(story.language) }}{{ story.recording ? ' · ' + storyDuration(story.recording.durationSeconds) : '' }}</text>
        <text v-if="story.body" class="story-preview">{{ story.body }}</text>
        <text v-if="story.recording && playbackErrorFor(story.recording.filePath)" class="status-note status-note--error" role="status">录音暂时无法播放，可能已被清理。</text>
        <view class="button-row">
          <button v-if="story.recording" role="button" class="studio-button studio-button--secondary" @tap="togglePlayback(story.recording.filePath)">
            {{ isPlaying(story.recording.filePath) ? '■ 停止' : '▶ 回听' }}
          </button>
          <button role="button" class="studio-button studio-button--secondary" @tap="editStory(story)">{{ story.draft ? '继续整理' : '查看与编辑' }}</button>
          <button role="button" class="studio-button studio-button--delete" :aria-label="'删除' + storyTitle(story)" @tap="confirmDelete(story)">删除</button>
        </view>
      </view>
    </view>

    <text class="privacy-note">原声和故事只保存在这台设备。</text>
    <PrivacySheet />
  </view>
</template>

<script setup lang="ts">
import { onHide, onLoad, onUnload } from "@dcloudio/uni-app";
import { computed, onBeforeUnmount, ref } from "vue";
import { removeLocalFile } from "@/utils/storage";
import PageTopbar from "@/components/PageTopbar.vue";
import PrivacySheet from "@/components/PrivacySheet.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { usePageShare } from "@/composables/usePageShare";
import {
  cancelPendingRecord, playRecord, RecordPermissionError, recordPlaybackState,
  saveRecordFile, startRecord, stopRecord, stopRecordPlayback, type SavedRecording
} from "@/services/recordService";
import {
  findStories, formatStoryText, newStory, readStories, removeStory, storeStory,
  MAX_STORIES, STORY_LANGUAGES, STORY_MAX_SECONDS, storyDate, storyDuration, storyTitle, type Story, type StoryLanguage
} from "../services/storyService";

usePageShare();

type CapturePhase = "idle" | "starting" | "recording" | "stopping" | "saving";
const viewMode = ref<"editor" | "library">("editor");
const editor = ref(newStory());
const stories = ref<Story[]>([]);
const loadError = ref("");
const query = ref("");
const filter = ref<StoryLanguage | "">("");
const feedback = ref<{ text: string; error: boolean }>();
const permissionDenied = ref(false);
const phase = ref<CapturePhase>("idle");
const elapsed = ref(0);
const pendingRecording = ref<{ recording: SavedRecording; onDisk: boolean }>();
const busy = computed(() => phase.value !== "idle");
const viewRecording = computed(() => pendingRecording.value?.recording || (busy.value ? undefined : editor.value.recording));
const shownStories = computed(() => findStories(stories.value, query.value, filter.value));
const savedCount = computed(() => stories.value.filter(story => !story.draft).length);
const playbackFailed = computed(() => !!viewRecording.value && playbackErrorFor(viewRecording.value.filePath));
let timer: ReturnType<typeof setInterval> | undefined;

const captureLabel = computed(() => ({
  idle: "● 开始录音", starting: "正在打开麦克风…", recording: "■ 讲完了",
  stopping: "正在结束录音…", saving: "正在保存原声…"
})[phase.value]);

const recordHint = computed(() => {
  if (pendingRecording.value) return "原声还没保存，可以回听后重试。";
  if (phase.value === "recording") return "正在录音，讲完就点下方按钮。";
  if (viewRecording.value) return "原声已保存在本机。";
  // #ifdef H5
  return "微信小程序可录音；网页可写故事。";
  // #endif
  return "先讲一讲，最长 5 分钟。录完自动保存原声。";
});

onLoad(options => {
  if (options?.view === "library") viewMode.value = "library";
  loadInitialStories();
});

function loadInitialStories() {
  try {
    stories.value = readStories();
    const draft = stories.value.find(story => story.draft);
    editor.value = { ...(draft || newStory()) };
    if (!draft && stories.value.length >= MAX_STORIES) viewMode.value = "library";
    loadError.value = "";
  } catch {
    loadError.value = "暂时读不到本机故事，请重试。";
  }
}

function tell(text: string, error = false) { feedback.value = { text, error }; }
function languageLabel(id: StoryLanguage) { return STORY_LANGUAGES.find(language => language.id === id)?.label; }
function playbackErrorFor(path: string) {
  const state = recordPlaybackState.value;
  return state.path === path && state.phase === "error";
}
function isPlaying(path: string) {
  const state = recordPlaybackState.value;
  return state.path === path && ["loading", "playing"].includes(state.phase);
}
function togglePlayback(path: string) {
  if (isPlaying(path)) stopRecordPlayback();
  else playRecord(path);
}

function remember(story: Story) {
  const item = storeStory(story);
  stories.value = [item, ...stories.value.filter(previous => previous.id !== item.id)];
  return item;
}

function autosave(includeSaved = false): boolean {
  if (busy.value || pendingRecording.value) return false;
  const story = editor.value;
  if (!story.draft && !includeSaved) return true;
  if (!story.title.trim() && !story.body.trim() && !story.recording) return true;
  if (!story.draft && !story.body.trim() && !story.recording) return true;
  const previous = stories.value.find(item => item.id === story.id);
  if (previous?.title === story.title.trim() && previous.body === story.body.trim()
    && previous.language === story.language && previous.recording?.filePath === story.recording?.filePath) return true;
  try {
    editor.value = { ...remember(story.draft ? story : { ...story, title: storyTitle(story) }) };
    if (feedback.value?.error) feedback.value = undefined;
    return true;
  } catch {
    tell("草稿还没保存。请留在此页，稍后再试。", true);
    return false;
  }
}

function openEditor() {
  if (busy.value) return;
  if (!stories.value.some(item => item.id === editor.value.id) && shelfIsFull()) return;
  stopRecordPlayback();
  viewMode.value = "editor";
}
function openLibrary() {
  if (!autosave()) return;
  const previous = stories.value.find(item => item.id === editor.value.id);
  if (previous && !previous.draft && (previous.title !== editor.value.title.trim()
    || previous.body !== editor.value.body.trim() || previous.language !== editor.value.language)) {
    uni.showModal({
      title: "保留故事修改？",
      content: "你刚刚编辑了故事。点「保存」保留修改，点「不保存」放弃改动并返回列表。",
      confirmText: "保存",
      cancelText: "不保存",
      success: result => {
        if (result.confirm) {
          finishStory();
        } else {
          editor.value = { ...previous };
          feedback.value = undefined;
          stopRecordPlayback();
          viewMode.value = "library";
        }
      }
    });
    return;
  }
  stopRecordPlayback();
  viewMode.value = "library";
}

function resetEditor(story: Story) {
  stopRecordPlayback();
  feedback.value = undefined;
  permissionDenied.value = false;
  elapsed.value = 0;
  editor.value = { ...story };
  viewMode.value = "editor";
}

function shelfIsFull() {
  if (stories.value.length < MAX_STORIES) return false;
  uni.showToast({ title: `已达 ${MAX_STORIES} 篇，请先删除一篇再新建`, icon: "none" });
  return true;
}
function startNewStory() {
  if (!shelfIsFull()) resetEditor(newStory());
}
function editStory(story: Story) { resetEditor(story); }
function setLanguage(language: StoryLanguage) {
  editor.value.language = language;
  autosave();
}
function tidyText() {
  const formatted = formatStoryText(editor.value.body);
  const changed = formatted !== editor.value.body;
  editor.value.body = formatted;
  if (autosave()) tell(changed ? "空格、标点间距和段落已整理，可以继续修改。" : "文字排版已经很整齐啦。");
}

function finishStory() {
  if (busy.value || pendingRecording.value) return;
  if (!editor.value.recording && !editor.value.body.trim()) {
    tell("先录下故事，或写几句故事吧。", true);
    return;
  }
  try {
    remember({ ...editor.value, title: storyTitle(editor.value), draft: false });
    stopRecordPlayback();
    filter.value = "";
    query.value = "";
    editor.value = newStory();
    feedback.value = undefined;
    viewMode.value = "library";
    uni.showToast({ title: "故事已保存", icon: "success" });
  } catch {
    tell("故事还没保存。原声和文字仍在此页，可以重试。", true);
  }
}

function confirmDelete(story: Story) {
  uni.showModal({
    title: "删除这篇故事？",
    content: "本机保存的文字和原声会一起删除。",
    confirmText: "删除",
    confirmColor: "#ad4540",
    success: result => {
      if (!result.confirm) return;
      stopRecordPlayback();
      try {
        removeStory(story.id);
        stories.value = stories.value.filter(item => item.id !== story.id);
        if (editor.value.id === story.id) {
          editor.value = newStory();
          feedback.value = undefined;
        }
      } catch {
        uni.showToast({ title: "没能删除，请重试", icon: "none" });
      }
    }
  });
}

// #ifdef MP-WEIXIN
async function toggleRecording() {
  if (phase.value === "recording") { stopCapture(); return; }
  if (busy.value || pendingRecording.value) return;
  stopRecordPlayback();
  permissionDenied.value = false;
  feedback.value = undefined;
  phase.value = "starting";
  elapsed.value = 0;
  try {
    const session = await startRecord(STORY_MAX_SECONDS, { temporary: true });
    await session.started;
    if (phase.value !== "starting") {
      // The page was hidden before the microphone started.
      await session.finished;
      return;
    }
    phase.value = "recording";
    const startedAt = Date.now();
    timer = setInterval(() => { elapsed.value = Math.min(STORY_MAX_SECONDS, Math.floor((Date.now() - startedAt) / 1000)); }, 250);
    const recording = await session.finished;
    clearInterval(timer);
    pendingRecording.value = { recording, onDisk: false };
    await keepRecording();
  } catch (error) {
    permissionDenied.value = error instanceof RecordPermissionError;
    tell(error instanceof Error ? error.message : "这次没有录好，请再试一次。", true);
  } finally {
    clearInterval(timer);
    phase.value = "idle";
  }
}

async function keepRecording() {
  const pending = pendingRecording.value;
  if (!pending || phase.value === "saving") return;
  phase.value = "saving";
  stopRecordPlayback();
  try {
    if (!pending.onDisk) {
      pending.recording.filePath = await saveRecordFile(pending.recording.filePath);
      pending.onDisk = true;
    }
    const edited = editor.value;
    const original = edited.draft ? edited : stories.value.find(story => story.id === edited.id) ?? edited;
    const saved = remember({ ...original, recording: { ...pending.recording } });
    editor.value = edited.draft ? { ...saved } : { ...edited, recording: saved.recording, updatedAt: saved.updatedAt };
    pendingRecording.value = undefined;
    tell(editor.value.draft ? "已存入草稿，可以回听或继续整理。" : "故事原声已更新，可以回听了。");
  } catch {
    tell("录音还没保存，请留在此页，点「重试保存录音」。", true);
  } finally {
    phase.value = "idle";
  }
}

function discardPending() {
  uni.showModal({
    title: "舍弃这次录音？",
    content: "这段声音将不会存入故事。",
    confirmText: "舍弃",
    success: result => {
      const pending = pendingRecording.value;
      if (!result.confirm || busy.value || !pending) return;
      stopRecordPlayback();
      if (pending.onDisk) removeLocalFile(pending.recording.filePath);
      pendingRecording.value = undefined;
      feedback.value = undefined;
      elapsed.value = 0;
      autosave();
    }
  });
}

function confirmReRecord() {
  if (busy.value || !editor.value.recording) return;
  uni.showModal({
    title: "重新录制原声？",
    content: "新录音保存成功后会替换原声。",
    confirmText: "开始重录",
    success: result => {
      if (result.confirm && editor.value.recording) void toggleRecording();
    }
  });
}

function openMicSettings() {
  uni.openSetting({
    success: result => {
      if (result.authSetting["scope.record"]) {
        permissionDenied.value = false;
        feedback.value = undefined;
      }
    },
    fail: () => tell("可以在微信小程序设置中开启麦克风。", true)
  });
}
// #endif

function stopCapture() {
  if (phase.value === "starting") cancelPendingRecord();
  if (phase.value !== "starting" && phase.value !== "recording") return;
  clearInterval(timer);
  phase.value = "stopping";
  void stopRecord().catch(() => {});
}
function leave() {
  stopRecordPlayback();
  stopCapture();
  if (viewMode.value === "editor") autosave(true);
}
onHide(leave);
onUnload(leave);
onBeforeUnmount(leave);
</script>

<style scoped>
.stories { --muted: var(--ink-muted); --accent: var(--brand); background: var(--bg-canvas); color: var(--ink); }
.studio-hero { display: flex; align-items: center; justify-content: space-between; gap: 24rpx; padding: 14rpx 6rpx 28rpx; }
.studio-copy { flex: 1; min-width: 0; }
.studio-hero .page-title { margin: 7rpx 0 0; color: var(--ink); }
.studio-kicker { display: block; font-size: 21rpx; letter-spacing: 2rpx; font-weight: 800; color: var(--voice); }
.studio-note { display: block; margin-top: 6rpx; color: var(--muted); font-size: 24rpx; line-height: 1.55; }
.reel { display: flex; align-items: center; justify-content: center; flex: none; width: 112rpx; height: 112rpx; border: 8rpx solid var(--voice-soft); border-radius: 42rpx; background: var(--reward-soft); color: var(--voice); font-size: 62rpx; font-weight: 900; }
.studio-tabs, .story-starters { display: grid; gap: 10rpx; padding: 8rpx; border-radius: 24rpx; }
.studio-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); background: var(--bg-subtle); }
.studio-tab { border-radius: 18rpx; color: var(--muted); font-size: 27rpx; }
.studio-tab, .studio-button, .chip { min-height: 44px; margin: 0; padding: 8rpx 16rpx; line-height: 1.35; font-weight: 800; white-space: normal; }
.studio-tab.is-active { background: var(--bg-surface); color: var(--accent); box-shadow: 0 2rpx 8rpx rgba(36, 59, 53, 0.08); }
.studio-button, .chip.is-active { background: var(--accent); color: #ffffff; }
.story-starters { grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 18rpx; padding: 16rpx 12rpx; background: var(--reward-soft); text-align: center; }
.starter-label { color: var(--warning-ink); font-weight: 800; font-size: 25rpx; }
.story-starters .studio-note { margin: 2rpx 0 0; font-size: 21rpx; }
.sheet { margin-top: 18rpx; padding: 24rpx; border: 1rpx solid var(--line); border-radius: var(--radius-card); background: var(--bg-surface); }
.sheet-heading { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; }
.sheet-title { display: block; font-size: 32rpx; font-weight: 800; line-height: 1.3; }
.timer { flex: none; padding: 10rpx 14rpx; border-radius: 16rpx; background: var(--bg-subtle); color: var(--ink); font-size: 34rpx; font-weight: 800; font-variant-numeric: tabular-nums; }
.timer.is-recording { background: var(--voice-soft); color: var(--voice); }
.studio-button { margin-top: 16rpx; width: 100%; min-height: 48px; border-radius: var(--radius-btn); font-size: 26rpx; }
.studio-button--record { background: var(--voice); color: #ffffff; }
.studio-button--secondary { background: var(--brand-soft); color: var(--accent); }
.studio-button--delete { background: var(--danger-soft); color: var(--danger); }
.studio-button[disabled], .studio-tab[disabled], .chip[disabled] { background: var(--bg-subtle); color: var(--ink-muted); opacity: 0.65; }
.field-label { display: block; margin: 20rpx 0 8rpx; font-size: 24rpx; font-weight: 800; }
.studio-input { box-sizing: border-box; width: 100%; height: 80rpx; min-height: 44px; padding: 0 18rpx; border: 1rpx solid var(--line); border-radius: 18rpx; background: var(--bg-canvas); color: var(--ink); font-size: 28rpx; }
.story-text { height: 246rpx; padding: 14rpx 18rpx; line-height: 1.66; }
.chip-row, .button-row { display: flex; flex-wrap: wrap; gap: 10rpx; }
.chip { border-radius: 18rpx; background: var(--bg-subtle); color: var(--ink-muted); font-size: 24rpx; }
.button-row { margin-top: 14rpx; }
.button-row .studio-button { width: auto; min-height: 44px; margin: 0; }
.status-note { display: block; margin-top: 14rpx; color: var(--accent); font-size: 24rpx; line-height: 1.5; }
.status-note--error { color: var(--danger); }
.shelf-new { width: auto; flex: none; min-height: 44px; margin: 0; }
.shelf .studio-input { margin: 16rpx 0 12rpx; }
.shelf-empty { text-align: center; }
.story-name { min-width: 0; overflow-wrap: anywhere; }
.draft-tag { flex: none; padding: 5rpx 10rpx; border-radius: 10rpx; color: var(--warning-ink); background: var(--reward-soft); font-size: 21rpx; font-weight: 700; }
.story-preview { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; margin-top: 12rpx; color: var(--ink); font-size: 26rpx; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.privacy-note { display: block; padding: 20rpx 0 8rpx; text-align: center; color: var(--muted); font-size: 22rpx; }
@media (min-width: 680px) {
  .sheet { padding: 30rpx; }
}
</style>
