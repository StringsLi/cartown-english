<template>
  <view class="page page--parent parent-page screen-with-nav">
    <StorageFeedback />
    <view class="parent-header">
      <text class="page-title">家长中心</text>
      <button role="button" class="settings-button" aria-label="打开孩子资料" @tap="requestOpenProfile">⌁</button>
    </view>

    <view class="child-card soft-card">
      <view class="child-card__avatar">{{ childInitial }}</view>
      <view class="child-card__copy">
        <text class="child-card__name">{{ childName }}</text>
        <text class="child-card__age">亲子阅读 · Level {{ book.level }}</text>
      </view>
      <button role="button" class="child-card__switch" @tap="requestOpenProfile">资料与隐私</button>
    </view>

    <view class="segmented-tabs parent-tabs" role="tablist" aria-label="家长中心栏目">
      <button role="button" class="segmented-tabs__tab" :class="{ 'segmented-tabs__tab--active': activeTab === 'overview' }" :aria-pressed="activeTab === 'overview'" @tap="activeTab = 'overview'">成长看板</button>
      <button role="button" class="segmented-tabs__tab" :class="{ 'segmented-tabs__tab--active': activeTab === 'works' }" :aria-pressed="activeTab === 'works'" @tap="activeTab = 'works'">作品词库</button>
      <button role="button" class="segmented-tabs__tab" :class="{ 'segmented-tabs__tab--active': activeTab === 'coplay' }" :aria-pressed="activeTab === 'coplay'" @tap="activeTab = 'coplay'">陪玩工具</button>
    </view>

    <view v-if="activeTab === 'overview'" class="parent-panel">
      <view class="parent-kpi-grid">
        <view class="week-card soft-card">
          <view>
            <text class="week-card__label">本周阅读时长</text>
            <view class="week-card__time-row">
              <text class="week-card__time">{{ weeklyMinutes }}</text>
              <text class="week-card__unit">分钟</text>
            </view>
            <text class="week-card__delta">{{ weeklyDeltaText }}</text>
          </view>
          <view class="week-card__image"><CachedImage :src="'/static/first-books/mom/cover.jpg'" mode="aspectFill" /></view>
        </view>

        <view class="streak-card soft-card">
          <view class="streak-card__head">
            <view>
              <text class="streak-card__label">阅读打卡</text>
              <text class="streak-card__value">连续打卡 {{ stats.streakDays }} 天</text>
            </view>
            <text class="streak-card__badge">本周</text>
          </view>
          <view class="streak-days">
            <view v-for="day in weekActivity" :key="day.dateKey" class="streak-day">
              <view class="streak-day__dot" :class="{ 'streak-day__dot--done': day.done, 'streak-day__dot--today': day.isToday }">
                {{ day.done ? "✓" : day.isToday ? "·" : "" }}
              </view>
              <text class="streak-day__label">{{ day.label }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="progress-card soft-card">
        <view class="section-head progress-card__head">
          <text class="section-title">阅读进度</text>
          <text class="progress-card__percent">{{ readingPercent }}%</text>
        </view>
        <view class="progress-card__level-row">
          <view>
            <text class="progress-card__level">L{{ book.level }} 级别</text>
            <text class="progress-card__desc">已完成 {{ stats.readBookCount }} / {{ mockBooks.length }} 本</text>
          </view>
          <view class="level-medal">L{{ book.level }}</view>
        </view>
        <view class="progress-track">
          <view class="progress-track__fill" :style="{ width: `${readingPercent}%` }" />
        </view>
      </view>

      <view class="report-card soft-card">
        <view class="section-head report-card__head">
          <text class="section-title">学习报告</text>
          <text class="report-card__date">累计记录</text>
        </view>
        <text class="report-note">以下为参与记录，帮助安排陪伴节奏。</text>
        <view v-for="skill in activityMetrics" :key="skill.label" class="skill-row">
          <text class="skill-row__label">{{ skill.label }}</text>
          <view class="skill-row__track">
            <view class="skill-row__fill" :style="{ width: `${skill.percent}%` }" />
          </view>
          <text class="skill-row__score">{{ skill.value }}</text>
        </view>
        <view class="report-card__summary">
          <view class="report-stat">
            <text class="report-stat__value">{{ stats.learnedWordCount }}</text>
            <text class="report-stat__label">绘本词汇</text>
          </view>
          <view class="report-stat">
            <text class="report-stat__value">{{ learningState.repeatRecords.length }}</text>
            <text class="report-stat__label">保存录音</text>
          </view>
          <view class="report-stat">
            <text class="report-stat__value">{{ cartownProgress.stars }}</text>
            <text class="report-stat__label">主题星星</text>
          </view>
        </view>
      </view>

      <view class="playground-report soft-card"><view><text class="playground-report__title">小耳朵的找图记录</text><text class="playground-report__detail">听过 {{ wordSummary.heard }} 个词 · 独立找对 {{ wordSummary.independent }} 个词 · 待复习 {{ wordSummary.review }} 个词</text><text class="playground-report__detail">新记录需先播放本题英语提示，再第一次选对；重试后的正确答案不算独立找对。已有记录保留。</text></view><button role="button" v-if="wordSummary.review" class="playground-report__more" @tap="goReview">陪孩子复习 ›</button></view>

      <button role="button" class="playground-report soft-card" @tap="goPlayground">
        <view>
          <text class="playground-report__title">小小英语乐园</text>
          <text class="playground-report__detail">已探索 {{ playgroundDoneCount }} / {{ playgroundTopics.length }} 个主题 · 已点读 {{ playgroundHeardCount }} / {{ playgroundWordCount }} 个词</text>
        </view>
        <text class="playground-report__more">查看 ›</text>
      </button>

      <button role="button" class="playground-report adventure-report soft-card" @tap="goAdventure"><view><text class="playground-report__title">车车英语小冒险</text><text class="playground-report__detail">已送达 {{ deliveryDoneCount }} / {{ deliveryMissions.length }} 个故事 · 已表演 {{ roleplayDoneCount }} / {{ roleplayScenes.length }} 个场景</text><text class="playground-report__detail">陪玩完成记录，随时可以换角色再演。</text></view><text class="playground-report__more">去玩 ›</text></button>

      <view class="parent-advice soft-card">
        <view class="parent-advice__icon">♥</view>
        <view>
          <text class="parent-advice__title">家长建议</text>
          <text class="parent-advice__text">{{ parentTip.activity || "每天 15 分钟，用听、指、说的节奏陪孩子读一本小绘本。" }}</text>
        </view>
      </view>
    </view>

    <view v-else-if="activeTab === 'works'" class="parent-panel">
      <button role="button" class="playground-report soft-card" @tap="goRecordings"><view><text class="playground-report__title">孩子的录音小册</text><text class="playground-report__detail">本机保存 {{ learningState.repeatRecords.length }} 条 · 回听、导出音频和备份</text></view><text class="playground-report__more">打开 ›</text></button>
      <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-buddy/story-recorder/index?view=library' })"><view><text class="playground-report__title">我的故事收纳册</text><text class="playground-report__detail">本机保存 {{ localSummary.storyCount }} 篇故事 · 回听孩子讲的故事与文字稿</text></view><text class="playground-report__more">打开 ›</text></button>
      <button role="button" class="playground-report soft-card wordbook-entry" @tap="goWordbook"><view><text class="playground-report__title">我的单词本</text><text class="playground-report__detail">{{ playgroundWordCount }} 个主题词 · 听过 {{ wordSummary.heard }} 个 · 收藏、点读和复习</text></view><text class="playground-report__more">打开 ›</text></button>
    </view>

    <view v-else class="parent-panel">
      <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-family/routines/index' })"><view><text class="playground-report__title">生活里的英语</text><text class="playground-report__detail">6 个生活场景 · 一句示范、一个动作与七天陪玩足迹</text></view><text class="playground-report__more">打开 ›</text></button>
      <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-family/listen/index' })"><view><text class="playground-report__title">故事陪听室</text><text class="playground-report__detail">故事和儿歌的播放列表 · 定时停止与继续听</text></view><text class="playground-report__more">打开 ›</text></button>
      <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-speech/index/index' })"><view><text class="playground-report__title">小小演说家 · 4–5 岁</text><text class="playground-report__detail">每天一分钟 · 中英各 10 篇 · 先听示范，再录音回听</text></view><text class="playground-report__more">打开 ›</text></button>
      <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-music/index/index' })"><view><text class="playground-report__title">小小儿歌电台</text><text class="playground-report__detail">听节奏、学律动，睡前和出门路上轻松听</text></view><text class="playground-report__more">打开 ›</text></button>
      <view class="parent-advice soft-card">
        <view class="parent-advice__icon">♥</view>
        <view>
          <text class="parent-advice__title">家长建议</text>
          <text class="parent-advice__text">{{ parentTip.activity || "每天 15 分钟，用听、指、说的节奏陪孩子读一本小绘本。" }}</text>
        </view>
      </view>
    </view>

    <ParentGateModal
      :visible="showGate"
      title="进入资料与数据设置"
      description="该页面包含昵称、缓存清理与数据清除等家长操作，请先完成算式确认。"
      @verified="handleGateVerified"
      @cancel="showGate = false"
    />
    <BottomNav active="parent" />
  </view>
</template>

<script setup lang="ts">
import StorageFeedback from "@/components/StorageFeedback.vue";
import ParentGateModal from "@/components/ParentGateModal.vue";
import { navigate } from "@/services/navigationService";
import CachedImage from "@/components/CachedImage.vue";
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import BottomNav from "@/components/BottomNav.vue";
import { getBookById, getParentTip, getTodayBook } from "@/services/bookService";
import { getPlaygroundSummary, getReviewTopic } from "@/services/playgroundLearningService";
import { mockBooks } from "@/mock/books";
import { getCartownProgress } from "@/services/cartownProgressService";
import { playgroundTopics, playgroundWordCount } from "@/mock/playground";
import { deliveryMissions, roleplayScenes } from "@/mock/adventures";
import { getCurrentWeekActivity, getHomeStats, getLearningState } from "@/services/progressService";
import { getLocalDataSummary } from "@/services/storageRegistry";
import { isParentGateUnlocked } from "@/utils/parentGate";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const activeTab = ref<"overview" | "works" | "coplay">("overview");
const showGate = ref(false);
const bookId = ref(getTodayBook().id);
function goRecordings() { navigate({ url: "/pkg-reading/recordings/index" }); }
const stats = ref(getHomeStats());
const learningState = ref(getLearningState());
const cartownProgress = ref(getCartownProgress());
const localSummary = ref(getLocalDataSummary());
const wordSummary = ref(getPlaygroundSummary(cartownProgress.value.playgroundHeardWordIds));
function goReview() { const topic = getReviewTopic(); if (topic) navigate({ url: `/pkg-learning/playground-game/index?topic=${topic.id}&mode=quiz&review=1` }); }
const weekActivity = ref(getCurrentWeekActivity());
const book = computed(() => getBookById(bookId.value) ?? getTodayBook());
const parentTip = computed(() => getParentTip(book.value.id));
const childName = computed(() => learningState.value.childNickname || "宝贝");
const childInitial = computed(() => childName.value.slice(0, 1).toUpperCase());
const weeklyMinutes = computed(() => {
  const seconds = stats.value.weeklyReadingSeconds;
  if (seconds > 0 && seconds < 60) return "<1";
  return String(Math.round(seconds / 60));
});
const weeklyDeltaText = computed(() => {
  const difference = Math.round((stats.value.weeklyReadingSeconds - stats.value.previousWeeklyReadingSeconds) / 60);
  if (difference === 0) return "与上周持平";
  return difference > 0 ? `比上周多 ${difference} 分钟` : `比上周少 ${Math.abs(difference)} 分钟`;
});
const readingPercent = computed(() => Math.min(100, Math.round((stats.value.readBookCount / mockBooks.length) * 100)));
const playgroundHeardCount = computed(() => playgroundTopics.reduce((count, topic) => count + topic.items.filter((item) => cartownProgress.value.playgroundHeardWordIds.includes(`${topic.id}:${item.id}`)).length, 0));
const playgroundDoneCount = computed(() => playgroundTopics.filter((topic) => cartownProgress.value.playgroundCompletedTopicIds.includes(topic.id)).length);
const deliveryDoneCount = computed(() => deliveryMissions.filter(mission => cartownProgress.value.completedDeliveryMissionIds.includes(mission.id)).length);
const roleplayDoneCount = computed(() => roleplayScenes.filter(scene => cartownProgress.value.completedRoleplaySceneIds.includes(scene.id)).length);
const activityMetrics = computed(() => [
  { label: "绘本", value: `${stats.value.readBookCount}/${mockBooks.length}`, percent: readingPercent.value },
  { label: "点读", value: `${playgroundHeardCount.value}/${playgroundWordCount}`, percent: playgroundHeardCount.value / playgroundWordCount * 100 },
  { label: "找图", value: `${wordSummary.value.independent}/${playgroundWordCount}`, percent: wordSummary.value.independent / playgroundWordCount * 100 }
]);

onLoad((query) => {
  const params = query as Record<string, string | undefined>;
  bookId.value = params.bookId || getTodayBook().id;
});

onShow(refreshReport);

function refreshReport() {
  wordSummary.value = getPlaygroundSummary(getCartownProgress().playgroundHeardWordIds);
  stats.value = getHomeStats();
  learningState.value = getLearningState();
  cartownProgress.value = getCartownProgress();
  localSummary.value = getLocalDataSummary();
  weekActivity.value = getCurrentWeekActivity();
}

function goWordbook() { navigate({ url: "/pkg-user/wordbook/index" }); }

function requestOpenProfile() {
  if (isParentGateUnlocked()) {
    goProfile();
    return;
  }
  showGate.value = true;
}

function handleGateVerified() {
  showGate.value = false;
  goProfile();
}

function goProfile() {
  navigate({ url: "/pkg-user/profile/index" });
}

function goPlayground() {
  navigate({ url: "/pkg-learning/playground/index" });
}
function goAdventure() { navigate({ url: "/pkg-adventure/index/index" }); }
</script>

<style scoped lang="scss">
.parent-group-title {
  display: block;
  margin: 30rpx 4rpx 4rpx;
  font-size: 21rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: $parent-accent;
}

.report-note {
  display: block;
  margin-bottom: 22rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: $color-ink-secondary;
}

.parent-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4rpx 0 20rpx;
}

