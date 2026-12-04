<template>
  <view class="page parent-page screen-with-nav">
    <StorageFeedback />
    <view class="parent-header">
      <text class="page-title">家长中心</text>
      <button role="button" class="settings-button" aria-label="打开孩子资料" @tap="goProfile">⌁</button>
    </view>

    <view class="child-card soft-card">
      <view class="child-card__avatar">{{ childInitial }}</view>
      <view class="child-card__copy">
        <text class="child-card__name">{{ childName }}</text>
        <text class="child-card__age">亲子阅读 · Level {{ book.level }}</text>
      </view>
      <button role="button" class="child-card__switch" @tap="goProfile">编辑资料</button>
    </view>

    <button role="button" class="playground-report soft-card wordbook-entry" @tap="goWordbook"><view><text class="playground-report__title">我的单词本</text><text class="playground-report__detail">{{ playgroundWordCount }} 个主题词 · 听过 {{ wordSummary.heard }} 个 · 收藏、点读和复习</text></view><text class="playground-report__more">打开 ›</text></button>

    <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-family/routines/index' })"><view><text class="playground-report__title">生活里的英语</text><text class="playground-report__detail">6 个生活场景 · 一句示范、一个动作与七天陪玩足迹</text></view><text class="playground-report__more">打开 ›</text></button>
    <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-family/listen/index' })"><view><text class="playground-report__title">故事陪听室</text><text class="playground-report__detail">故事和儿歌的播放列表 · 定时停止与继续听</text></view><text class="playground-report__more">打开 ›</text></button>

    <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-speech/index/index' })"><view><text class="playground-report__title">小小演说家 · 4–5 岁</text><text class="playground-report__detail">每天一分钟 · 中英各 10 篇 · 先听示范，再录音回听</text></view><text class="playground-report__more">打开 ›</text></button>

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

    <button role="button" class="playground-report soft-card" @tap="goPlayground">
      <view>
        <text class="playground-report__title">小小英语乐园</text>
        <text class="playground-report__detail">已探索 {{ playgroundDoneCount }} / {{ playgroundTopics.length }} 个主题 · 已点读 {{ playgroundHeardCount }} / {{ playgroundWordCount }} 个词</text>
      </view>
      <text class="playground-report__more">查看 ›</text>
    </button>

    <view class="playground-report soft-card"><view><text class="playground-report__title">小耳朵的找图记录</text><text class="playground-report__detail">听过 {{ wordSummary.heard }} 个词 · 独立找对 {{ wordSummary.independent }} 个词 · 待复习 {{ wordSummary.review }} 个词</text><text class="playground-report__detail">新记录需先播放本题英语提示，再第一次选对；重试后的正确答案不算独立找对。已有记录保留。</text></view><button role="button" v-if="wordSummary.review" class="playground-report__more" @tap="goReview">陪孩子复习 ›</button></view>

    <button role="button" class="playground-report adventure-report soft-card" @tap="goAdventure"><view><text class="playground-report__title">车车英语小冒险</text><text class="playground-report__detail">已送达 {{ deliveryDoneCount }} / {{ deliveryMissions.length }} 个故事 · 已表演 {{ roleplayDoneCount }} / {{ roleplayScenes.length }} 个场景</text><text class="playground-report__detail">陪玩完成记录，随时可以换角色再演。</text></view><text class="playground-report__more">去玩 ›</text></button>

    <button role="button" class="playground-report soft-card" @tap="navigate({ url: '/pkg-buddy/story-recorder/index?view=library' })"><view><text class="playground-report__title">我的故事</text><text class="playground-report__detail">回听孩子讲的故事 · 整理草稿与文字</text></view><text class="playground-report__more">打开 ›</text></button>
    <button role="button" class="playground-report soft-card" @tap="goRecordings"><view><text class="playground-report__title">孩子的录音小册</text><text class="playground-report__detail">本机保存 {{ learningState.repeatRecords.length }} 条 · 回听、导出音频和备份</text></view><text class="playground-report__more">打开 ›</text></button>

    <view class="parent-advice soft-card">
      <view class="parent-advice__icon">♥</view>
      <view>
        <text class="parent-advice__title">家长建议</text>
        <text class="parent-advice__text">{{ parentTip.activity || "每天 15 分钟，用听、指、说的节奏陪孩子读一本小绘本。" }}</text>
      </view>
    </view>

    <BottomNav active="parent" />
  </view>
</template>

<script setup lang="ts">
import StorageFeedback from "@/components/StorageFeedback.vue";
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
import { highResolutionAsset } from "@/services/assetService";
import { getCurrentWeekActivity, getHomeStats, getLearningState } from "@/services/progressService";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const bookId = ref(getTodayBook().id);
function goRecordings() { navigate({ url: "/pkg-reading/recordings/index" }); }
const stats = ref(getHomeStats());
const learningState = ref(getLearningState());
const cartownProgress = ref(getCartownProgress());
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
  weekActivity.value = getCurrentWeekActivity();
}

function goWordbook() { navigate({ url: "/pkg-user/wordbook/index" }); }

function goProfile() {
  navigate({ url: "/pkg-user/profile/index" });
}

