<template>
  <view class="word-chip" :class="{ 'word-chip--active': props.active }">
    <text class="word-chip__word">{{ props.word }}</text>
    <text v-if="props.meaning" class="word-chip__meaning">{{ props.meaning }}</text>
  </view>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    word: string;
    meaning?: string;
    active?: boolean;
  }>(),
  {
    meaning: "",
    active: false
  }
);
</script>

<style scoped lang="scss">
.word-chip {
  display: inline-flex;
  align-items: center;
  gap: 12rpx;
  min-height: 62rpx;
  padding: 0 20rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-pill;
  background: $color-brand-soft;
  box-shadow: $shadow-soft;
}

.word-chip--active {
  border-color: rgba(200, 138, 36, 0.35);
  background: $color-reward-soft;
}

.word-chip__word {
  font-size: 28rpx;
  font-weight: 800;
  color: $color-ink;
  letter-spacing: 0;
}

.word-chip__meaning {
  font-size: 23rpx;
  color: $color-ink-secondary;
  letter-spacing: 0;
}
</style>