.settings-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: $touch-min;
  height: $touch-min;
  border: 1rpx solid $color-line;
  border-radius: 50%;
  font-size: 28rpx;
  color: $color-brand;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.child-card {
  display: grid;
  grid-template-columns: 72rpx 1fr auto;
  gap: 16rpx;
  align-items: center;
  padding: 22rpx;
}

.child-card__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  font-size: 28rpx;
  font-weight: 800;
  color: $color-brand;
  background: $color-brand-soft;
}

.child-card__name,
.child-card__age {
  display: block;
}

.child-card__name {
  font-size: 27rpx;
  font-weight: 800;
  color: $color-ink;
}

.child-card__age {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.child-card__switch {
  display: flex;
  align-items: center;
  min-height: $touch-min;
  padding: 0 22rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  font-size: 21rpx;
  font-weight: 700;
  color: $color-brand;
  background: $parent-surface-muted;
}

.week-card {
  position: relative;
  min-height: 226rpx;
  margin-top: 14rpx;
  padding: 28rpx;
  overflow: hidden;
  background: $color-bg-surface;
}

.week-card__label,
.week-card__delta {
  display: block;
}

.week-card__label {
  font-size: 23rpx;
  font-weight: 800;
  color: $color-ink;
}

.week-card__time-row {
  display: flex;
  align-items: baseline;
  gap: 7rpx;
  margin-top: 18rpx;
}

.week-card__time {
  font-family: Georgia, "Times New Roman", serif;
  font-variant-numeric: tabular-nums;
  font-size: 64rpx;
  font-weight: 700;
  color: $color-ink;
}

.week-card__unit {
  font-size: 23rpx;
  color: $color-ink-secondary;
}

.week-card__delta {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: $parent-accent;
}

.week-card__image {
  position: absolute;
  right: 16rpx;
  bottom: 0;
  width: 218rpx;
  height: 194rpx;
  border-radius: $radius-card $radius-card 0 0;
  opacity: 0.9;
}

.streak-card,
.progress-card,
.report-card {
  margin-top: 16rpx;
  padding: 24rpx;
}

.streak-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.streak-card__label,
.streak-card__value {
  display: block;
}

.streak-card__label {
  font-size: 21rpx;
  color: $color-ink-secondary;
}

.streak-card__value {
  margin-top: 5rpx;
  font-size: 28rpx;
  font-weight: 800;
  color: $color-ink;
  font-variant-numeric: tabular-nums;
}

.streak-card__badge {
  padding: 7rpx 16rpx;
  border-radius: $radius-pill;
  font-size: 19rpx;
  font-weight: 700;
  color: $parent-accent;
  background: $parent-surface-muted;
}

.streak-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8rpx;
  margin-top: 22rpx;
}

