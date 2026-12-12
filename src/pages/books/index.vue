<template>
  <view class="page books-page screen-with-nav">
    <StorageFeedback />
    <view class="books-header">
      <view>
        <text class="page-title">绘本馆</text>
        <text class="page-subtitle">按兴趣和阅读等级，选一本刚刚好的故事。</text>
      </view>
      <button role="button" class="search-button" :aria-label="searchOpen ? '收起绘本搜索' : '搜索绘本'" @tap="showSearchHint">{{ searchOpen ? '×' : '⌕' }}</button>
    </view>

    <view v-if="searchOpen" class="search-panel soft-card">
      <input :focus="searchOpen" maxlength="60" aria-label="搜索书名、简介或单词" v-model="searchQuery" class="search-input" type="text" confirm-type="search" placeholder="搜索书名、简介或单词" />
      <button role="button" v-if="searchQuery" class="search-clear" aria-label="清除搜索" @tap="searchQuery = ''">×</button>
    </view>

    <scroll-view class="theme-scroll" scroll-x>
      <view class="theme-scroll__inner">
        <button role="button"
          v-for="theme in themeFilters"
          :key="theme.value"
          class="theme-chip"
          :class="{ 'theme-chip--active': activeTheme === theme.value }"
          @tap="activeTheme = theme.value"
        >
          {{ theme.label }}
        </button>
      </view>
    </scroll-view>

    <button role="button" v-if="recentBook && recent" class="resume-book soft-card" @tap="navigate({ url: `/pkg-reading/reader/index?bookId=${recentBook.id}&pageIndex=${recent.currentPage}` })"><view><text>接着上次的故事</text><text>{{ recentBook.title }} · 第 {{ recent.currentPage }} 页</text></view><text>继续读 ›</text></button>

    <view v-if="!searchOpen" class="reading-system soft-card">
      <view class="reading-system__image"><CachedImage :src="'/static/first-books/bear/cover.jpg'" mode="aspectFill" /></view>
      <view class="reading-system__copy">
        <text class="reading-system__eyebrow">短句 · 听读 · 陪伴</text>
        <text class="reading-system__title">从一本喜欢的故事开始</text>
        <text class="reading-system__desc">从短句和高频词开始，每天稳稳读一点。</text>
      </view>
    </view>

    <view class="read-filters" role="group" aria-label="按阅读状态筛选">
      <button v-for="filter in readFilters" :key="filter.value" role="button" class="read-filter" :class="{ 'read-filter--active': readFilter === filter.value }" :aria-pressed="readFilter === filter.value" @tap="readFilter = filter.value">{{ filter.label }} <text class="read-filter__count">{{ statusCount(filter.value) }}</text></button>
    </view>
    <view v-if="hasFilters" class="filter-summary"><text class="filter-summary__copy">{{ filterSummary }}</text><button role="button" class="filter-summary__reset" @tap="resetFilters">重置筛选</button></view>
    <view class="library-toolbar">
      <picker :range="levelOptions" range-key="label" :value="levelIndex" @change="changeLevel">
        <view class="library-toolbar__filter">
          <text>{{ levelOptions[levelIndex].label }}</text>
          <text class="library-toolbar__arrow">⌄</text>
        </view>
      </picker>
      <view class="library-toolbar__meta">
        <text>{{ filteredBooks.length }} 本绘本</text>
        <picker :range="sortOptions" range-key="label" :value="sortIndex" @change="changeSort">
          <text class="library-toolbar__sort">{{ sortOptions[sortIndex].label }}⌄</text>
        </picker>
      </view>
    </view>

    <view class="book-list">
      <BookCard
        v-for="book in filteredBooks"
        :key="book.id"
        :book="book"
        :is-read="readBookIds.includes(book.id)"
        variant="horizontal"
        @select="goBookDetail"
      />
    </view>

    <view v-if="!filteredBooks.length" class="empty-library soft-card">
      <text class="empty-library__title">{{ readFilter === "read" && !searchQuery.trim() && activeTheme === "All" && activeLevel === "All" ? "读完的故事，会在这里等你" : "没有找到合适的绘本" }}</text>
      <text class="empty-library__desc">{{ readFilter === "read" && !searchQuery.trim() && activeTheme === "All" && activeLevel === "All" ? "先选一本喜欢的，听一听、翻一翻。" : "换个关键词或筛选条件试试。" }}</text>
      <button role="button" class="empty-library__reset" @tap="resetFilters">查看全部绘本</button>
    </view>

    <BottomNav active="books" />
  </view>
</template>

