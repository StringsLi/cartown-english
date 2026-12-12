<template>
  <view class="page buddy-page">
    <PageTopbar section="开口聊一聊 · 听故事" />
    <StorageFeedback />
    <view class="buddy-hero">
      <view>
        <text class="page-title">英语小搭档</text>
        <text class="buddy-hello">Hi, I'm Beep!</text>
      </view>
      <image class="buddy-car" src="/static/ui/home-red-car.png" mode="aspectFit" />
    </view>

    <view class="buddy-tabs" aria-label="练习方式">
      <button role="button" v-for="tab in tabs" :key="tab.id" class="buddy-tab"
        :class="{ 'is-active': mode === tab.id }" :aria-pressed="mode === tab.id" @tap="switchMode(tab.id)">
        <text aria-hidden="true">{{ tab.icon }}</text><text>{{ tab.title }}</text>
      </button>
    </view>

    <view v-if="mode === 'chat'">
      <view class="buddy-topics" aria-label="对话场景">
        <button role="button" v-for="item in scenes" :key="item.id" class="buddy-chip"
          :class="{ 'is-active': scene.id === item.id }" :aria-pressed="scene.id === item.id"
          @tap="changeScene(item.id)">{{ item.title }}</button>
      </view>
      <view v-if="chatDone" class="buddy-panel buddy-finish">
        <text class="finish-icon" aria-hidden="true">👋</text>
        <text class="activity-title">See you soon!</text>
        <text class="buddy-note">「{{ scene.title }}」聊完啦。</text>
        <button role="button" class="buddy-action" @tap="restartChat">再聊一次</button>
      </view>
      <view v-else>
        <view class="buddy-panel chat-prompt">
          <text class="buddy-caption">哔哔 · 第 {{ roundIndex + 1 }} / {{ scene.rounds.length }} 轮</text>
          <text class="english-line">{{ round.prompt.en }}</text>
          <text class="buddy-note">{{ round.prompt.zh }}</text>
          <button role="button" class="buddy-listen" :disabled="recordBusy" @tap="toggleLine(round.prompt)">
            {{ lineIsPlaying(round.prompt) ? '■ 停止播放' : '♪ 听哔哔说' }}
          </button>
        </view>

        <view v-if="selected" class="buddy-exchange">
          <view class="buddy-panel chat-answer">
            <text class="buddy-caption">你的回答</text>
            <text class="english-line">{{ selected.answer.en }}</text>
            <text class="buddy-note">{{ selected.answer.zh }}</text>
            <button role="button" class="buddy-listen" @tap="toggleLine(selected.answer)">
              {{ lineIsPlaying(selected.answer) ? '■ 停止播放' : '♪ 听回答示范' }}
            </button>
          </view>
          <view class="buddy-panel chat-prompt">
            <text class="buddy-caption">哔哔的回复</text>
            <text class="english-line">{{ selected.reply.en }}</text>
            <text class="buddy-note">{{ selected.reply.zh }}</text>
            <button role="button" class="buddy-listen" @tap="toggleLine(selected.reply)">
              {{ lineIsPlaying(selected.reply) ? '■ 停止播放' : '♪ 再听一遍' }}
            </button>
          </view>
          <button role="button" class="buddy-action" @tap="nextRound">
            {{ roundIndex + 1 === scene.rounds.length ? '完成对话' : '下一轮 ›' }}
          </button>
        </view>

        <view v-else class="buddy-turn">
          <text class="activity-title">轮到你啦</text>
          <text class="buddy-note">说一说，再点选你的回答。</text>
          <view v-for="choice in round.choices" :key="choice.answer.id" class="buddy-choice-row">
            <button role="button" class="buddy-choice" :disabled="recordBusy" @tap="chooseReply(choice)">
              <text class="choice-icon" aria-hidden="true">{{ choice.icon }}</text>
              <view>
                <text class="choice-english">{{ choice.answer.en }}</text>
                <text class="buddy-note">{{ choice.answer.zh }}</text>
              </view>
            </button>
            <button role="button" class="choice-listen" :disabled="recordBusy"
              :aria-label="lineIsPlaying(choice.answer) ? '停止播放' : '听示范 ' + choice.answer.en"
              @tap="toggleLine(choice.answer)">{{ lineIsPlaying(choice.answer) ? '■' : '♪' }}</button>
          </view>

          <!-- #ifdef MP-WEIXIN -->
          <view class="record-box">
            <view class="record-actions">
              <button role="button" class="buddy-listen" :disabled="recordPhase === 'starting' || recordPhase === 'stopping'" @tap="toggleRecording">
                {{ recordLabels[recordPhase] }}
              </button>
              <button role="button" v-if="recordPath && !recordBusy" class="buddy-listen" @tap="toggleReplay">
                {{ replaying ? '■ 停止回听' : '♪ 回听我的回答' }}
              </button>
            </view>
            <text class="buddy-note" role="status" aria-live="polite">{{ recordNote }}</text>
            <button role="button" v-if="permissionDenied" class="buddy-listen" @tap="openMicSettings">打开麦克风设置</button>
          </view>
          <!-- #endif -->
        </view>
      </view>
    </view>

    <view v-else-if="mode === 'story'">
      <view class="buddy-topics" aria-label="选择故事">
        <button role="button" v-for="item in stories" :key="item.id" class="buddy-chip"
          :class="{ 'is-active': story.id === item.id }" :aria-pressed="story.id === item.id"
          @tap="changeStory(item.id)">{{ item.title }}</button>
      </view>
      <view class="buddy-panel story-panel">
        <view class="story-art"><text aria-hidden="true">{{ story.icon }}</text></view>
        <view class="story-meta">
          <text class="activity-title">{{ story.title }}</text>
          <text class="buddy-caption">{{ storyIndex + 1 }} / {{ story.pages.length }}</text>
        </view>
        <text class="english-line">{{ storyLine.en }}</text>
        <text class="buddy-note">{{ storyLine.zh }}</text>
        <button role="button" class="buddy-listen" @tap="toggleLine(storyLine)">
          {{ lineIsPlaying(storyLine) ? '■ 停止播放' : '♪ 听这一段' }}
        </button>
      </view>
      <view class="story-actions">
        <button role="button" class="buddy-action buddy-action--secondary" :disabled="storyIndex === 0" @tap="turnStory(-1)">‹ 上一段</button>
        <button role="button" class="buddy-action" @tap="turnStory(1)">{{ storyIndex + 1 === story.pages.length ? '从头听 ↻' : '下一段 ›' }}</button>
      </view>
      <button role="button" class="buddy-action buddy-action--secondary record-story-entry" @tap="openStoryRecorder">● 录一个自己的故事 ›</button>
    </view>

    <view v-else>
      <view v-if="gameDone" class="buddy-panel buddy-finish">
        <text class="finish-icon" aria-hidden="true">🌟</text>
        <text class="activity-title">找到了 {{ gameTargets.length }} 个单词！</text>
        <button role="button" class="buddy-action" @tap="restartGame">再玩一轮</button>
      </view>
      <view v-else>
        <view class="buddy-panel game-panel">
          <text class="buddy-caption">第 {{ gameIndex + 1 }} / {{ gameTargets.length }} 题</text>
          <text class="activity-title">听单词，找图片</text>
          <button role="button" class="buddy-listen" @tap="toggleGameWord">
            {{ lineIsPlaying(gameWord) ? '■ 停止播放' : '♪ 听单词' }}
          </button>
          <text v-if="!gameSolved && !promptHeard" class="buddy-note" role="status">{{ promptHint }}</text>
        </view>
        <view class="game-options">
          <button role="button" v-for="word in gameOptions" :key="word.id" class="game-option"
            :class="{ 'is-correct': gameSolved && word.id === gameWord.id, 'try-again': missedWord === word.id }"
            :disabled="gameSolved || !promptHeard" :aria-label="word.zh" @tap="guessWord(word.id)">
            <text class="game-icon" aria-hidden="true">{{ word.icon }}</text><text>{{ word.zh }}</text>
          </button>
        </view>
        <text v-if="gameSolved" class="game-feedback game-feedback--correct" role="status">找对啦！{{ gameWord.en }} · {{ gameWord.zh }}</text>
        <text v-else-if="missedWord" class="game-feedback" role="status">再听一遍，试试别的。</text>
        <button role="button" v-if="gameSolved" class="buddy-action" @tap="nextGameWord">
          {{ gameIndex + 1 === gameTargets.length ? '完成游戏' : '下一题 ›' }}
        </button>
      </view>
    </view>
    <PrivacySheet />
  </view>