.streak-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.streak-day__dot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46rpx;
  height: 46rpx;
  border-radius: 50%;
  font-size: 19rpx;
  color: $color-ink-tertiary;
  background: $parent-surface-muted;
}

.streak-day__dot--done {
  color: #ffffff;
  background: $color-success;
}

.streak-day__dot--today {
  color: #ffffff;
  background: $color-reward;
}

.streak-day__label {
  font-size: 18rpx;
  color: $color-ink-secondary;
}

.progress-card__head,
.report-card__head {
  margin: 0 0 18rpx;
}

.progress-card__percent,
.report-card__date {
  font-size: 21rpx;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: $color-ink-secondary;
}

.progress-card__level-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.progress-card__level,
.progress-card__desc {
  display: block;
}

.progress-card__level {
  font-size: 27rpx;
  font-weight: 800;
  color: $color-ink;
}

.progress-card__desc {
  margin-top: 5rpx;
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.level-medal {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76rpx;
  height: 76rpx;
  border-radius: 50%;
  font-size: 26rpx;
  font-weight: 800;
  color: #ffffff;
  background: $color-reward;
}

.progress-track {
  height: 12rpx;
  margin-top: 20rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: $color-bg-subtle;
}

.progress-track__fill {
  height: 100%;
  border-radius: inherit;
  background: $color-success;
}

.skill-row {
  display: grid;
  grid-template-columns: 64rpx 1fr 90rpx;
  gap: 14rpx;
  align-items: center;
  margin-top: 15rpx;
}

.skill-row__label,
.skill-row__score {
  font-size: 20rpx;
  color: $color-ink-secondary;
  font-variant-numeric: tabular-nums;
}

.skill-row__score {
  text-align: right;
}

.skill-row__track {
  height: 10rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: $color-bg-subtle;
}

.skill-row__fill {
  height: 100%;
  border-radius: inherit;
  background: $color-brand;
}

.report-card__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12rpx;
  margin-top: 24rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid $color-line;
}

