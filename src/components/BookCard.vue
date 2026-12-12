<template>
  <button role="button" class="book-card soft-card" :aria-label="`打开绘本 ${props.book.title}`" :class="`book-card--${props.variant}`" @tap="emit('select', props.book)">
    <view class="book-card__cover" :class="`book-card__cover--${props.book.theme.toLowerCase().replace(' ', '-')}`">
      <CachedImage class="book-card__image" :src="props.book.cover" :alt="props.book.title" mode="aspectFill" />
      <text v-if="props.isRead" class="book-card__read">已读</text>
    </view>

    <view class="book-card__body">
      <text class="book-card__title">{{ props.book.title }}</text>
      <text class="book-card__description">{{ props.book.description }}</text>
      <text class="book-card__meta">L{{ props.book.level }} · {{ themeLabel }} · {{ props.book.pageCount }} 页</text>
      <view class="book-card__words">
        <text v-for="word in props.book.keywords" :key="word" class="book-card__word">{{ word }}</text>
      </view>
    </view>
  </button>
</template>

<script setup lang="ts">
import CachedImage from "@/components/CachedImage.vue";
import { computed } from "vue";
import { getThemeLabel } from "@/services/bookService";
import type { Book } from "@/types/book";

const props = withDefaults(
  defineProps<{
    book: Book;
    isRead?: boolean;
    variant?: "grid" | "horizontal";
  }>(),
  {
    isRead: false,
    variant: "grid"
  }
);

const emit = defineEmits<{
  (event: "select", book: Book): void;
}>();

const themeLabel = computed(() => getThemeLabel(props.book.theme));

</script>

<style scoped lang="scss">
.book-card {
  width: 100%;
  text-align: left;
  line-height: 1.5;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: transform 0.16s ease;
}

.book-card:active {
  transform: scale(0.99);
}

.book-card__cover {
  position: relative;
  height: 228rpx;
  overflow: hidden;
  border-radius: $radius-card $radius-card 0 0;
  background: $color-sky-soft;
}

.book-card__image {
  width: 100%;
  height: 100%;
}

.book-card__read {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  padding: 6rpx 14rpx;
  border-radius: $radius-pill;
  font-size: 21rpx;
  font-weight: 800;
  color: $color-success;
  background: rgba(255, 253, 249, 0.94);
}

.book-card__body {
  flex: 1;
  padding: 20rpx;
}

.book-card__title {
  display: block;
  font-size: 30rpx;
  font-weight: 800;
  color: $color-ink;
  letter-spacing: 0;
}

.book-card__meta {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: $color-ink-secondary;
  letter-spacing: 0;
}

.book-card__description {
  display: block;
  display: -webkit-box;
  margin-top: 8rpx;
  overflow: hidden;
  font-size: 23rpx;
  color: $color-ink-secondary;
  line-height: 1.42;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.book-card__words {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 16rpx;
}

.book-card__word {
  padding: 6rpx 14rpx;
  border-radius: $radius-pill;
  font-size: 22rpx;
  font-weight: 800;
  color: $color-brand;
  background: $color-brand-soft;
}

.book-card--horizontal {
  display: grid;
  grid-template-columns: 172rpx 1fr;
  min-height: 184rpx;
}

.book-card--horizontal .book-card__cover {
  height: 100%;
  min-height: 184rpx;
  border-radius: $radius-card 0 0 $radius-card;
}

.book-card--horizontal .book-card__body {
  padding: 18rpx 20rpx;
}

.book-card--horizontal .book-card__title {
  font-size: 28rpx;
}

.book-card--horizontal .book-card__words {
  margin-top: 12rpx;
}

.book-card--horizontal .book-card__word {
  padding: 6rpx 12rpx;
  font-size: 20rpx;
}
</style>
