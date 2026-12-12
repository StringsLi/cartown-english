<template>
  <view class="cached-image" :class="{ 'cached-image--loading': loading }">
    <image
      v-if="displaySource && !failed"
      :key="displaySource"
      class="cached-image__image"
      :src="displaySource"
      :mode="props.mode"
      :lazy-load="props.lazyLoad"
      :aria-label="props.alt"
      @load="handleLoad"
      @error="handleError"
    />
    <view v-if="loading" class="cached-image__skeleton" aria-label="图片加载中" />
    <view v-if="failed" class="cached-image__status cached-image__status--failed">
      <text class="native-cachedimage-text">图片暂未加载</text>
      <button class="native-cachedimage-button" role="button" aria-label="重新加载图片" @tap.stop="resolveSource">重试 ↻</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from "vue";
import { invalidateCachedMedia, resolveCachedMedia } from "@/services/mediaCacheService";
// Keep percentage sizing relative to the actual image container in native WeChat.
defineOptions({ options: { virtualHost: true } });
const props = withDefaults(defineProps<{ src: string; alt?: string; mode?: "scaleToFill" | "aspectFit" | "aspectFill" | "widthFix" | "heightFix"; lazyLoad?: boolean }>(), { mode: "scaleToFill", lazyLoad: true, alt: "" });
const emit = defineEmits<{ load: [event: unknown]; error: [event: unknown] }>();
const displaySource = ref("");
const loading = ref(true);
const failed = ref(false);
let requestId = 0;
watch(() => props.src, resolveSource, { immediate: true });
onBeforeUnmount(() => { requestId += 1; });
async function resolveSource() {
  const request = ++requestId;
  loading.value = true;
  failed.value = false;
  displaySource.value = "";
  try {
    const resolved = await resolveCachedMedia(props.src, "image");
    if (request !== requestId) return;
    if (!resolved) throw new Error("Empty image source");
    displaySource.value = resolved;
  } catch (error) {
    if (request === requestId) handleError(error);
  }
}
function handleLoad(event: unknown) {
  loading.value = false;
  emit("load", event);
}
function handleError(event: unknown) {
  invalidateCachedMedia(props.src);
  loading.value = false;
  failed.value = true;
  emit("error", event);
}
</script>

<style scoped lang="scss">
.cached-image {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: $color-bg-subtle;
}

.cached-image__image {
  display: block;
  width: 100%;
  height: 100%;
}

.cached-image__skeleton {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, $color-bg-subtle 20%, $color-bg-surface 48%, $color-bg-subtle 76%);
  background-size: 200% 100%;
  animation: cached-image-shimmer 1.6s ease-in-out infinite;
}

.cached-image__status {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 12rpx;
  color: $color-ink-secondary;
  font-size: 21rpx;
  text-align: center;
}

.cached-image__status--failed {
  background: $color-bg-subtle;
}

.cached-image__status > .native-cachedimage-text {
  line-height: 1.4;
}

.cached-image__status .native-cachedimage-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: $touch-min;
  padding: 0 22rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-small;
  background: $color-bg-surface;
  color: $color-brand;
  font-size: 22rpx;
  font-weight: 800;
}

@keyframes cached-image-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cached-image__skeleton {
    animation: none;
    background: $color-bg-subtle;
  }
}
</style>