.report-stat {
  text-align: center;
}

.report-stat__value,
.report-stat__label {
  display: block;
}

.report-stat__value {
  font-family: Georgia, serif;
  font-variant-numeric: tabular-nums;
  font-size: 32rpx;
  font-weight: 700;
  color: $color-ink;
}

.report-stat__label {
  margin-top: 4rpx;
  font-size: 18rpx;
  color: $color-ink-secondary;
}

.parent-advice {
  display: grid;
  grid-template-columns: 54rpx 1fr;
  gap: 16rpx;
  margin-top: 20rpx;
  padding: 24rpx;
  background: $parent-surface-muted;
}

.playground-report {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14rpx;
  width: 100%;
  min-height: $touch-child;
  margin-top: 14rpx;
  padding: 22rpx 24rpx;
  text-align: left;
  background: $color-bg-surface;
}

.playground-report__title,
.playground-report__detail {
  display: block;
}

.playground-report__title {
  font-size: 25rpx;
  font-weight: 800;
  color: $color-ink;
}

.playground-report__detail {
  margin-top: 6rpx;
  font-size: 20rpx;
  line-height: 1.45;
  color: $color-ink-secondary;
}

.playground-report__more {
  flex: none;
  min-height: $touch-min;
  display: inline-flex;
  align-items: center;
  font-size: 21rpx;
  font-weight: 800;
  color: $color-brand;
}

.adventure-report {
  background: $color-bg-surface;
}

.parent-advice__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50rpx;
  height: 50rpx;
  border-radius: 50%;
  font-size: 22rpx;
  color: #ffffff;
  background: $color-brand;
}

.parent-advice__title,
.parent-advice__text {
  display: block;
}

.parent-advice__title {
  font-size: 24rpx;
  font-weight: 800;
  color: $color-ink;
}

.parent-advice__text {
  margin-top: 6rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
  line-height: 1.5;
}

.parent-tabs {
  margin-top: 22rpx;
}

.parent-panel {
  margin-top: 8rpx;
}

.parent-kpi-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
}

@media (min-width: 680px) {
  .parent-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16rpx;
    align-items: stretch;
  }

  .parent-kpi-grid .streak-card {
    margin-top: 14rpx;
  }
}
</style>