</template>

<script setup lang="ts">
import { onHide, onUnload } from "@dcloudio/uni-app";
import { computed, onBeforeUnmount, onDeactivated, ref } from "vue";
import PageTopbar from "@/components/PageTopbar.vue";
import PrivacySheet from "@/components/PrivacySheet.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { useListeningPrompt } from "@/composables/useListeningPrompt";
import { usePageShare } from "@/composables/usePageShare";
import { audioPlaybackState, playAudio, stopAudio } from "@/services/audioService";
import { navigate } from "@/services/navigationService";
import {
  cancelPendingRecord, playRecord, RecordPermissionError, recordPlaybackState,
  startRecord, stopRecord, stopRecordPlayback
} from "@/services/recordService";
import { shuffleChoices } from "@/utils/practice";
import content from "../content.json";

usePageShare({ title: "英语小搭档，和哔哔一起开口说英语" });
const { promptHeard, promptHint, playPromptAudio, resetPrompt } = useListeningPrompt();

const { scenes, stories, words } = content;
const tabs = [
  { id: "chat", title: "聊英语", icon: "💬" },
  { id: "story", title: "听故事", icon: "📖" },
  { id: "game", title: "猜单词", icon: "🎧" }
] as const;
type Mode = typeof tabs[number]["id"];
type Line = { id: string; en: string; zh: string };
type Choice = typeof scenes[number]["rounds"][number]["choices"][number];
type RecordPhase = "idle" | "starting" | "recording" | "stopping";

