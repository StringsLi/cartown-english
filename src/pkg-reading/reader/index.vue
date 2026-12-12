<template>
  <view class="page reader-page">
    <PageTopbar section="亲子阅读" fallback="/pages/books/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="reader-header">
      <view>
        <text class="reader-header__eyebrow">NOW READING</text>
        <text class="reader-header__title">{{ book.title }}</text>
      </view>
      <text class="reader-header__page">第 {{ currentPageNumber }} / {{ totalPages }} 页</text>
    </view>
    <view class="reader-progress" aria-hidden="true">
      <view class="reader-progress__fill" :style="{ width: `${(currentPageNumber / totalPages) * 100}%` }" />
    </view>

    <view class="reader-illustration soft-card">
      <CachedImage
        v-if="currentPage && (!imageFailed || !currentPage.vehicleStoryId)"
        class="reader-illustration__image"
        :src="currentPage.image"
        mode="aspectFill"
        @error="imageFailed = true"
      />
      <VehicleStoryArt
        v-else-if="currentPage?.vehicleStoryId"
        class="reader-illustration__image"
        :story-id="currentPage.vehicleStoryId"
        :page-index="currentPage.pageIndex"
      />
      <view v-else class="reader-art">
        <text class="reader-art__title">{{ book.title }}</text>
        <text class="reader-art__page">Page {{ currentPageNumber }}</text>
      </view>

      <button role="button" class="page-arrow page-arrow--left" :disabled="isFirstPage" aria-label="上一页" @tap="previousPage">‹</button>
      <button role="button" class="page-arrow page-arrow--right" :aria-label="isLastPage ? '完成阅读' : '下一页'" @tap="nextPage">›</button>

      <view v-if="currentPage?.hotspots.length" class="reader-hotspots">
        <button role="button" v-for="hotspot in currentPage.hotspots" :key="hotspot.word" class="reader-hotspot" @tap="playHotspot(hotspot)">
          <text class="reader-hotspot__word">{{ hotspot.word }}</text>
          <text class="reader-hotspot__cn">{{ hotspot.wordCn }}</text>
        </button>
      </view>
    </view>

    <view v-if="currentPage" class="reader-copy">
      <text class="reader-copy__en">{{ currentPage.sentence }}</text>
      <text class="reader-copy__cn">{{ currentPage.sentenceCn }}</text>
    </view>

    <view class="reader-tools">
      <button role="button" class="reader-tool" @tap="goRepeat">
        <text class="reader-tool__icon reader-tool__icon--voice">●</text>
        <text class="reader-tool__label">跟读</text>
      </button>
      <button role="button" class="reader-tool reader-tool--play" @tap="playCurrentPage">
        <text class="reader-tool__play">▶</text>
        <text class="reader-tool__label">听这一页</text>
      </button>
      <button role="button" class="reader-tool" @tap="goPointRead">
        <text class="reader-tool__icon">♫</text>
        <text class="reader-tool__label">点读</text>
      </button>
    </view>

    <view class="page-dots">
      <button role="button"
        v-for="(_, index) in pages"
        :key="index"
        class="page-dot"
        :class="{ 'page-dot--active': index === activePageIndex }"
        :aria-label="`第 ${index + 1} 页`"
        @tap="goPage(index)"
      ><view class="page-dot__mark" /></button>
    </view>

    <view v-if="showCompletion" class="completion-card soft-card">
      <text class="completion-card__en">You did it!</text>
      <text class="completion-card__cn">今天的绘本读完啦，已经记录到成长报告。</text>
      <BigButton class="completion-card__game" label="🎧 玩本书单词小游戏 ›" @tap="goGame" />
      <view class="completion-card__actions">
        <BigButton label="再读一遍" variant="warm" @tap="restartReading" />
        <BigButton label="返回详情" variant="ghost" @tap="goDetail" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { navigate } from "@/services/navigationService";
import { computed, ref, watch } from "vue";
import { onHide, onLoad, onShow, onUnload } from "@dcloudio/uni-app";
import BigButton from "@/components/BigButton.vue";
import CachedImage from "@/components/CachedImage.vue";
import VehicleStoryArt from "@/components/VehicleStoryArt.vue";
import { playAudio, stopAudio } from "@/services/audioService";
import { phraseAudioPath } from "@/services/audioCatalog";
import { preloadCachedMedia, type MediaPreloadItem } from "@/services/mediaCacheService";
import { normalizeBookPage, resolveBookId, getBookById, getBookPages, getTodayBook } from "@/services/bookService";
import { addReadingDuration, completeBook, getProgress, saveProgress } from "@/services/progressService";
import type { Hotspot, UserProgress } from "@/types/book";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const bookId = ref(getTodayBook().id);
const activePageIndex = ref(0);
const imageFailed = ref(false);
const showCompletion = ref(false);
let readingSessionStartedAt = 0;

