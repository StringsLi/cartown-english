<template>
  <view class="page home-page screen-with-nav">
    <view class="brand-row">
      <view class="brand-copy"><text class="section-kicker">LITTLE DRIVER CLUB</text><text class="page-title">车车英语乐园</text><text class="greeting">{{ childName }}，今天想去哪里玩？</text></view>
      <button role="button" class="star-pocket" aria-label="查看我的车库" @tap="goGarage"><text class="star-pocket__value">★ {{ progress.stars }}</text><text class="star-pocket__label">我的车库 ›</text></button>
    </view>
    <StorageFeedback />

    <view class="today-trip">
      <view class="today-trip__heading"><text class="today-trip__tag">今天的小旅程</text><text class="today-trip__progress">{{ finishedSteps }} / 3 个小活动</text></view>
      <view class="today-trip__body"><view class="today-trip__copy"><text class="today-trip__title">{{ primaryTitle }}</text><text class="today-trip__note">{{ primaryNote }}</text></view><image class="today-trip__car" src="/static/ui/home-red-car.png" mode="aspectFit" /></view>
      <button role="button" class="home-primary" @tap="primaryAction"><text>{{ primaryLabel }}</text><text class="home-primary__arrow">›</text></button>
      <button v-if="resumeTopic && session" role="button" class="resume-trip" @tap="resume()"><view class="resume-trip__copy"><text class="resume-trip__title">上次玩到 · {{ resumeTopic.title }}</text><text class="resume-trip__note">{{ resumeNote }}</text></view><text class="resume-trip__link">继续 ›</text></button>
      <view class="daily-steps"><button role="button" v-for="(step, index) in dailySteps" :key="step.title" class="daily-step" :class="{ 'daily-step--done': step.done }" :aria-label="step.title + '，' + step.detail + (step.done ? '，已完成' : '')" @tap="openStep(index)"><text class="daily-step__mark">{{ step.done ? '✓' : index + 1 }}</text><view class="daily-step__copy"><text class="daily-step__title">{{ step.title }}</text><text class="daily-step__detail">{{ step.detail }}</text></view></button></view>
    </view>
    <AudioFeedback />

    <button role="button" class="buddy-entry" @tap="openDestination('/pkg-buddy/index/index')">
      <text class="buddy-entry__icon" aria-hidden="true">💬</text>
      <view class="buddy-entry__copy">
        <text class="buddy-entry__title">英语小搭档</text>
        <text class="buddy-entry__note">开口聊一聊 · 听故事 · 猜单词</text>
      </view>
      <text class="buddy-entry__arrow" aria-hidden="true">›</text>
    </button>

    <button role="button" v-if="reviewTopic" class="review-card" @tap="openReview"><view class="review-card__copy"><text class="review-card__title">老朋友，再见面</text><text class="review-card__note">{{ reviewTopic.title }} · 复习 {{ reviewCount }} 个小伙伴</text></view><text class="review-card__link">去听听 ›</text></button>

    <view class="section-head home-section-head"><text class="section-title">选一个喜欢的世界</text><text class="section-caption">随时换，慢慢玩</text></view>
    <view class="world-grid">
      <button role="button" v-for="item in homeWorlds" :key="item.id" class="world-card" :class="'world-card--' + item.id" :aria-label="item.title + '，' + item.note" @tap="openDestination(item.url)">
        <view class="world-card__top"><HomeModuleArt :kind="item.kind" /><text class="world-card__arrow">↗</text></view>
        <text class="world-card__title">{{ item.title }}</text><text class="world-card__english">{{ item.english }}</text><text class="world-card__note">{{ item.note }}</text>
      </button>
    </view>

    <view class="section-head home-section-head"><text class="section-title">车车练习站</text><text class="section-caption">听一听，再动手</text></view>
    <view class="practice-grid">
      <button role="button" v-for="item in homePractices" :key="item.id" class="practice-card" :class="'practice-card--' + item.id" @tap="openDestination(item.url)"><text class="practice-card__icon">{{ item.icon }}</text><view class="practice-card__copy"><text class="practice-card__title">{{ item.title }}</text><text class="practice-card__note">{{ item.note }}</text></view><text class="practice-card__arrow">›</text></button>
    </view>

    <view class="coplay-drawer">
      <button role="button" class="coplay-drawer__head" :aria-expanded="coPlayExpanded" @tap="coPlayExpanded = !coPlayExpanded">
        <view class="coplay-drawer__copy">
          <text class="section-title">亲子陪玩百宝箱</text>
          <text class="coplay-drawer__note">演说家 · 故事录音 · 英文跟听 · 生活英语与声音纪念</text>
        </view>
        <text class="coplay-drawer__toggle">{{ coPlayExpanded ? '收起 ↑' : '展开全部 7 项 ↓' }}</text>
      </button>
      <view v-if="!coPlayExpanded" class="coplay-quick-row">
        <button role="button" class="coplay-pill" @tap="openChants">♫ 节奏儿歌</button>
        <button role="button" class="coplay-pill" @tap="openDestination('/pkg-family/listen/index')">📖 英文跟听</button>
        <button role="button" class="coplay-pill" @tap="openRecordings">♪ 录音小册{{ recordingCount ? ` (${recordingCount})` : '' }}</button>
      </view>
      <view v-if="coPlayExpanded" class="family-tools">
        <button role="button" class="tool-row" @tap="openDestination('/pkg-speech/index/index')"><text class="tool-row__icon tool-row__icon--voice">●</text><view class="tool-row__copy"><text class="tool-row__title">小小演说家 · 4–5 岁</text><text class="tool-row__note">每天一分钟 · 中英各 10 篇 · 先听后录</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row" @tap="openDestination('/pkg-buddy/story-recorder/index')"><text class="tool-row__icon tool-row__icon--voice">●</text><view class="tool-row__copy"><text class="tool-row__title">故事录音机</text><text class="tool-row__note">录下自己的故事 · 整理成文字 · 留在本机</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row" @tap="openDestination('/pkg-family/listen/index')"><text class="tool-row__icon tool-row__icon--music">📖</text><view class="tool-row__copy"><text class="tool-row__title">英文跟听练习</text><text class="tool-row__note">对照双语原文 · 连续听读与练习计时</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row" @tap="openDestination('/pkg-family/routines/index')"><text class="tool-row__icon tool-row__icon--family">☀</text><view class="tool-row__copy"><text class="tool-row__title">生活里的英语</text><text class="tool-row__note">刷牙、穿衣、收玩具 · 一句话一个动作</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row" @tap="openChants"><text class="tool-row__icon tool-row__icon--music">♫</text><view class="tool-row__copy"><text class="tool-row__title">节奏儿歌</text><text class="tool-row__note">听节奏，和孩子一起动一动</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row" @tap="openFamilyPlay"><text class="tool-row__icon tool-row__icon--family">♡</text><view class="tool-row__copy"><text class="tool-row__title">亲子小任务</text><text class="tool-row__note">一句英语，带进日常生活</text></view><text class="tool-row__arrow">›</text></button>
        <button role="button" class="tool-row tool-row--last" @tap="openRecordings"><text class="tool-row__icon tool-row__icon--voice">♪</text><view class="tool-row__copy"><text class="tool-row__title">声音小纪念</text><text class="tool-row__note">{{ recordingCount ? '本机保存 ' + recordingCount + ' 条录音 · 回听与备份' : '跟读后保存的录音，可以回听和备份' }}</text></view><text class="tool-row__arrow">›</text></button>
      </view>
    </view>

    <button role="button" class="parent-summary" @tap="goParent"><view class="parent-summary__copy"><text class="parent-summary__title">给家长看的小足迹</text><text class="parent-summary__note">听过 {{ summary.heard }} 个词 · 独立找对 {{ summary.independent }} 个词</text></view><text class="parent-summary__link">查看 ›</text></button>
    <text class="home-footnote">想停就停，进度保存在这台设备。</text>
    <BottomNav active="home" />
  </view>
