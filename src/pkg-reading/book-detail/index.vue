<template>
  <view class="page detail-page">
    <PageTopbar section="绘本馆" fallback="/pages/books/index" />
    <AudioFeedback />
    <view class="detail-hero">
      <view class="detail-cover soft-card">
        <CachedImage v-if="!coverFailed || book.vehicleStoryId !== 'red-car'" class="detail-cover__image" :src="book.cover" :alt="book.title" mode="aspectFill" @error="coverFailed = true" />
        <RedCarMascot v-else class="detail-cover__image" />
      </view>

      <view class="detail-intro">
        <text class="section-kicker">Parent-child reading</text>
        <text class="page-title">{{ book.title }}</text>
        <view class="detail-meta">
          <text class="detail-meta__item">Level {{ book.level }}</text>
          <text class="detail-meta__item">{{ themeLabel }}</text>
          <text class="detail-meta__item">{{ book.ageRange }} 岁</text>
        </view>
        <text class="detail-description">{{ book.description }}</text>
      </view>
    </view>

    <view class="goal-card soft-card">
      <text class="goal-card__label">今日学习目标</text>
      <text class="goal-card__sentence">{{ book.targetSentence }}</text>
      <ReadAlongLink :source-key="'book-target-' + book.id" :title="book.title" :text="book.targetSentence" :audio="goalPage.audio" :return-url="'/pkg-reading/book-detail/index?bookId=' + book.id" v-if="goalPage" :book-id="book.id" :listen="true" :text-cn="goalPage.sentenceCn" />
      <text class="goal-card__hint">先听一遍，再和孩子一起慢慢读。</text>
    </view>

    <view class="section-head">
      <text class="section-title">核心单词</text>
      <button role="button" class="word-game-link" @tap="goGame">🎧 单词听音小游戏 ›</button>
    </view>
    <view class="detail-words soft-card">
      <view v-for="word in words" :key="word.id" class="detail-word"><WordChip :word="word.word" :meaning="word.meaning" /><ReadAlongLink :source-key="'book-word-' + word.id" :title="book.title + ' · ' + word.word" :text="word.word" :audio="word.audio" :return-url="'/pkg-reading/book-detail/index?bookId=' + book.id" :listen="true" :book-id="book.id" :text-cn="word.meaning" /></view>
    </view>

    <text class="section-title">陪读提示</text>
    <ParentTipCard class="detail-tip" :title="parentTip.title" :questions="parentTip.questions" :activity="parentTip.activity" :book-id="book.id" :return-url="'/pkg-reading/book-detail/index?bookId=' + book.id" compact />

    <view class="detail-footer">
      <BigButton :label="readingButtonLabel" @tap="startReading" />
      <BigButton label="家长陪读卡" variant="ghost" @tap="goParent" />
    </view>
  </view>
</template>

<script setup lang="ts">
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import { navigate } from "@/services/navigationService";
import CachedImage from "@/components/CachedImage.vue";
import RedCarMascot from "@/components/RedCarMascot.vue";
import { computed, ref } from "vue";
import { onLoad, onShow } from "@dcloudio/uni-app";
import BigButton from "@/components/BigButton.vue";
import ParentTipCard from "@/components/ParentTipCard.vue";
import WordChip from "@/components/WordChip.vue";
import { resolveBookId, getBookById, getBookWords, getBookPages, getParentTip, getThemeLabel, getTodayBook } from "@/services/bookService";
import { getProgress } from "@/services/progressService";
import type { UserProgress } from "@/types/book";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const bookId = ref(getTodayBook().id);
const coverFailed = ref(false);
const book = computed(() => getBookById(bookId.value) ?? getTodayBook());
const goalPage = computed(() => getBookPages(book.value.id).find(page => page.sentence === book.value.targetSentence));
const words = computed(() => getBookWords(book.value.id));
const parentTip = computed(() => getParentTip(book.value.id));
const themeLabel = computed(() => getThemeLabel(book.value.theme));
const savedProgress = ref<UserProgress>();
onShow(() => { const value = getProgress(book.value.id) as UserProgress | undefined; savedProgress.value = value ? { ...value } : undefined; });
const resumePage = computed(() => savedProgress.value?.readStatus === "reading" ? savedProgress.value.currentPage : 1);
const readingButtonLabel = computed(() => resumePage.value > 1 ? `继续阅读 · 第 ${resumePage.value} 页` : "开始阅读");