const book = computed(() => getBookById(bookId.value) ?? getTodayBook());
const pages = computed(() => getBookPages(book.value.id));
const totalPages = computed(() => Math.max(pages.value.length, 1));
const currentPage = computed(() => pages.value[activePageIndex.value] ?? pages.value[0]);
const currentPageNumber = computed(() => Math.min(activePageIndex.value + 1, totalPages.value));
const isFirstPage = computed(() => activePageIndex.value <= 0);
const isLastPage = computed(() => activePageIndex.value >= totalPages.value - 1);

onLoad((query) => {
  const params = query as Record<string, string | undefined>;
  bookId.value = resolveBookId(params.bookId);
  const storedProgress = getProgress(bookId.value) as UserProgress | undefined;
  const pageIndex = params.pageIndex || String(storedProgress?.currentPage ?? 1);
  activePageIndex.value = normalizeBookPage(pageIndex, totalPages.value);
  persistCurrentPage();
});

onShow(() => {
  readingSessionStartedAt = Date.now();
});

onHide(flushReadingDuration);
onUnload(flushReadingDuration);

watch(
  () => currentPage.value?.image,
  () => {
    stopAudio();
    imageFailed.value = false;
  }
);

watch(
  () => pages.value.length,
  () => {
    activePageIndex.value = Math.min(activePageIndex.value, totalPages.value - 1);
  }
);

watch(
  [activePageIndex, pages],
  preloadUpcomingPages,
  { immediate: true }
);


function previousPage() {
  if (isFirstPage.value) return;
  showCompletion.value = false;
  activePageIndex.value -= 1;
  persistCurrentPage();
}

function nextPage() {
  stopAudio();
  if (isLastPage.value) {
    if (!showCompletion.value) completeBook(book.value.id);
    showCompletion.value = true;
    return;
  }
  showCompletion.value = false;
  activePageIndex.value += 1;
  persistCurrentPage();
}

function goPage(index: number) {
  stopAudio();
  showCompletion.value = false;
  activePageIndex.value = index;
  persistCurrentPage();
}

function restartReading() {
  stopAudio();
  showCompletion.value = false;
  activePageIndex.value = 0;
  persistCurrentPage();
}

function persistCurrentPage() {
  saveProgress({ bookId: book.value.id, currentPage: currentPageNumber.value });
}

function preloadUpcomingPages() {
  const upcomingPages = pages.value.slice(activePageIndex.value + 1, activePageIndex.value + 3);
  const items: MediaPreloadItem[] = [];

  upcomingPages.forEach((page) => {
    if (page.image) items.push({ source: page.image, kind: "image" });
    if (page.sentence) items.push({ source: page.audio || phraseAudioPath(page.sentence), kind: "audio" });
    page.hotspots.forEach((hotspot) => {
      if (hotspot.audio) items.push({ source: hotspot.audio, kind: "audio" });
    });
  });

  void preloadCachedMedia(items);
}

function flushReadingDuration() {
  if (!readingSessionStartedAt) return;
  addReadingDuration((Date.now() - readingSessionStartedAt) / 1000);
  readingSessionStartedAt = 0;
}

function playCurrentPage() {
  if (currentPage.value) {
    playAudio(currentPage.value.audio || phraseAudioPath(currentPage.value.sentence), currentPage.value.sentence);
  }
}

function playHotspot(hotspot: Hotspot) {
  playAudio(hotspot.audio, hotspot.word);
}

function goPointRead() {
  navigate({ url: `/pkg-reading/point-read/index?bookId=${book.value.id}&pageIndex=${currentPageNumber.value}` });
}

function goRepeat() {
  const sentence = encodeURIComponent(currentPage.value?.sentence ?? book.value.targetSentence);
  navigate({ url: `/pkg-speaking/record/index?bookId=${book.value.id}&sentence=${sentence}` });
}

function goGame() {
  navigate({ url: `/pkg-reading/game/index?bookId=${book.value.id}` });
}

function goDetail() {
  navigate({ url: `/pkg-reading/book-detail/index?bookId=${book.value.id}` }, "redirectTo");
}
</script>

<style scoped lang="scss">
.reader-page {
  min-height: 100vh;
  padding-bottom: 60rpx;
}

.reader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24rpx;
  padding: 2rpx 0 14rpx;
}

.reader-header__eyebrow,
.reader-header__title {
  display: block;
}