</template>
<script setup lang="ts">
import { navigate } from "@/services/navigationService";
import { computed, ref } from "vue";
import { onShow, onHide, onUnload } from "@dcloudio/uni-app";
import BottomNav from "@/components/BottomNav.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import HomeModuleArt from "@/components/HomeModuleArt.vue";
import { homeWorlds, homePractices } from "@/mock/homeDiscovery";
import { getLearningState } from "@/services/progressService";
import { getCartownProgress } from "@/services/cartownProgressService";
import { getPlaygroundTopic, getSuggestedPlaygroundTopic } from "@/mock/playground";
import { getTodayPlay, getPlaygroundLearning, getPlaygroundSummary, getReviewTopic, getReviewItems } from "@/services/playgroundLearningService";
import { stopAudio } from "@/services/audioService";
import { usePageShare } from "@/composables/usePageShare";
usePageShare();
const coPlayExpanded = ref(false);
const childName = ref(getLearningState().childNickname || "小小司机");
const progress = ref(getCartownProgress()), daily = ref({ ...getTodayPlay() });
const session = ref(getPlaygroundLearning().session), summary = ref(getPlaygroundSummary(progress.value.playgroundHeardWordIds));
const reviewTopic = ref(getReviewTopic());
const recordingCount = ref(getLearningState().repeatRecords.length);
const reviewCount = ref(reviewTopic.value ? getReviewItems(reviewTopic.value.id).length : 0);
const suggestedTopic = computed(() => getSuggestedPlaygroundTopic(progress.value.playgroundCompletedTopicIds));
const resumeTopic = computed(() => session.value && getPlaygroundTopic(session.value.topicId));
const dailySteps = computed(() => [
  { title: "听 3 个词", detail: `${Math.min(3, daily.value.heardIds.length)} / 3`, done: daily.value.heardIds.length >= 3 },
  { title: "找对 2 张图", detail: `${Math.min(2, daily.value.solvedIds.length)} / 2`, done: daily.value.solvedIds.length >= 2 },
  { title: "玩 1 个故事", detail: `${Math.min(1, daily.value.adventureIds.length)} / 1`, done: daily.value.adventureIds.length >= 1 }
]);
const todayDone = computed(() => dailySteps.value.every(s => s.done));
onShow(() => { recordingCount.value = getLearningState().repeatRecords.length; childName.value = getLearningState().childNickname || "小小司机"; progress.value = getCartownProgress(); daily.value = { ...getTodayPlay() }; session.value = getPlaygroundLearning().session; summary.value = getPlaygroundSummary(progress.value.playgroundHeardWordIds); reviewTopic.value = getReviewTopic(); reviewCount.value = reviewTopic.value ? getReviewItems(reviewTopic.value.id).length : 0; });
onHide(stopAudio); onUnload(stopAudio);
function openDestination(url: string) { navigate({ url }); }
function primaryAction() { startToday(); }
function openChants() { openDestination("/pkg-music/index/index"); }
function openFamilyPlay() { openDestination("/pkg-learning/playground/index?tab=parent"); }
function openRecordings() { openDestination("/pkg-reading/recordings/index"); }
const finishedSteps = computed(() => dailySteps.value.filter(step => step.done).length);
const nextStep = computed(() => dailySteps.value.findIndex(step => !step.done));
const dailyTopic = computed(() => {
  if (resumeTopic.value && !session.value?.reviewOnly) return resumeTopic.value;
  const lastHeard = daily.value.heardIds.slice(-1)[0]?.split(":")[0];
  return getPlaygroundTopic(lastHeard || "") || suggestedTopic.value;
});
const primaryTitle = computed(() => todayDone.value ? "今天的小旅程完成啦" : ["听一听，认识新朋友", "找一找，让小耳朵带路", "开车出发，玩一个故事"][nextStep.value]);
const primaryNote = computed(() => todayDone.value ? "今天玩到这里也很好，和家长去生活里玩一玩。" : nextStep.value === 2 ? "送一次水果，或者和家长演一段对话。" : dailyTopic.value.title + " · " + (nextStep.value === 0 ? "点图听词，想听几遍都可以。" : "先听提示，再慢慢找图片。"));
const primaryLabel = computed(() => todayDone.value ? "再玩一个车车故事" : ["出发，听 3 个词", "接着找 2 张图", "去玩车车小故事"][nextStep.value]);
const resumeNote = computed(() => !session.value ? "" : session.value.mode === "learn" ? "点读第 " + (session.value.wordIndex + 1) + " 个小伙伴" : (session.value.reviewOnly ? "复习" : "找图") + "第 " + (session.value.questionIndex + 1) + " / " + session.value.questionIds.length + " 题");
function startToday() { openStep(todayDone.value ? 2 : dailySteps.value.findIndex(s => !s.done)); }
function openStep(index: number) { if (index === 2) return goAdventure(); if (session.value && !session.value.reviewOnly && session.value.topicId === dailyTopic.value.id && session.value.mode === (index === 1 ? "quiz" : "learn")) return resume(true); stopAudio(); navigate({ url: `/pkg-learning/playground-game/index?topic=${dailyTopic.value.id}${index === 1 ? '&mode=quiz' : ''}&daily=1` }); }
function resume(dailyJourney = false) { if (session.value) navigate({ url: `/pkg-learning/playground-game/index?topic=${session.value.topicId}&resume=1${dailyJourney ? '&daily=1' : ''}` }); }
function openReview() { if (reviewTopic.value) navigate({ url: `/pkg-learning/playground-game/index?topic=${reviewTopic.value.id}&mode=quiz&review=1` }); }
function goAdventure() { navigate({ url: "/pkg-adventure/index/index" }); }
function goGarage() { navigate({ url: "/pkg-cars/car-garage/index" }); }
function goParent() { navigate({ url: "/pkg-user/parent/index" }, "reLaunch"); }
</script>
<style scoped lang="scss">
.home-page {
  background: $color-bg-canvas;
}

.brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin: 6rpx 0 26rpx;
}

.brand-copy {
  min-width: 0;
}

.brand-row .section-kicker {
  margin-bottom: 10rpx;
  font-size: 18rpx;
  letter-spacing: 2rpx;
  color: $color-voice;
}

.brand-row .page-title {
  font-size: 38rpx;
  color: $color-ink;
}

.greeting {
  display: block;
  margin-top: 12rpx;
  font-size: 23rpx;
  line-height: 1.55;
  color: $color-ink-secondary;
}

.star-pocket {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: none;
  min-width: $touch-child;
  min-height: $touch-child;
  padding: 14rpx 20rpx;
  border: 1rpx solid rgba(200, 138, 36, 0.24);
  border-radius: $radius-button;
  background: $color-reward-soft;
  color: $color-warning-ink;
}

.star-pocket__value {
  font-size: 26rpx;
  font-weight: 900;
  line-height: 1.2;
}

.star-pocket__label {
  margin-top: 6rpx;
  font-size: 18rpx;
  line-height: 1.3;
}

.buddy-entry {
  display: flex;
  align-items: center;
  gap: 16rpx;
  width: 100%;
  min-height: 112rpx;
  padding: 16rpx 22rpx;
  margin: 22rpx 0 0;
  border: 1rpx solid rgba(200, 138, 36, 0.22);
  border-radius: $radius-card;
  background: $theme-book-bg;
  color: $theme-book-fg;
  text-align: left;
  box-shadow: $shadow-soft;
}