const mode = ref<Mode>("chat");
const scene = ref(scenes[0]);
const roundIndex = ref(0);
const round = computed(() => scene.value.rounds[roundIndex.value]);
const selected = ref<Choice | null>(null);
const chatDone = ref(false);
const story = ref(stories[0]);
const storyIndex = ref(0);
const storyLine = computed(() => story.value.pages[storyIndex.value]);
const gameTargets = ref(shuffleChoices(words).slice(0, 5));
const gameIndex = ref(0);
const gameWord = computed(() => gameTargets.value[gameIndex.value]);
const gameOptions = ref(optionsForWord());
const gameSolved = ref(false);
const gameDone = ref(false);
const missedWord = ref("");

const audioId = ref("");
const recordPhase = ref<RecordPhase>("idle");
const recordBusy = computed(() => recordPhase.value !== "idle");
const recordPath = ref("");
const recordError = ref("");
const permissionDenied = ref(false);
const recordLabels: Record<RecordPhase, string> = {
  idle: "录下我的回答", starting: "正在打开麦克风…", recording: "■ 说完了", stopping: "正在准备回听…"
};
const replaying = computed(() => ["loading", "playing"].includes(recordPlaybackState.value.phase));
const recordNote = computed(() => {
  if (recordError.value) return recordError.value;
  if (recordPhase.value === "recording") return "正在录音，最多 10 秒。";
  if (recordPlaybackState.value.phase === "error") return "录音没有播出来，可以重试。";
  return recordPath.value ? "录好啦，可以听听自己的声音。" : "录音仅供当前练习回听。";
});
let captureVersion = 0;