onLoad((query) => {
  const params = query as Record<string, string | undefined>;
  bookId.value = resolveBookId(params.bookId);
  coverFailed.value = false;
});

function startReading() {
  navigate({
    url: `/pkg-reading/reader/index?bookId=${book.value.id}&pageIndex=${resumePage.value}`
  });
}

function goGame() {
  navigate({
    url: `/pkg-reading/game/index?bookId=${book.value.id}`
  });
}

function goParent() {
  navigate({
    url: `/pkg-user/parent/index?bookId=${book.value.id}`
  });
}
</script>

<style scoped lang="scss">
.detail-page {
  padding-bottom: 184rpx;
}

.detail-hero {
  display: flex;
  flex-direction: column;
  gap: 30rpx;
}

.detail-cover {
  position: relative;
  height: 440rpx;
  overflow: hidden;
  background: $color-brand-soft;
}

.detail-cover__image,
.detail-cover__fallback {
  width: 100%;
  height: 100%;
}

.detail-cover__fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 42rpx;
}

.detail-cover__fallback-label {
  padding: 10rpx 18rpx;
  border-radius: $radius-pill;
  font-size: 22rpx;
  font-weight: 800;
  color: $color-ink;
  background: $color-reward-soft;
}

.detail-cover__fallback-title {
  margin-top: 28rpx;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 52rpx;
  font-weight: 700;
  color: $color-ink;
  text-align: center;
  letter-spacing: 0;
  line-height: 1.12;
}

.detail-intro {
  padding: 0 4rpx;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 20rpx;
}

.detail-meta__item {
  padding: 10rpx 18rpx;
  border-radius: $radius-pill;
  font-size: 23rpx;
  font-weight: 800;
  color: $color-ink;
  background: $color-bg-subtle;
}

.detail-description {
  display: block;
  margin-top: 20rpx;
  font-size: 26rpx;
  color: $color-ink-secondary;
  letter-spacing: 0;
  line-height: 1.58;
}

.goal-card {
  margin-top: 34rpx;
  padding: 30rpx;
  border-color: rgba(194, 89, 63, 0.16);
  background: $color-voice-soft;
}

.goal-card__label {
  display: block;
  font-size: 24rpx;
  font-weight: 800;
  color: $color-voice;
  letter-spacing: 0;
}

.goal-card__sentence {
  display: block;
  margin-top: 14rpx;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 40rpx;
  font-weight: 700;
  color: $color-ink;
  letter-spacing: 0;
  line-height: 1.25;
}

.goal-card__hint {
  display: block;
  margin-top: 14rpx;
  font-size: 25rpx;
  color: $color-ink-secondary;
  letter-spacing: 0;
}

.word-game-link {
  display: inline-flex;
  align-items: center;
  min-height: $touch-min;
  padding: 0 22rpx;
  border-radius: $radius-pill;
  border: 1rpx solid rgba(47, 93, 80, 0.2);
  background: $color-brand-soft;
  color: $color-brand;
  font-size: 23rpx;
  font-weight: 800;
  flex: none;
}

.detail-words {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  padding: 26rpx;
}

.detail-tip {
  margin-bottom: 10rpx;
}

.detail-footer {
  position: fixed;
  bottom: 0;
  left: 50%;
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 16rpx;
  width: 100%;
  max-width: 820px;
  padding: 22rpx 32rpx calc(22rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid $color-line;
  background: rgba(251, 247, 239, 0.96);
  backdrop-filter: blur(14rpx);
  transform: translateX(-50%);
}

@media (min-width: 680px) {
  .detail-hero {
    display: grid;
    grid-template-columns: 340rpx minmax(0, 1fr);
    align-items: center;
    gap: 32rpx;
  }
}
</style>