.buddy-entry__icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  border-radius: $radius-small;
  background: $color-bg-surface;
  font-size: 34rpx;
}

.buddy-entry__copy {
  flex: 1;
  min-width: 0;
}

.buddy-entry__title,
.buddy-entry__note {
  display: block;
  line-height: 1.45;
}

.buddy-entry__title {
  font-size: 29rpx;
  font-weight: 900;
  color: $color-ink;
}

.buddy-entry__note {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: $theme-book-fg;
}

.buddy-entry__arrow {
  flex: none;
  font-size: 40rpx;
}

.today-trip {
  padding: 26rpx;
  border: 1rpx solid rgba(47, 93, 80, 0.14);
  border-radius: $radius-lg;
  background: linear-gradient(145deg, $color-brand-soft 0%, $color-success-soft 100%);
  box-shadow: $shadow-soft;
}

.today-trip__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.today-trip__tag {
  font-size: 21rpx;
  font-weight: 800;
  color: $color-brand;
}

.today-trip__progress {
  font-size: 20rpx;
  font-weight: 700;
  color: $color-ink-secondary;
}

.today-trip__body {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-height: 130rpx;
  margin-top: 12rpx;
}

.today-trip__copy {
  flex: 1;
  min-width: 0;
}

.today-trip__title {
  display: block;
  font-size: 31rpx;
  line-height: 1.45;
  font-weight: 900;
  color: $color-ink;
}

.today-trip__note {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  line-height: 1.55;
  color: $color-ink-secondary;
}

.today-trip__car {
  width: 155rpx;
  height: 116rpx;
  flex: none;
}

.home-primary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: $touch-child;
  margin: 18rpx 0 14rpx;
  padding: 18rpx 26rpx;
  border-radius: $radius-button;
  background: $color-brand;
  color: #ffffff;
  font-size: 27rpx;
  font-weight: 800;
  line-height: 1.4;
  box-shadow: $shadow-button;
}

.home-primary__arrow {
  flex: none;
  margin-left: 12rpx;
  font-size: 35rpx;
}

.resume-trip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  width: 100%;
  min-height: $touch-min;
  padding: 12rpx 4rpx 20rpx;
  text-align: left;
  color: $color-brand;
}

.resume-trip__copy {
  flex: 1;
  min-width: 0;
}

.resume-trip__title,
.resume-trip__note {
  display: block;
  line-height: 1.5;
  font-size: 22rpx;
}

