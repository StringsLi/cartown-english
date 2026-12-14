<template>
  <view class="page playground-page screen-with-nav">
    <view class="welcome-row">
      <view><text class="section-kicker">HELLO, LITTLE EXPLORER</text><text class="page-title">小小英语乐园</text></view>
      <view class="star-pocket"><text>★</text><text>{{ stars }}</text></view>
    </view>
    <text class="welcome-subtitle">把英语，藏进每天的小冒险里。</text>

    <view class="content-tabs" role="tablist">
      <button v-for="tab in tabs" :key="tab.id" class="content-tabs__tab" :class="{ 'content-tabs__tab--active': activeTab === tab.id }" role="tab" :aria-selected="activeTab === tab.id" :aria-controls="tab.id + '-panel'" @tap="switchTab(tab.id)">{{ tab.label }}</button>
    </view>
    <AudioFeedback />
    <view v-if="activeTab === 'topics'" id="topics-panel" role="tabpanel">

      <view class="daily-card" :style="{ backgroundColor: suggestedTopic.tint }">
        <view class="daily-card__copy">
          <text class="daily-card__tag">今日小冒险 · 约 5–10 分钟</text>
          <text class="daily-card__title">{{ suggestedTopic.title }}</text>
          <text class="daily-card__subtitle">{{ suggestedTopic.description }}</text>
          <button role="button" class="daily-card__button" @tap="openTopic(suggestedTopic.id)">一起出发 <text>↗</text></button>
        </view>
        <image class="daily-card__art" :src="sceneArt(suggestedTopic.id)" mode="aspectFit" />
        <text class="daily-card__spark">✦</text>
      </view>

      <button role="button" v-if="reviewTopic" class="review-entry" @tap="openReview"><view><text>老朋友，再见面</text><text>{{ reviewTopic.title }} · 今天先复习 {{ reviewCount }} 个词</text></view><text>去听听 ›</text></button>
      <view class="progress-card">
        <view class="progress-card__head"><text>我们的探索地图</text><text class="progress-card__count">{{ completedCount }} / {{ playgroundTopics.length }} 个主题</text></view>
        <view class="progress-track"><view class="progress-track__fill" :style="{ width: `${completedCount / playgroundTopics.length * 100}%` }" /></view>
        <text class="progress-card__note">已点读 {{ heardCount }} / {{ playgroundWordCount }} 个词 · 完成找图，收集一枚印章</text>
      </view>

      <button role="button" class="town-entry" @tap="openAdventure"><view><text>去车车小镇冒险</text><text>开车送水果，和家长演一出小故事</text></view><text>↗</text></button>

      <button role="button" class="space-entry" @tap="openSpace"><view><text>✦ 新主题 · 太阳系小旅行</text><text>太阳、八大行星与月球 · 点读和找图</text></view><text>出发 ↗</text></button>
      <view class="section-head"><text class="section-title">今天想去哪里？</text><text class="section-caption">8 站，慢慢探索</text></view>
      <view class="topic-grid">
        <button role="button" v-for="topic in playgroundTopics" :key="topic.id" class="topic-card" :style="{ backgroundColor: topic.tint }" :aria-label="`开始${topic.title}英语游戏`" @tap="openTopic(topic.id)">
          <text class="topic-card__stamp" :class="{ 'topic-card__stamp--done': completedIds.includes(topic.id) }">{{ completedIds.includes(topic.id) ? '✓ 已探索' : `${topic.items.length} 个小伙伴` }}</text>
          <image class="topic-card__art" :src="sceneArt(topic.id)" mode="aspectFit" />
          <view class="topic-card__head"><text class="topic-card__title">{{ topic.title }}</text><text class="topic-card__arrow" :style="{ color: topic.accent }">↗</text></view>
          <text class="topic-card__english" :style="{ color: topic.accent }">{{ topic.english }}</text>
          <text class="topic-card__description">{{ topic.description }}</text><view class="topic-card__progress" :aria-label="`已听 ${topicHeardCount(topic.id)} / ${topic.items.length} 个词`"><view class="topic-card__track"><view class="topic-card__fill" :style="{ width: `${topicHeardCount(topic.id) / topic.items.length * 100}%`, backgroundColor: topic.accent }" /></view><text class="topic-card__heard">已听 {{ topicHeardCount(topic.id) }} / {{ topic.items.length }}</text></view>
        </button>
      </view>
      <view class="section-head"><text class="section-title">我的探险印章</text><text class="section-caption">每站一枚 ★</text></view>
      <view class="stamp-grid">
        <view v-for="topic in playgroundTopics" :key="`stamp-${topic.id}`" class="stamp" :class="{ 'stamp--done': completedIds.includes(topic.id) }">
          <image class="stamp__art" :src="topic.items[0].art" mode="aspectFit" /><text>{{ topic.title.slice(0, 2) }}</text><text class="stamp__status">{{ completedIds.includes(topic.id) ? '★' : '·' }}</text>
        </view>
      </view>
    </view>

    <view v-else-if="activeTab === 'chants'" class="routine-card" id="chants-panel" role="tabpanel"><text class="routine-card__title">小小节奏儿歌</text><text class="section-intro">8 首小儿歌，和孩子一起念、一起动。</text><button class="stop-button" @tap="openChants()">打开节奏儿歌 ›</button></view>

    <view v-else id="parent-panel" role="tabpanel">
      <button role="button" class="town-entry" @tap="navigate({ url: '/pkg-family/routines/index' })"><view><text>☀ 生活里的英语</text><text>刷牙、穿衣、吃饭、收玩具、洗手、晚安 · 每天一句小任务</text></view><text>›</text></button>
      <view class="section-head"><text class="section-title">英语，玩进生活里</text></view>
      <view class="routine-card"><text class="routine-card__title">今天的陪玩小配方</text><view class="routine-steps"><view><text class="routine-steps__number">01</text><text>点图听词</text></view><text class="routine-steps__arrow">›</text><view><text class="routine-steps__number">02</text><text>听音找图</text></view><text class="routine-steps__arrow">›</text><view><text class="routine-steps__number">03</text><text>离屏玩一玩</text></view></view><text class="section-intro">孩子指出来、做出动作就很好。跟着兴趣走，想停就停。</text></view>
      <view v-for="topic in playgroundTopics" :key="`parent-${topic.id}`" class="parent-topic">
        <view class="parent-topic__head"><image :src="topic.items[0].art" mode="aspectFit" /><text>{{ topic.title }}</text><text class="parent-topic__tag">生活小任务</text></view>
        <text class="parent-topic__phrase">“{{ topic.parentPhrase }}”</text><ReadAlongLink :source-key="'parent-phrase-' + topic.id" :title="topic.title + ' · 亲子英语'" :text="topic.parentPhrase" :audio="topic.parentAudio" :listen="true" return-url="/pkg-learning/playground/index?tab=parent" /><text class="parent-topic__tip">{{ topic.parentTip }}</text><view class="parent-topic__task"><text>一起试试</text><text>{{ topic.offlineTask }}</text></view>
      </view>
    </view>
    <view class="gentle-note"><text>♡</text><text>每天一点点，开心比答对更重要。</text></view>
    <text class="privacy-note">音频随小程序离线提供；探索进度保存在当前设备。</text>
    <BottomNav active="learn" />
  </view>
