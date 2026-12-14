<template>
  <view class="page family-page">
    <PageTopbar section="对照英文原文，练习英语听力" />
    <StorageFeedback />
    <view class="family-heading"><text class="section-kicker">ENGLISH LISTENING PRACTICE</text><text class="page-title">英文跟听练习</text><text class="family-subtitle">对照双语原文听短文和儿歌，帮孩子熟悉英语语感。</text></view>
    <view class="listen-player">
      <text class="listen-player__symbol" aria-hidden="true">{{ track?.symbol || '📖' }}</text>
      <text class="listen-player__eyebrow">{{ state.ids.length ? `第 ${state.index + 1} / ${state.ids.length} 段 · ${track?.kind === 'story' ? '双语短文' : '节奏儿歌'}` : '还没有选定学习素材' }}</text>
      <text class="listen-player__title">{{ track?.title || '从下方选择英语短文或儿歌开始练习' }}</text>
      <text class="listen-player__status" role="status" aria-live="polite">{{ state.note }}</text>
      <slider :value="sliderPosition" :max="Math.max(1, Math.ceil(state.duration))" :disabled="!state.duration" activeColor="#b8cba2" backgroundColor="#4c6360" block-color="#e5d9b9" :block-size="18" aria-label="朗读进度" @changing="onSliderChanging" @change="seek" />
      <view class="listen-player__time"><text>{{ clock(dragging ? dragPosition : state.position) }}</text><text>{{ state.duration ? clock(state.duration) : '--:--' }}</text></view>
      <view class="play-controls">
        <button role="button" :disabled="!track || (!state.repeat && state.index === 0)" aria-label="上一段" @tap="player.skip(-1)">上一段</button>
        <button role="button" class="play-controls__main" :disabled="!track" @tap="togglePlayback">{{ state.phase === 'loading' ? '取消加载' : state.phase === 'playing' ? 'Ⅱ 暂停' : state.phase === 'error' ? '↻ 重试播放' : '▶ 开始跟听' }}</button>
        <button role="button" :disabled="!track || (!state.repeat && state.index >= state.ids.length - 1)" aria-label="下一段" @tap="player.skip(1)">下一段</button>
      </view>
      <text v-if="state.timerMinutes" class="listen-player__countdown">练习计时剩余 {{ clock(state.remainingMs / 1000) }} · 暂停时不计时</text>
      <text v-else class="listen-player__countdown">{{ state.repeat ? '循环跟听练习，随时可以暂停' : '听完本次清单后停止' }}</text>
    </view>
    <view v-if="track" class="family-section transcript"><text class="family-section__title">英文原文对照</text><text class="transcript__english">{{ track.english }}</text><text class="family-subtitle">{{ track.translation }}</text></view>
    <text class="listen-boundary">保持此页打开即可连续跟听；切后台或离开页面会暂停，回来可继续练习。</text>
    <view>
      <view class="family-section">
        <text class="family-section__title">本次练习时长</text>
        <view class="timer-options"><button v-for="minutes in [0, 5, 10, 15]" :key="minutes" role="button" :aria-pressed="state.timerMinutes === minutes" :class="{ selected: state.timerMinutes === minutes }" @tap="player.setTimer(minutes)">{{ minutes ? minutes + ' 分钟' : '不限时' }}</button></view>
        <button role="button" class="repeat-toggle" :aria-pressed="state.repeat" @tap="player.toggleRepeat()">{{ state.repeat ? '✓' : '○' }} 循环跟听本次清单</button>
      </view>
      <view class="family-section">
        <view class="family-section__head"><text class="family-section__title">本次练习清单</text><text>{{ state.ids.length }} 段</text></view>
        <text v-if="queue.length" class="queue-hint">可以自由增删或调整练习顺序，不影响当前朗读。</text>
        <text v-if="!queue.length" class="family-subtitle">清单为空，请在下方素材库加入短文或节奏儿歌。</text>
        <view v-for="(item, index) in queue" :key="item.id" class="queue-row" :class="{ 'queue-row--current': index === state.index }">
          <button role="button" class="queue-row__title" :aria-label="'播放' + item.title" @tap="player.choose(index, true)"><text class="queue-row__number">{{ index + 1 }}</text><view><text>{{ item.title }}</text><text class="queue-row__kind">{{ item.kind === 'story' ? '双语短文' : '节奏儿歌' }}{{ index === state.index ? ' · 当前练习' : '' }}</text></view></button>
          <button role="button" class="queue-row__action" :disabled="index === 0" :aria-label="'上移' + item.title" @tap="player.move(index, -1)">↑</button>
          <button role="button" class="queue-row__action" :aria-label="'移除' + item.title" @tap="player.toggle(item.id)">×</button>
        </view>
      </view>
      <view class="family-section">
        <text class="family-section__title">英语听力素材库</text>
        <view class="library-tabs"><button v-for="tab in libraryTabs" :key="tab.id" role="button" :aria-pressed="filter === tab.id" :class="{ selected: filter === tab.id }" @tap="filter = tab.id">{{ tab.label }}</button></view>
        <view v-for="item in library" :key="item.id" class="library-row"><view><text class="library-row__title">{{ item.symbol }} {{ item.title }}</text><text class="family-subtitle">{{ item.kind === 'story' ? '双语主题短文' : '原创节奏儿歌' }}</text></view><button role="button" :aria-label="(state.ids.includes(item.id) ? '移除' : '加入') + item.title" :aria-pressed="state.ids.includes(item.id)" @tap="player.toggle(item.id)">{{ state.ids.includes(item.id) ? '✓ 已加入' : '＋ 加入' }}</button></view>
      </view>
      <text class="family-footnote">练习清单和上次听读位置仅保存在本机。跟听练习不计为独立找对，也不会额外获得星星。</text>
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { onHide, onShow, onUnload } from "@dcloudio/uni-app";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { usePageShare } from "@/composables/usePageShare";
import { listeningTracks } from "../catalog";
import { createListeningPlayer } from "../services/listeningService";
usePageShare({ title: "英文跟听练习，对照双语原文一起听英语" });
const player = createListeningPlayer(), state = player.state;
const filter = ref("all"), dragging = ref(false), dragPosition = ref(0);
const sliderPosition = computed(() => Math.floor(dragging.value ? dragPosition.value : state.value.position));
const libraryTabs = [{ id: "all", label: "全部素材" }, { id: "story", label: "双语短文" }, { id: "chant", label: "节奏儿歌" }];
const track = computed(() => player.current());
const queue = computed(() => state.value.ids.map(id => listeningTracks.find(item => item.id === id)!));
const library = computed(() => listeningTracks.filter(item => filter.value === "all" || item.kind === filter.value));
function clock(seconds: number) { const whole = Math.max(0, Math.floor(seconds)); return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`; }
function togglePlayback() { if (["playing", "loading"].includes(state.value.phase)) player.pause(); else void player.play(); }
function onSliderChanging(event: { detail: { value: number } }) { dragging.value = true; dragPosition.value = event.detail.value; }
function seek(event: { detail: { value: number } }) { dragging.value = false; player.seek(event.detail.value); }
function keepScreen(on: boolean) { uni.setKeepScreenOn?.({ keepScreenOn: on, fail() {} }); }
watch(() => state.value.phase, phase => keepScreen(phase === 'playing'));
onShow(() => { player.restore(); });
onHide(() => { dragging.value = false; player.pause("已暂停并记住位置，回来后点开始跟听。"); keepScreen(false); });
onUnload(() => { dragging.value = false; player.dispose(); keepScreen(false); });
</script>
<style scoped lang="scss">
@use "../family.scss";
.family-page button { margin:0; line-height:1.5; }.family-page button::after { border:0; }
.play-controls button,.queue-row__title,.queue-row__action,.repeat-toggle { background:transparent; }
.listen-player { padding:32rpx 26rpx; margin-top:26rpx; border-radius:34rpx; background:#293e3c; color:#f7f0db; text-align:center; }
.listen-player__symbol { display:block; font-family:Georgia,serif; font-size:84rpx; line-height:1.3; color:#e8c992; }
.listen-player__eyebrow { display:block; font-size:21rpx; margin-top:14rpx; color:#bbcabc; }.listen-player__title { display:block; font-size:36rpx; font-weight:800; line-height:1.5; margin-top:10rpx; }
.listen-player__status { display:block; min-height:3.2em; margin:12rpx 0 4rpx; font-size:22rpx; line-height:1.6; color:#d1dccb; }
.listen-player__time { display:flex; justify-content:space-between; font-size:21rpx; padding:0 12rpx; color:#b6c5b6; }
.play-controls { display:flex; gap:10rpx; margin-top:22rpx; align-items:center; }.play-controls button { min-height:48px; padding:12rpx 10rpx; font-size:22rpx; border-radius:20rpx; color:#e3e9d8; flex:1; min-width:0; }.play-controls .play-controls__main { flex:2; font-weight:800; background:#e8d8b5; color:#324d43; font-size:25rpx; }.play-controls button[disabled] { opacity:.35; }
.listen-player__countdown { display:block; font-size:21rpx; line-height:1.7; margin-top:22rpx; color:#d3d8c5; }
.listen-boundary { display:block; margin:22rpx 8rpx; font-size:22rpx; line-height:1.8; color:#778171; }
.timer-options { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8rpx; margin-top:20rpx; }.timer-options button,.library-tabs button { width:100%; min-width:0; min-height:44px; padding:8rpx; border-radius:15rpx; background:#eeede3; color:#727765; font-size:22rpx; }.timer-options .selected,.library-tabs .selected { background:#365c4c; color:#fff9e9; }.repeat-toggle { min-height:44px; padding:14rpx 0; margin-top:8rpx; text-align:left; color:#667a60; font-size:24rpx; }
.queue-row { display:flex; align-items:center; gap:4rpx; border-bottom:1rpx solid #eeeade; padding:8rpx 0; }.queue-row--current { background:#edf1e6; border-radius:16rpx; }.queue-row__title { display:flex; flex:1; min-width:0; align-items:center; gap:14rpx; padding:14rpx 8rpx; min-height:44px; color:#435b4b; font-size:24rpx; text-align:left; }.queue-row__title view { flex:1; min-width:0; }.queue-row__title text { display:block; line-height:1.6; }.queue-row__number { flex:none; min-width:25rpx; font-size:21rpx; color:#8c9b80; }.queue-row__kind { font-size:19rpx; color:#7d8775; }.queue-row__action { flex:none; width:44px; min-height:44px; padding:0; color:#7a886c; font-size:32rpx; }.queue-row__action[disabled] { opacity:.25; }
.queue-hint { display:block; margin:12rpx 0 8rpx; color:#7b8370; font-size:21rpx; line-height:1.7; }
.library-tabs { display:flex; gap:10rpx; margin:20rpx 0; }.library-tabs button { flex:1; }.library-row { display:flex; align-items:center; gap:16rpx; padding:20rpx 0; border-bottom:1rpx solid #eeeade; }.library-row > view { flex:1; min-width:0; }.library-row__title { display:block; font-size:25rpx; font-weight:700; line-height:1.6; color:#455c4c; }.library-row button { min-height:44px; flex:none; font-size:22rpx; padding:10rpx 15rpx; color:#597652; background:#e9efe1; border-radius:16rpx; }.library-row .family-subtitle { font-size:20rpx; margin-top:6rpx; }
.transcript__english { display:block; white-space:pre-line; font-size:27rpx; line-height:1.8; color:#4d6858; margin-top:18rpx; }
</style>