.resume-trip__note {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.resume-trip__link {
  flex: none;
  font-size: 22rpx;
  font-weight: 800;
}

.daily-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8rpx;
}

.daily-step {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9rpx;
  width: 100%;
  min-width: 0;
  min-height: $touch-child;
  padding: 10rpx 6rpx;
  border-radius: $radius-small;
  background: rgba(255, 253, 249, 0.78);
  text-align: left;
}

.daily-step__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28rpx;
  height: 28rpx;
  flex: none;
  border-radius: 50%;
  background: $color-brand-soft;
  color: $color-brand;
  font-size: 18rpx;
  font-weight: 800;
}

.daily-step--done .daily-step__mark {
  background: $color-success;
  color: #ffffff;
}

.daily-step__copy {
  min-width: 0;
}

.daily-step__title,
.daily-step__detail {
  display: block;
  line-height: 1.45;
}

.daily-step__title {
  color: $color-ink;
  font-size: 20rpx;
  font-weight: 700;
  white-space: nowrap;
}

.daily-step__detail {
  margin-top: 3rpx;
  color: $color-ink-secondary;
  font-size: 18rpx;
}

.home-section-head {
  margin: 34rpx 0 18rpx;
  gap: 12rpx;
}

.home-section-head .section-title {
  font-size: 29rpx;
  color: $color-ink;
}

.section-caption {
  flex: none;
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.world-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
}

.world-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  min-width: 0;
  min-height: $touch-child;
  padding: 20rpx 22rpx 24rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.85);
  border-radius: $radius-card;
  text-align: left;
  background: $theme-learn-bg;
  color: $theme-learn-fg;
  box-shadow: $shadow-soft;
}

.world-card--book {
  background: $theme-book-bg;
  color: $theme-book-fg;
}

.world-card--world {
  background: $theme-world-bg;
  color: $theme-world-fg;
}

.world-card--logo {
  background: $theme-logo-bg;
  color: $theme-logo-fg;
}

.world-card--town {
  background: $theme-town-bg;
  color: $theme-town-fg;
}

.world-card--space {
  background: $theme-space-bg;
  color: $theme-space-fg;
}

.world-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 9rpx;
}

.world-card__arrow {
  font-size: 27rpx;
  opacity: 0.72;
}

.world-card__title {
  font-size: 29rpx;
  line-height: 1.4;
  font-weight: 900;
  color: $color-ink;
}

.world-card__english {
  display: block;
  margin-top: 6rpx;
  font-size: 19rpx;
  line-height: 1.4;
  font-weight: 700;
}

.world-card__note {
  display: block;
  margin-top: 9rpx;
  font-size: 21rpx;
  line-height: 1.5;
  color: $color-ink-secondary;
}

.practice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12rpx;
}

.practice-card {
  display: flex;
  align-items: center;
  gap: 12rpx;
  width: 100%;
  min-width: 0;
  min-height: 112rpx;
  padding: 18rpx 16rpx;
  border-radius: $radius-button;
  border: 1rpx solid $color-line;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
  text-align: left;
}

.practice-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 52rpx;
  height: 52rpx;
  border-radius: 16rpx;
  color: $color-ink-secondary;
  background: $color-bg-subtle;
  font-size: 18rpx;
  font-weight: 900;
}

.practice-card--colors .practice-card__icon {
  color: $color-voice;
  background: $color-voice-soft;
  font-size: 32rpx;
}

.practice-card--count .practice-card__icon {
  color: $color-brand;
  background: $color-brand-soft;
}

.practice-card--traffic .practice-card__icon {
  color: $theme-world-fg;
  background: $theme-world-bg;
}

.practice-card__copy {
  flex: 1;
  min-width: 0;
}

.practice-card__title {
  display: block;
  font-size: 24rpx;
  line-height: 1.4;
  font-weight: 800;
  color: $color-ink;
}

.practice-card__note {
  display: block;
  margin-top: 6rpx;
  font-size: 19rpx;
  line-height: 1.5;
  color: $color-ink-secondary;
}

.practice-card__arrow {
  font-size: 27rpx;
  color: $color-ink-tertiary;
  flex: none;
}

.coplay-drawer {
  margin-top: 28rpx;
  padding: 20rpx 22rpx;
  border-radius: $radius-card;
  border: 1rpx solid $color-line;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.coplay-drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  width: 100%;
  min-height: $touch-min;
  text-align: left;
}

.coplay-drawer__copy {
  flex: 1;
  min-width: 0;
}