</template>

<script setup lang="ts">
import { navigate } from "@/services/navigationService";
import { computed, ref } from "vue";
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import { getReviewTopic, getReviewItems } from "@/services/playgroundLearningService";
import { onLoad, onHide, onShow, onUnload } from "@dcloudio/uni-app";
import BottomNav from "@/components/BottomNav.vue";
import { playgroundTopics, playgroundWordCount, getSuggestedPlaygroundTopic, type PlaygroundTopicId } from "@/mock/playground";
import { getCartownProgress } from "@/services/cartownProgressService";
import { usePageShare } from "@/composables/usePageShare";
import { stopAudio } from "@/services/audioService";

usePageShare();
type TabId = "topics" | "chants" | "parent";
const tabs: Array<{ id: TabId; label: string }> = [{ id: "topics", label: "主题小世界" }, { id: "chants", label: "节奏儿歌" }, { id: "parent", label: "亲子任务" }];
const activeTab = ref<TabId>("topics");
onLoad(options => {
  const requested = options?.tab;
  activeTab.value = typeof requested === "string" && tabs.some(tab => tab.id === requested) ? requested as TabId : "topics";
  if (activeTab.value === "chants") openChants("redirectTo");
});
const reviewTopic = ref(getReviewTopic());
const reviewCount = ref(reviewTopic.value ? getReviewItems(reviewTopic.value.id).length : 0);
const completedIds = ref<string[]>([]);
const heardIds = ref<string[]>([]);
const stars = ref(0);
const completedCount = computed(() => playgroundTopics.filter(topic => completedIds.value.includes(topic.id)).length);
const heardCount = computed(() => playgroundTopics.reduce((count, topic) => count + topic.items.filter(item => heardIds.value.includes(`${topic.id}:${item.id}`)).length, 0));
const suggestedTopic = computed(() => getSuggestedPlaygroundTopic(completedIds.value));
function topicHeardCount(id: string) { const topic = playgroundTopics.find(t => t.id === id); return topic?.items.filter(item => heardIds.value.includes(`${id}:${item.id}`)).length || 0; }
const sceneArt = (id: string) => `/pkg-learning/static/playground/art/${id === "colors" ? "blue-suv" : `scene-${id}`}.png`;
onShow(() => {
  reviewTopic.value = getReviewTopic();
  reviewCount.value = reviewTopic.value ? getReviewItems(reviewTopic.value.id).length : 0;
  const progress = getCartownProgress();
  completedIds.value = [...progress.playgroundCompletedTopicIds];
  heardIds.value = [...progress.playgroundHeardWordIds];
  stars.value = progress.stars;
});
onHide(stopAudio);
onUnload(stopAudio);
function openSpace() { navigate({ url: "/pkg-space/index/index" }); }
function openReview() { if (reviewTopic.value) navigate({ url: `/pkg-learning/playground-game/index?topic=${reviewTopic.value.id}&mode=quiz&review=1` }); }
function openTopic(topicId: PlaygroundTopicId) { stopAudio(); navigate({ url: `/pkg-learning/playground-game/index?topic=${topicId}` }); }
function switchTab(id: TabId) { stopAudio(); activeTab.value = id; if (id === "chants") openChants("redirectTo"); }
function openChants(mode: "navigateTo" | "redirectTo" = "navigateTo") { navigate({ url: "/pkg-music/index/index" }, mode); }
function openAdventure() { stopAudio(); navigate({ url: "/pkg-adventure/index/index" }); }
</script>