.reader-header__eyebrow {
  font-size: 18rpx;
  font-weight: 800;
  color: $color-brand;
}

.reader-header__title {
  margin-top: 5rpx;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 28rpx;
  font-weight: 700;
  color: $color-ink;
}

.reader-header__page {
  padding: 9rpx 16rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  font-size: 20rpx;
  font-variant-numeric: tabular-nums;
  color: $color-ink-secondary;
  background: $color-bg-surface;
}

.reader-progress {
  height: 10rpx;
  margin-bottom: 18rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: $color-bg-subtle;
}

.reader-progress__fill {
  height: 100%;
  border-radius: inherit;
  background: $color-brand;
  transition: width 180ms ease;
}

.reader-illustration {
  position: relative;
  height: 57vh;
  min-height: 560rpx;
  max-height: 820rpx;
  overflow: hidden;
  background: $color-brand-soft;
}

.reader-illustration__image {
  width: 100%;
  height: 100%;
}

.reader-art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 40rpx;
  text-align: center;
  background: $color-brand-soft;
}

.reader-art__title {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 46rpx;
  font-weight: 700;
  color: $color-ink;
}

.reader-art__page {
  margin-top: 18rpx;
  font-size: 24rpx;
  color: $color-ink-secondary;
}

.page-arrow {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: $touch-min;
  min-height: $touch-child;
  padding: 0 14rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  font-size: 48rpx;
  color: $color-ink;
  background: rgba(255, 253, 249, 0.92);
  box-shadow: $shadow-soft;
  transform: translateY(-50%);
}

.page-arrow--left { left: 18rpx; }
.page-arrow--right { right: 18rpx; }
.page-arrow[disabled] { opacity: 0.35; }

.reader-hotspots {
  position: absolute;
  right: 20rpx;
  bottom: 20rpx;
  left: 20rpx;
  display: flex;
  justify-content: center;
}

.reader-hotspot {
  display: inline-flex;
  align-items: center;
  gap: 9rpx;
  min-height: $touch-min;
  padding: 0 22rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  background: rgba(255, 253, 249, 0.94);
  box-shadow: $shadow-soft;
}

.reader-hotspot__word {
  font-size: 24rpx;
  font-weight: 800;
  color: $color-ink;
}

.reader-hotspot__cn {
  font-size: 21rpx;
  color: $color-ink-secondary;
}

.reader-copy {
  padding: 28rpx 10rpx 12rpx;
  text-align: center;
}

.reader-copy__en {
  display: block;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 42rpx;
  font-weight: 700;
  color: $color-ink;
  line-height: 1.32;
}

.reader-copy__cn {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: $color-ink-secondary;
}

.reader-tools {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 52rpx;
  margin-top: 20rpx;
}

.reader-tool {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7rpx;
  min-width: $touch-min;
  color: $color-ink;
}

.reader-tool__icon,
.reader-tool--play {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  min-width: $touch-min;
  min-height: $touch-min;
  border: 1rpx solid $color-line;
  border-radius: 50%;
  font-size: 31rpx;
  color: $color-brand;
  background: $color-bg-surface;
}

.reader-tool__icon--voice {
  color: $color-voice;
  background: $color-voice-soft;
  border-color: rgba(194, 89, 63, 0.22);
}

.reader-tool--play {
  width: 100rpx;
  height: 100rpx;
  color: #ffffff;
  background: $color-brand;
  box-shadow: $shadow-button;
}

.reader-tool__play {
  padding-left: 5rpx;
  font-size: 34rpx;
}

.reader-tool__label {
  font-size: 20rpx;
  font-weight: 700;
  color: $color-ink-secondary;
}

.page-dots {
  display: flex;
  justify-content: center;
  gap: 12rpx;
  margin-top: 22rpx;
}

.page-dot { display:flex; align-items:center; justify-content:center; width:44px; height:44px; background:transparent; }
.page-dot__mark { width:11rpx; height:11rpx; border-radius:50%; background:$color-line-strong; }
.page-dot--active .page-dot__mark { width:28rpx; border-radius:$radius-pill; background:$color-brand; }

.completion-card {
  margin-top: 26rpx;
  padding: 28rpx;
  text-align: center;
}

.completion-card__en {
  display: block;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 38rpx;
  font-weight: 700;
  color: $color-ink;
}

.completion-card__cn {
  display: block;
  margin-top: 9rpx;
  font-size: 23rpx;
  color: $color-ink-secondary;
}

.completion-card__game {
  margin-top: 22rpx;
}

.completion-card__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 14rpx;
}
</style>
