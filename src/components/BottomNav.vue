<template>
  <view class="bottom-nav">
    <button
      role="button"
      v-for="item in navItems"
      :key="item.id"
      class="bottom-nav__item"
      :class="{ 'bottom-nav__item--active': props.active === item.id }"
      :aria-label="item.label"
      :aria-current="props.active === item.id ? 'page' : undefined"
      @tap="go(item.path)"
    >
      <text class="bottom-nav__icon">{{ item.icon }}</text>
      <text class="bottom-nav__label">{{ item.label }}</text>
    </button>
  </view>
</template>

<script setup lang="ts">
import { navigate } from "@/services/navigationService";
type NavId = "home" | "books" | "learn" | "parent";

const props = defineProps<{
  active: NavId;
}>();

const navItems: Array<{ id: NavId; label: string; icon: string; path: string }> = [
  { id: "home", label: "首页", icon: "⌂", path: "/pages/index/index" },
  { id: "books", label: "绘本馆", icon: "▤", path: "/pages/books/index" },
  { id: "learn", label: "英语乐园", icon: "A·Z", path: "/pkg-learning/playground/index" },
  { id: "parent", label: "家长", icon: "◎", path: "/pkg-user/parent/index" }
];

function go(path: string) {
  navigate({ url: path }, "reLaunch");
}
</script>

<style scoped lang="scss">
.bottom-nav {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 50%;
  z-index: 20;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8rpx;
  width: 100%;
  max-width: 820px;
  padding: 12rpx 18rpx calc(12rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid $color-line;
  background: rgba(255, 253, 249, 0.96);
  backdrop-filter: blur(16rpx);
  transform: translateX(-50%);
}

.bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5rpx;
  width: 100%;
  min-width: 0;
  min-height: $touch-child;
  border-radius: $radius-button;
  color: $color-ink-secondary;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.bottom-nav__icon {
  height: 34rpx;
  font-size: 25rpx;
  font-weight: 800;
  line-height: 34rpx;
}

.bottom-nav__label {
  font-size: 20rpx;
  font-weight: 700;
}

.bottom-nav__item--active {
  color: $color-brand;
  background: $color-brand-soft;
}
</style>