<style scoped lang="scss">
.playground-page {
  padding-top: 36rpx;
}

.town-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  width: 100%;
  min-height: $touch-child;
  padding: 22rpx 26rpx;
  margin-top: 22rpx;
  border: 1rpx dashed rgba(200, 138, 36, 0.35);
  border-radius: $radius-card;
  background: $color-reward-soft;
  text-align: left;
}

.town-entry view text {
  display: block;
  font-size: 25rpx;
  font-weight: 800;
  color: $color-ink;
}

.town-entry view text + text {
  margin-top: 8rpx;
  font-size: 20rpx;
  font-weight: 400;
  color: $color-warning-ink;
  line-height: 1.5;
}

.town-entry > text {
  font-size: 32rpx;
  color: $color-warning-ink;
}

.space-entry {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  min-height: 120rpx;
  margin: 24rpx 0;
  padding: 24rpx;
  border-radius: $radius-card;
  background: #16253d;
  color: #f1e4c9;
  text-align: left;
  box-sizing: border-box;
}

.space-entry text {
  display: block;
  font-size: 25rpx;
  font-weight: 800;
  line-height: 1.6;
}

.space-entry view text + text {
  font-size: 21rpx;
  font-weight: 400;
  color: #b5c4db;
}

.welcome-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.welcome-row .section-kicker {
  font-size: 18rpx;
  letter-spacing: 2rpx;
  margin-bottom: 12rpx;
}

.welcome-row .page-title {
  font-size: 42rpx;
}

.review-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
  width: 100%;
  min-height: $touch-child;
  padding: 24rpx;
  margin-top: 22rpx;
  border-radius: $radius-card;
  text-align: left;
  background: $color-warning-soft;
}

.review-entry view text {
  display: block;
  font-size: 27rpx;
  font-weight: 800;
  color: $color-warning-ink;
}

.review-entry view text + text {
  font-size: 21rpx;
  margin-top: 8rpx;
  font-weight: 400;
  color: $color-warning-ink;
}

.review-entry > text {
  flex: none;
  color: $color-warning-ink;
  font-size: 22rpx;
  font-weight: 800;
}