function lineIsPlaying(line: Line) {
  return audioId.value === line.id && ["loading", "playing"].includes(audioPlaybackState.value.phase);
}

function audioSource(line: Line) {
  return `/pkg-buddy/static/audio/${line.id}.mp3`;
}

function playLine(line: Line) {
  if (recordBusy.value) return;
  stopRecordPlayback();
  audioId.value = line.id;
  playAudio(audioSource(line), line.en);
}

function toggleLine(line: Line) {
  if (lineIsPlaying(line)) stopAudio();
  else playLine(line);
}

function clearPracticeMedia() {
  captureVersion += 1;
  if (recordBusy.value) {
    cancelPendingRecord();
    void stopRecord().catch(() => {});
  }
  recordPhase.value = "idle";
  recordPath.value = "";
  recordError.value = "";
  permissionDenied.value = false;
  stopRecordPlayback();
  resetPrompt();
}

function switchMode(next: Mode) {
  if (mode.value === next) return;
  clearPracticeMedia();
  mode.value = next;
}

function restartChat() {
  clearPracticeMedia();
  roundIndex.value = 0;
  selected.value = null;
  chatDone.value = false;
  playLine(round.value.prompt);
}

function changeScene(id: string) {
  const next = scenes.find(item => item.id === id);
  if (!next || next.id === scene.value.id) return;
  scene.value = next;
  restartChat();
}

function chooseReply(choice: Choice) {
  if (recordBusy.value || selected.value) return;
  clearPracticeMedia();
  selected.value = choice;
  playLine(choice.reply);
}

function nextRound() {
  if (!selected.value || chatDone.value) return;
  stopAudio();
  if (roundIndex.value + 1 === scene.value.rounds.length) {
    chatDone.value = true;
  } else {
    roundIndex.value += 1;
    selected.value = null;
    playLine(round.value.prompt);
  }
}

function changeStory(id: string) {
  const next = stories.find(item => item.id === id);
  if (!next || next.id === story.value.id) return;
  story.value = next;
  storyIndex.value = 0;
  playLine(storyLine.value);
}

function openStoryRecorder() {
  navigate({ url: "/pkg-buddy/story-recorder/index" });
}

function turnStory(step: -1 | 1) {
  const next = storyIndex.value + step;
  if (next < 0) return;
  storyIndex.value = next % story.value.pages.length;
  playLine(storyLine.value);
}

function optionsForWord() {
  const decoys = shuffleChoices(words.filter(word => word.id !== gameWord.value.id)).slice(0, 2);
  return shuffleChoices([gameWord.value, ...decoys]);
}

function playGameWord() {
  const word = gameWord.value;
  audioId.value = word.id;
  playPromptAudio(audioSource(word), word.en);
}

function toggleGameWord() {
  if (lineIsPlaying(gameWord.value)) stopAudio();
  else playGameWord();
}

function guessWord(id: string) {
  if (gameSolved.value || gameDone.value || !promptHeard.value || !gameOptions.value.some(word => word.id === id)) return;
  gameSolved.value = id === gameWord.value.id;
  missedWord.value = gameSolved.value ? "" : id;
}

function nextGameWord() {
  if (!gameSolved.value || gameDone.value) return;
  if (gameIndex.value + 1 === gameTargets.value.length) {
    resetPrompt();
    gameDone.value = true;
    return;
  }
  gameIndex.value += 1;
  resetGameQuestion();
}

function restartGame() {
  gameTargets.value = shuffleChoices(words).slice(0, 5);
  gameIndex.value = 0;
  gameDone.value = false;
  resetGameQuestion();
}

function resetGameQuestion() {
  gameOptions.value = optionsForWord();
  gameSolved.value = false;
  missedWord.value = "";
  playGameWord();
}