<script setup lang="ts">
import StorageFeedback from "@/components/StorageFeedback.vue";
import { navigate } from "@/services/navigationService";
import CachedImage from "@/components/CachedImage.vue";
import { computed, ref } from "vue";
import { onHide, onShow, onUnload } from "@dcloudio/uni-app";
import BookCard from "@/components/BookCard.vue";
import BottomNav from "@/components/BottomNav.vue";
import { getBookById, getBooks, themeFilters } from "@/services/bookService";
import { getLearningState, getRecentProgress } from "@/services/progressService";
import { getStorage, setStorage } from "@/utils/storage";
import type { Book, BookLevel } from "@/types/book";
import type { ThemeFilterValue } from "@/mock/books";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const recent = ref(getRecentProgress().find(p => p.readStatus === "reading"));
const recentBook = computed(() => recent.value ? getBookById(recent.value.bookId) : undefined);
type ReadFilter = "all" | "unread" | "read";
const FILTER_KEY = "cartown_book_filters_v1";
const saved = getStorage<{ theme?: unknown; level?: unknown; sort?: unknown; read?: unknown }>(FILTER_KEY);
const activeTheme = ref<ThemeFilterValue>(themeFilters.find(t => t.value === saved?.theme)?.value || "All");
const readBookIds = ref(getLearningState().readBookIds);
const searchOpen = ref(false);
const searchQuery = ref("");
const activeLevel = ref<BookLevel | "All">(typeof saved?.level === "string" && ["A", "B", "C"].includes(saved.level) ? saved?.level as BookLevel : "All");
const activeSort = ref<"recommended" | "title" | "newest">(typeof saved?.sort === "string" && ["title", "newest"].includes(saved.sort) ? saved?.sort as "title" | "newest" : "recommended");
const readFilter = ref<ReadFilter>(saved?.read === "unread" || saved?.read === "read" ? saved.read : "all");
const readFilters: Array<{label: string; value: ReadFilter}> = [{label: "全部", value: "all"}, {label: "还没读", value: "unread"}, {label: "读过啦", value: "read"}];
const searchedBooks = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  return getBooks({theme: activeTheme.value, level: activeLevel.value}).filter(book => !query || [book.title, book.description, ...book.keywords].some(value => value.toLowerCase().includes(query)));
});
function statusCount(status: ReadFilter) { return searchedBooks.value.filter(book => status === "all" || readBookIds.value.includes(book.id) === (status === "read")).length; }
const hasFilters = computed(() => activeTheme.value !== "All" || activeLevel.value !== "All" || readFilter.value !== "all" || !!searchQuery.value.trim() || activeSort.value !== "recommended");
const filterSummary = computed(() => [activeTheme.value !== "All" ? themeFilters.find(t => t.value === activeTheme.value)?.label : "", activeLevel.value !== "All" ? "Level " + activeLevel.value : "", readFilter.value !== "all" ? readFilters.find(t => t.value === readFilter.value)?.label : "", searchQuery.value.trim() ? "搜索：" + searchQuery.value.trim() : "", activeSort.value !== "recommended" ? activeSort.value === "title" ? "名称排序" : "最新添加" : ""].filter(Boolean).join(" · "));
const levelOptions: Array<{ label: string; value: BookLevel | "All" }> = [
  { label: "全部级别", value: "All" },
  { label: "Level A", value: "A" },
  { label: "Level B", value: "B" },
  { label: "Level C", value: "C" }
];
const sortOptions = [
  { label: "推荐排序", value: "recommended" as const },
  { label: "名称排序", value: "title" as const },
  { label: "最新添加", value: "newest" as const }
];
const levelIndex = computed(() => Math.max(0, levelOptions.findIndex((item) => item.value === activeLevel.value)));
const sortIndex = computed(() => Math.max(0, sortOptions.findIndex((item) => item.value === activeSort.value)));
const filteredBooks = computed(() => {
  const books = searchedBooks.value.filter(book => readFilter.value === "all" || readBookIds.value.includes(book.id) === (readFilter.value === "read"));

  if (activeSort.value === "title") return books.sort((first, second) => first.title.localeCompare(second.title));
  if (activeSort.value === "newest") return books.sort((first, second) => second.sort - first.sort);
  return books;
});

onShow(() => {
  recent.value = getRecentProgress().find(p => p.readStatus === "reading");
  readBookIds.value = getLearningState().readBookIds;
});

function saveFilters() { setStorage(FILTER_KEY, {theme: activeTheme.value, level: activeLevel.value, sort: activeSort.value, read: readFilter.value}); }
onHide(saveFilters);
onUnload(saveFilters);

function goBookDetail(book: Book) {
  navigate({ url: `/pkg-reading/book-detail/index?bookId=${book.id}` });
}

function showSearchHint() {
  searchOpen.value = !searchOpen.value;
  if (!searchOpen.value) searchQuery.value = "";
}

function changeLevel(event: { detail: { value: string | number } }) {
  activeLevel.value = levelOptions[Number(event.detail.value)]?.value ?? "All";
}

function changeSort(event: { detail: { value: string | number } }) {
  activeSort.value = sortOptions[Number(event.detail.value)]?.value ?? "recommended";
}

function resetFilters() {
  readFilter.value = "all";
  activeTheme.value = "All";
  activeLevel.value = "All";
  activeSort.value = "recommended";
  searchQuery.value = "";
}
</script>