.welcome-subtitle {
  display: block;
  margin-top: 14rpx;
  font-size: 24rpx;
  color: $color-ink-secondary;
}

.star-pocket {
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-height: $touch-min;
  padding: 12rpx 20rpx;
  border: 1rpx solid rgba(200, 138, 36, 0.24);
  border-radius: $radius-button;
  background: $color-reward-soft;
  font-size: 25rpx;
  font-weight: 800;
  color: $color-warning-ink;
}

.star-pocket text:first-child {
  color: $color-reward;
}

.daily-card {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 300rpx;
  margin-top: 30rpx;
  padding: 28rpx;
  border-radius: $radius-lg;
  overflow: hidden;
}

.daily-card__copy {
  position: relative;
  z-index: 1;
  width: 57%;
}

.daily-card__tag,
.daily-card__title,
.daily-card__subtitle {
  display: block;
}

.daily-card__tag {
  font-size: 18rpx;
  font-weight: 700;
  color: $color-ink-secondary;
}

.daily-card__title {
  margin-top: 16rpx;
  font-size: 37rpx;
  font-weight: 900;
  color: $color-ink;
}

.daily-card__subtitle {
  margin-top: 10rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
  line-height: 1.5;
}

.daily-card__button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28rpx;
  width: 226rpx;
  min-height: $touch-child;
  margin-top: 24rpx;
  padding: 0 24rpx;
  border-radius: $radius-button;
  background: $color-brand;
  color: #ffffff;
  font-size: 24rpx;
  font-weight: 800;
  box-shadow: $shadow-button;
}

.daily-card__art {
  position: absolute;
  right: -12rpx;
  bottom: 24rpx;
  width: 325rpx;
  height: 236rpx;
}

.daily-card__spark {
  position: absolute;
  top: 26rpx;
  right: 40rpx;
  color: $color-reward;
  font-size: 36rpx;
}

.progress-card {
  margin-top: 20rpx;
  padding: 24rpx;
  background: $color-bg-surface;
  border: 1rpx solid $color-line;
  border-radius: $radius-card;
  box-shadow: $shadow-soft;
}

.progress-card__head {
  display: flex;
  justify-content: space-between;
  gap: 10rpx;
  font-size: 23rpx;
  font-weight: 800;
  color: $color-ink;
}

.progress-card__count {
  font-size: 20rpx;
  color: $color-brand;
}

.progress-track {
  height: 10rpx;
  margin: 18rpx 0 14rpx;
  background: $color-bg-subtle;
  border-radius: $radius-pill;
  overflow: hidden;
}

.progress-track__fill {
  height: 100%;
  border-radius: $radius-pill;
  background: $color-success;
  transition: width 0.25s;
}

.progress-card__note {
  display: block;
  font-size: 19rpx;
  color: $color-ink-secondary;
  line-height: 1.5;
}

.content-tabs {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  gap: 6rpx;
  padding: 8rpx;
  margin-top: 28rpx;
  background: $color-bg-subtle;
  border-radius: $radius-page;
}

.content-tabs__tab {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: $touch-min;
  border-radius: $radius-small;
  font-size: 23rpx;
  font-weight: 800;
  color: $color-ink-secondary;
}

.content-tabs__tab--active {
  color: $color-brand;
  background: $color-bg-surface;
  box-shadow: 0 2rpx 8rpx rgba(36, 59, 53, 0.08);
}

.section-caption {
  font-size: 19rpx;
  color: $color-ink-secondary;
}

.section-intro {
  display: block;
  margin: 10rpx 0 20rpx;
  font-size: 22rpx;
  color: $color-ink-secondary;
  line-height: 1.6;
}

.topic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}

.topic-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  min-width: 0;
  padding: 20rpx 22rpx 24rpx;
  text-align: left;
  border-radius: $radius-card;
  border: 1rpx solid rgba(255, 255, 255, 0.65);
  box-shadow: $shadow-soft;
}

.topic-card__stamp {
  padding: 7rpx 12rpx;
  border-radius: 12rpx;
  font-size: 17rpx;
  font-weight: 700;
  color: $color-ink-secondary;
  background: rgba(255, 253, 249, 0.78);
}

.topic-card__stamp--done {
  color: $color-success;
}