async function toggleRecording() {
  if (recordPhase.value === "recording") {
    recordPhase.value = "stopping";
    void stopRecord().catch(() => {});
    return;
  }
  if (recordBusy.value) return;
  const version = ++captureVersion;
  recordError.value = "";
  permissionDenied.value = false;
  stopRecordPlayback();
  stopAudio();
  recordPhase.value = "starting";
  try {
    const session = await startRecord(10, { temporary: true });
    await session.started;
    if (version !== captureVersion) return;
    recordPhase.value = "recording";
    const recording = await session.finished;
    if (version === captureVersion) recordPath.value = recording.filePath;
  } catch (error) {
    if (version !== captureVersion) return;
    permissionDenied.value = error instanceof RecordPermissionError;
    recordError.value = permissionDenied.value
      ? "允许使用麦克风后，就可以录音啦。"
      : "刚才没录好，请再试一次。";
  } finally {
    if (version === captureVersion) recordPhase.value = "idle";
  }
}

function toggleReplay() {
  if (!recordPath.value || recordBusy.value) return;
  if (replaying.value) stopRecordPlayback();
  else playRecord(recordPath.value);
}

function openMicSettings() {
  uni.openSetting({
    success: result => {
      if (!result.authSetting["scope.record"]) return;
      permissionDenied.value = false;
      recordError.value = "";
    },
    fail: () => { recordError.value = "可以在小程序设置里开启麦克风。"; }
  });
}

onHide(clearPracticeMedia);
onUnload(clearPracticeMedia);
onBeforeUnmount(clearPracticeMedia);
onDeactivated(clearPracticeMedia);
</script>