<style scoped lang="scss">
.read-filters {
  display: flex;
  gap: 10rpx;
  margin-top: 22rpx;
  padding: 8rpx;
  border-radius: $radius-button;
  background: $color-bg-subtle;
}

.read-filter {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  min-height: $touch-min;
  border-radius: $radius-small;
  font-size: 23rpx;
  font-weight: 700;
  color: $color-ink-secondary;
}

.read-filter--active {
  background: $color-bg-surface;
  color: $color-brand;
  box-shadow: 0 2rpx 8rpx rgba(36, 59, 53, 0.08);
}

.read-filter__count {
  font-size: 19rpx;
  opacity: 0.78;
}

.filter-summary {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 14rpx;
}

.filter-summary__copy {
  flex: 1;
  min-width: 0;
  font-size: 21rpx;
  line-height: 1.6;
  color: $color-ink-secondary;
  overflow-wrap: anywhere;
}

.filter-summary__reset {
  flex: none;
  min-height: $touch-min;
  padding: 12rpx;
  font-size: 22rpx;
  color: $color-brand;
  font-weight: 800;
}

.resume-book {
  display: flex;
  width: 100%;
  min-height: $touch-child;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  background: $theme-book-bg;
  text-align: left;
  font-size: 24rpx;
  font-weight: 800;
  color: $theme-book-fg;
}

.resume-book view {
  min-width: 0;
}

.resume-book view text {
  display: block;
  line-height: 1.5;
}

.resume-book view text:first-child {
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.resume-book > text {
  flex: none;
}

.books-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  padding: 4rpx 0 16rpx;
}

.search-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: $touch-min;
  height: $touch-min;
  flex: none;
  border: 1rpx solid $color-line;
  border-radius: 50%;
  font-size: 34rpx;
  color: $color-brand;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.search-panel {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin: 4rpx 0 18rpx;
  padding: 10rpx 16rpx 10rpx 24rpx;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 66rpx;
  min-height: $touch-min;
  font-size: 25rpx;
  color: $color-ink;
}

.search-clear {
  width: $touch-min;
  height: $touch-min;
  flex: none;
  border-radius: 50%;
  font-size: 30rpx;
  color: $color-ink-secondary;
  background: $color-bg-subtle;
}

.theme-scroll {
  margin: 8rpx -28rpx 20rpx;
  white-space: nowrap;
}

.theme-scroll__inner {
  display: inline-flex;
  gap: 12rpx;
  padding: 0 28rpx 8rpx;
}

.theme-chip {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: $touch-min;
  padding: 0 24rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  font-size: 23rpx;
  font-weight: 700;
  color: $color-ink-secondary;
  background: $color-bg-subtle;
}

.theme-chip--active {
  color: #ffffff;
  border-color: $color-brand;
  background: $color-brand;
}

.reading-system {
  position: relative;
  min-height: 206rpx;
  overflow: hidden;
  background: $color-brand-soft;
}

.reading-system__image {
  position: absolute;
  top: 0;
  right: 0;
  width: 42%;
  bottom: 0;
  opacity: 0.88;
}

.reading-system__copy {
  position: relative;
  z-index: 1;
  width: 66%;
  min-height: 206rpx;
  padding: 26rpx;
  background: rgba(229, 239, 233, 0.93);
}

.reading-system__eyebrow,
.reading-system__title,
.reading-system__desc {
  display: block;
}

.reading-system__eyebrow {
  font-size: 21rpx;
  font-weight: 800;
  color: $color-brand;
}

.reading-system__title {
  margin-top: 12rpx;
  font-size: 30rpx;
  font-weight: 800;
  color: $color-ink;
  line-height: 1.3;
}

.reading-system__desc {
  margin-top: 9rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
  line-height: 1.45;
}

.library-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin: 26rpx 0 16rpx;
}

.library-toolbar__filter,
.library-toolbar__meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
}

.library-toolbar__filter {
  min-height: $touch-min;
  font-weight: 800;
  color: $color-ink;
}

.library-toolbar__sort {
  display: flex;
  align-items: center;
  min-height: $touch-min;
  font-weight: 700;
  color: $color-ink-secondary;
}

.library-toolbar__arrow {
  font-size: 25rpx;
}

.book-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16rpx;
}

.empty-library {
  padding: 46rpx 28rpx;
  text-align: center;
}

.empty-library__title,
.empty-library__desc {
  display: block;
}

.empty-library__title {
  font-size: 29rpx;
  font-weight: 800;
  color: $color-ink;
}

.empty-library__desc {
  margin-top: 10rpx;
  font-size: 23rpx;
  color: $color-ink-secondary;
}

.empty-library__reset {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 24rpx auto 0;
  padding: 0 28rpx;
  min-height: $touch-min;
  border-radius: $radius-button;
  font-size: 23rpx;
  font-weight: 800;
  color: #ffffff;
  background: $color-brand;
}

@media (min-width: 680px) {
  .book-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