.coplay-drawer__copy .section-title {
  margin: 0;
  font-size: 27rpx;
}

.coplay-drawer__note {
  display: block;
  margin-top: 4rpx;
  font-size: 20rpx;
  line-height: 1.45;
  color: $color-ink-secondary;
}

.coplay-drawer__toggle {
  flex: none;
  padding: 10rpx 16rpx;
  border-radius: $radius-pill;
  background: $color-brand-soft;
  color: $color-brand;
  font-size: 20rpx;
  font-weight: 800;
}

.coplay-quick-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10rpx;
  margin-top: 14rpx;
}

.coplay-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  min-height: $touch-min;
  padding: 10rpx 8rpx;
  border-radius: $radius-small;
  background: $color-bg-subtle;
  color: $color-ink;
  font-size: 20rpx;
  font-weight: 700;
  white-space: nowrap;
}

.family-tools {
  margin-top: 14rpx;
  padding: 0 6rpx;
  border-top: 1rpx solid $color-line;
}

.tool-row {
  display: flex;
  align-items: center;
  gap: 18rpx;
  width: 100%;
  min-height: $touch-child;
  padding: 22rpx 0;
  border-bottom: 1rpx solid $color-line;
  text-align: left;
}

.tool-row--last {
  border-bottom: 0;
}

.tool-row__icon {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 64rpx;
  height: 64rpx;
  border-radius: $radius-small;
  flex: none;
  font-size: 30rpx;
}

.tool-row__icon--music {
  color: $theme-learn-fg;
  background: $theme-learn-bg;
}

.tool-row__icon--family {
  color: $color-voice;
  background: $color-voice-soft;
}

.tool-row__icon--voice {
  color: $color-brand;
  background: $color-brand-soft;
}

.tool-row__copy {
  flex: 1;
  min-width: 0;
}

.tool-row__title {
  display: block;
  font-size: 25rpx;
  font-weight: 800;
  line-height: 1.5;
  color: $color-ink;
}

.tool-row__note {
  display: block;
  margin-top: 5rpx;
  font-size: 21rpx;
  line-height: 1.6;
  color: $color-ink-secondary;
}

.tool-row__arrow {
  font-size: 29rpx;
  color: $color-ink-tertiary;
  flex: none;
}

.review-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  min-height: $touch-child;
  gap: 16rpx;
  padding: 24rpx;
  margin-top: 20rpx;
  border-radius: $radius-card;
  background: $color-warning-soft;
  text-align: left;
}

.review-card__copy {
  flex: 1;
  min-width: 0;
}

.review-card__title {
  display: block;
  font-size: 25rpx;
  line-height: 1.5;
  font-weight: 800;
  color: $color-warning-ink;
}

.review-card__note {
  display: block;
  font-size: 21rpx;
  line-height: 1.6;
  color: $color-warning-ink;
  margin-top: 6rpx;
}

.review-card__link {
  font-size: 21rpx;
  font-weight: 800;
  color: $color-warning-ink;
  flex: none;
}

.parent-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14rpx;
  width: 100%;
  min-height: $touch-min;
  padding: 26rpx 8rpx;
  margin-top: 8rpx;
  text-align: left;
}

.parent-summary__copy {
  flex: 1;
  min-width: 0;
}

.parent-summary__title {
  display: block;
  font-size: 24rpx;
  line-height: 1.5;
  font-weight: 800;
  color: $color-ink;
}

.parent-summary__note {
  display: block;
  margin-top: 6rpx;
  font-size: 21rpx;
  line-height: 1.6;
  color: $color-ink-secondary;
}

.parent-summary__link {
  font-size: 21rpx;
  font-weight: 800;
  flex: none;
  color: $color-brand;
}

.home-footnote {
  display: block;
  text-align: center;
  font-size: 20rpx;
  line-height: 1.6;
  color: $color-ink-tertiary;
  padding-bottom: 12rpx;
}

@media (max-width: 350px) {
  .today-trip__car {
    width: 128rpx;
    height: 105rpx;
  }

  .today-trip__title {
    font-size: 29rpx;
  }

  .daily-step {
    gap: 6rpx;
  }

  .world-card {
    padding: 18rpx;
  }

  .practice-card {
    gap: 8rpx;
    padding: 18rpx 12rpx;
  }

  .practice-card__icon {
    width: 43rpx;
  }

  .practice-card__arrow {
    display: none;
  }

  .coplay-quick-row {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 680px) {
  .world-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .family-tools {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 24rpx;
  }
}
</style>