<style scoped>
.buddy-page { --muted: var(--ink-muted); --accent: var(--brand); color: var(--ink); background: var(--bg-canvas); }
.buddy-hero { display: flex; align-items: center; justify-content: space-between; gap: 12rpx; min-height: 154rpx; padding: 4rpx 16rpx 12rpx; }
.buddy-hero .page-title { color: var(--ink); }
.buddy-hello { display: block; margin-top: 10rpx; color: var(--muted); font-size: 28rpx; font-weight: 700; }
.buddy-car { flex: none; width: 186rpx; height: 126rpx; }
.record-story-entry { margin-top: 16rpx; }
.buddy-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8rpx; margin-bottom: 24rpx; padding: 8rpx; border-radius: 26rpx; background: var(--bg-subtle); }
.buddy-tab { display: flex; align-items: center; justify-content: center; gap: 8rpx; min-height: max(82rpx, 44px); border-radius: 20rpx; color: var(--muted); font-size: 24rpx; font-weight: 800; }
.buddy-tab.is-active { background: var(--bg-surface); color: var(--accent); box-shadow: 0 2rpx 8rpx rgba(36, 59, 53, 0.08); }
.buddy-topics { display: flex; flex-wrap: wrap; gap: 8rpx; margin-bottom: 18rpx; }
.buddy-chip { display: flex; align-items: center; justify-content: center; flex: 1 0 auto; min-height: 44px; padding: 0 12rpx; border: 1rpx solid var(--line); border-radius: 18rpx; background: var(--bg-surface); color: var(--ink); font-size: 24rpx; font-weight: 700; }
.buddy-chip.is-active { border-color: var(--accent); background: var(--accent); color: #ffffff; }
.buddy-panel { padding: 24rpx; border: 1rpx solid var(--line); border-radius: var(--radius-card); background: var(--bg-surface); }
.chat-prompt { background: var(--brand-soft); border-color: rgba(47, 93, 80, 0.14); }
.buddy-caption { display: block; color: var(--muted); font-size: 22rpx; font-weight: 700; line-height: 1.4; }
.english-line { display: block; margin-top: 8rpx; color: var(--ink); font-size: 36rpx; font-weight: 800; line-height: 1.3; }
.buddy-note { display: block; margin-top: 6rpx; color: var(--muted); font-size: 23rpx; line-height: 1.55; }
.activity-title { display: block; font-size: 30rpx; font-weight: 800; line-height: 1.35; }
.buddy-listen { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin-top: 12rpx; padding: 0 18rpx; border: 1rpx solid var(--line); border-radius: 18rpx; background: var(--bg-surface); color: var(--accent); font-size: 23rpx; font-weight: 800; }
.buddy-action { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; margin-top: 18rpx; padding: 12rpx 18rpx; border-radius: var(--radius-btn); background: var(--accent); color: #ffffff; font-size: 26rpx; font-weight: 800; }
.buddy-action--secondary { border: 1rpx solid var(--line); background: var(--bg-surface); color: var(--ink); }
.buddy-page button[disabled] { opacity: 0.55; }
.buddy-exchange, .buddy-turn { margin-top: 18rpx; }
.buddy-exchange .buddy-panel + .buddy-panel { margin-top: 12rpx; }
.chat-answer { margin-left: 34rpx; background: var(--reward-soft); border-color: rgba(200, 138, 36, 0.22); }
.buddy-choice-row { display: flex; align-items: stretch; gap: 6rpx; margin-top: 10rpx; padding: 6rpx; border: 1rpx solid var(--line); border-radius: 22rpx; background: var(--bg-surface); }
.buddy-choice { display: flex; flex: 1; align-items: center; gap: 12rpx; min-width: 0; min-height: 86rpx; padding: 10rpx 10rpx 10rpx 14rpx; color: var(--ink); text-align: left; }
.choice-icon { flex: none; font-size: 36rpx; }
.choice-english { display: block; font-size: 26rpx; font-weight: 800; line-height: 1.3; }
.buddy-choice .buddy-note { margin-top: 2rpx; font-size: 20rpx; }
.choice-listen { display: flex; align-items: center; justify-content: center; flex: none; width: 44px; min-height: 44px; border-radius: 16rpx; background: var(--brand-soft); color: var(--accent); font-size: 29rpx; font-weight: 700; }
.record-box { margin-top: 20rpx; padding: 16rpx 18rpx; border: 1rpx solid var(--line); border-radius: 22rpx; background: var(--bg-surface); }
.record-actions { display: flex; flex-wrap: wrap; gap: 8rpx; }
.record-actions .buddy-listen { margin-top: 0; border-color: rgba(194, 89, 63, 0.22); background: var(--voice-soft); color: var(--voice); }
.story-art { display: flex; align-items: center; justify-content: center; height: 160rpx; margin-bottom: 16rpx; border-radius: 20rpx; background: var(--reward-soft); font-size: 88rpx; }
.story-meta { display: flex; justify-content: space-between; align-items: baseline; gap: 12rpx; }
.story-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12rpx; }
.game-panel .activity-title { margin-top: 8rpx; }
.game-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12rpx; margin-top: 18rpx; }
.game-option { display: flex; align-items: center; flex-direction: column; justify-content: center; gap: 12rpx; min-height: 152rpx; border: 2rpx solid var(--line); border-radius: 24rpx; background: var(--bg-surface); color: var(--ink); font-size: 23rpx; font-weight: 700; }
.game-option.try-again { border-color: var(--reward); background: var(--warning-soft); }
.game-option.is-correct[disabled] { border-color: var(--success); opacity: 1; background: var(--success-soft); color: var(--ink); }
.game-icon { font-size: 60rpx; }
.game-feedback { display: block; margin-top: 12rpx; padding: 16rpx; border-radius: 18rpx; background: var(--warning-soft); color: var(--warning-ink); font-size: 24rpx; line-height: 1.45; }
.game-feedback--correct { background: var(--success-soft); color: var(--ink); }
.buddy-finish { text-align: center; }
.finish-icon { display: block; margin-bottom: 10rpx; font-size: 64rpx; }
@media (min-width: 680px) {
  .buddy-panel { padding: 30rpx; }
  .game-options { gap: 18rpx; }
}
</style>