.topic-card__art {
  display: block;
  width: 100%;
  height: 166rpx;
  margin: 6rpx 0 10rpx;
}

.topic-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.topic-card__title {
  font-size: 28rpx;
  font-weight: 900;
  color: $color-ink;
}

.topic-card__arrow {
  font-size: 28rpx;
}

.topic-card__english {
  display: block;
  margin-top: 9rpx;
  font-size: 21rpx;
  font-weight: 700;
}

.topic-card__description {
  display: block;
  margin-top: 9rpx;
  font-size: 19rpx;
  color: $color-ink-secondary;
  line-height: 1.5;
}

.topic-card__progress {
  display: flex;
  align-items: center;
  gap: 10rpx;
  width: 100%;
  margin-top: 18rpx;
}

.topic-card__track {
  flex: 1;
  min-width: 0;
  height: 8rpx;
  border-radius: $radius-pill;
  background: rgba(255, 253, 249, 0.72);
  overflow: hidden;
}

.topic-card__fill {
  height: 100%;
  border-radius: $radius-pill;
}

.topic-card__heard {
  flex: none;
  font-size: 18rpx;
  color: $color-ink-secondary;
}

.stamp-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14rpx;
  padding: 22rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-card;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.stamp {
  position: relative;
  display: flex;
  align-items: center;
  flex-direction: column;
  color: $color-ink-tertiary;
  font-size: 19rpx;
}

.stamp__art {
  width: 110rpx;
  height: 90rpx;
  opacity: 0.28;
  filter: grayscale(1);
}

.stamp--done .stamp__art {
  opacity: 1;
  filter: none;
}

.stamp--done {
  color: $color-warning-ink;
  font-weight: 700;
}

.stamp__status {
  position: absolute;
  right: 10rpx;
  top: 0;
  color: $color-reward;
  font-size: 22rpx;
}

.stop-button {
  min-height: $touch-min;
  padding: 22rpx;
  width: 100%;
  border-radius: $radius-button;
  background: $color-bg-subtle;
  font-size: 23rpx;
  font-weight: 700;
  color: $color-ink;
}

.routine-card {
  padding: 26rpx;
  border-radius: $radius-card;
  background: $color-brand-soft;
}

.routine-card__title {
  font-size: 27rpx;
  font-weight: 800;
  color: $color-ink;
}

.routine-steps {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 24rpx 0;
}

.routine-steps view {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14rpx;
  font-size: 21rpx;
  color: $color-ink;
}

.routine-steps__number {
  width: 58rpx;
  height: 58rpx;
  line-height: 58rpx;
  text-align: center;
  border-radius: $radius-small;
  color: $color-brand;
  background: $color-bg-surface;
  font-size: 22rpx;
  font-weight: 800;
}

.routine-steps__arrow {
  color: $color-brand;
}

.parent-topic {
  margin-top: 18rpx;
  padding: 24rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-card;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.parent-topic__head {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 26rpx;
  font-weight: 800;
  color: $color-ink;
}

.parent-topic__head image {
  width: 78rpx;
  height: 64rpx;
}

.parent-topic__tag {
  margin-left: auto;
  font-size: 18rpx;
  font-weight: 400;
  color: $color-ink-tertiary;
}

.parent-topic__phrase {
  display: block;
  margin: 14rpx 0;
  font-size: 28rpx;
  font-weight: 800;
  color: $color-brand;
}

.parent-topic__tip {
  display: block;
  font-size: 22rpx;
  color: $color-ink-secondary;
  line-height: 1.7;
}

.parent-topic__task {
  display: flex;
  flex-direction: column;
  gap: 9rpx;
  margin-top: 18rpx;
  padding: 18rpx;
  border-radius: $radius-small;
  background: $color-bg-subtle;
  font-size: 22rpx;
  line-height: 1.6;
  color: $color-ink;
}

.parent-topic__task text:first-child {
  color: $color-ink-secondary;
  font-size: 18rpx;
  font-weight: 800;
}

.gentle-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  margin: 34rpx 0 14rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
}

.gentle-note text:first-child {
  font-size: 30rpx;
  color: $color-voice;
}

.privacy-note {
  display: block;
  text-align: center;
  font-size: 18rpx;
  color: $color-ink-tertiary;
  line-height: 1.6;
}

@media (min-width: 680px) {
  .topic-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