function goPlayground() {
  navigate({ url: "/pkg-learning/playground/index" });
}
function goAdventure() { navigate({ url: "/pkg-adventure/index/index" }); }
</script>

<style scoped lang="scss">
.report-note { display:block; margin-bottom:22rpx; font-size:22rpx; line-height:1.5; color:$color-muted; }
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
  width: 64rpx;
  height: 64rpx;
  border: 1rpx solid $color-line;
  border-radius: 50%;
  font-size: 27rpx;
  color: $color-primary-dark;
  background: #fffdf9;
}

.child-card {
  display: grid;
  grid-template-columns: 70rpx 1fr auto;
  gap: 16rpx;
  align-items: center;
  padding: 20rpx 22rpx;
}

.child-card__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  font-size: 27rpx;
  font-weight: 800;
  color: #6f472f;
  background: #f1dcc4;
}

.child-card__name,
.child-card__age {
  display: block;
}

.child-card__name {
  font-size: 27rpx;
  font-weight: 800;
  color: $color-primary-dark;
}

.child-card__age {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: $color-muted;
}

.child-card__switch {
  min-height: 52rpx;
  padding: 0 18rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  font-size: 19rpx;
  color: $color-muted;
  background: #f7f3ec;
}

.week-card {
  position: relative;
  min-height: 226rpx;
  margin-top: 18rpx;
  padding: 28rpx;
  overflow: hidden;
  background: #e7eee4;
}

.week-card__label,
.week-card__delta {
  display: block;
}

.week-card__label {
  font-size: 23rpx;
  font-weight: 800;
  color: $color-primary-dark;
}

.week-card__time-row {
  display: flex;
  align-items: baseline;
  gap: 7rpx;
  margin-top: 18rpx;
}

.week-card__time {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 66rpx;
  font-weight: 700;
  color: #1f2f43;
}

.week-card__unit {
  font-size: 23rpx;
  color: $color-muted;
}

.week-card__delta {
  margin-top: 8rpx;
  font-size: 20rpx;
  color: #71806d;
}

.week-card__image {
  position: absolute;
  right: 16rpx;
  bottom: 0;
  width: 218rpx;
  height: 194rpx;
  border-radius: $radius-card $radius-card 0 0;
  opacity: 0.86;
}

.streak-card,
.progress-card,
.report-card {
  margin-top: 18rpx;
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
  color: $color-muted;
}

.streak-card__value {
  margin-top: 5rpx;
  font-size: 28rpx;
  font-weight: 800;
  color: $color-primary-dark;
}

.streak-card__badge {
  padding: 7rpx 14rpx;
  border-radius: $radius-pill;
  font-size: 19rpx;
  color: #6a805f;
  background: #e9efe4;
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
  color: #8b857e;
  background: #eee9e1;
}

.streak-day__dot--done {
  color: #ffffff;
  background: #8ba77f;
}

.streak-day__dot--today {
  color: #ffffff;
  background: #c88e31;
}

.streak-day__label {
  font-size: 18rpx;
  color: $color-muted;
}

.progress-card__head,
.report-card__head {
  margin: 0 0 18rpx;
}

.progress-card__percent,
.report-card__date {
  font-size: 21rpx;
  color: $color-muted;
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
  color: $color-primary-dark;
}

.progress-card__desc {
  margin-top: 5rpx;
  font-size: 20rpx;
  color: $color-muted;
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
  background: #c48a28;
}

.progress-track {
  height: 13rpx;
  margin-top: 20rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: #ebe5dc;
}

.progress-track__fill {
  height: 100%;
  border-radius: inherit;
  background: #7f9f76;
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
  color: $color-muted;
}

.skill-row__score {
  text-align: right;
}

.skill-row__track {
  height: 11rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: #ebe5dc;
}

.skill-row__fill {
  height: 100%;
  border-radius: inherit;
  background: #d09a3d;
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
  font-size: 31rpx;
  font-weight: 700;
  color: $color-primary-dark;
}

.report-stat__label {
  margin-top: 4rpx;
  font-size: 18rpx;
  color: $color-muted;
}

.parent-advice {
  display: grid;
  grid-template-columns: 54rpx 1fr;
  gap: 16rpx;
  margin-top: 18rpx;
  padding: 22rpx;
  background: #f7eee8;
}

.playground-report {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14rpx;
  width: 100%;
  margin-top: 18rpx;
  padding: 22rpx;
  text-align: left;
  background: #eaf3e5;
}

.playground-report__title,.playground-report__detail { display: block; }
.playground-report__title { font-size: 23rpx; font-weight: 900; color: $color-primary-dark; }
.playground-report__detail { margin-top: 6rpx; font-size: 19rpx; line-height: 1.4; color: $color-muted; }
.playground-report__more { flex: none; font-size: 20rpx; font-weight: 800; color: #4b8063; }
.adventure-report { background: #f7eedc; }

.parent-advice__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50rpx;
  height: 50rpx;
  border-radius: 50%;
  font-size: 22rpx;
  color: #ffffff;
  background: $color-primary;
}

.parent-advice__title,
.parent-advice__text {
  display: block;
}

.parent-advice__title {
  font-size: 23rpx;
  font-weight: 800;
  color: $color-primary-dark;
}

.parent-advice__text {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: $color-muted;
  line-height: 1.46;
}
</style>
