<template>
  <view v-if="unsavedStorageCount" class="storage-feedback" role="alert">
    <text class="storage-feedback__title">记录还没保存成功</text>
    <text class="storage-feedback__note">请保持小程序打开，检查设备存储空间后重新保存这次的改动。</text>
    <button class="storage-feedback__retry" role="button" @tap="retry">重新保存记录</button>
  </view>
</template>

<script setup lang="ts">
import { retryStorageWrites, unsavedStorageCount } from "@/utils/storage";
function retry() {
  const saved = retryStorageWrites();
  uni.showToast({ title: saved ? "记录已保存" : "还没保存成功，请检查存储空间后重试", icon: "none" });
}
</script>

<style scoped lang="scss">
.storage-feedback {
  padding: 20rpx 22rpx;
  margin: 18rpx 0;
  border: 1rpx solid rgba(125, 86, 42, 0.18);
  border-radius: $radius-button;
  background: $color-warning-soft;
  color: $color-warning-ink;
  font-size: 24rpx;
  line-height: 1.6;
}

.storage-feedback__title,
.storage-feedback__note {
  display: block;
  font-weight: 800;
}

.storage-feedback .storage-feedback__note {
  margin-top: 8rpx;
  font-size: 22rpx;
  font-weight: 400;
}

.storage-feedback .storage-feedback__retry {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: $touch-min;
  padding: 10rpx 20rpx;
  margin-top: 14rpx;
  border-radius: $radius-small;
  background: $color-bg-surface;
  color: $color-warning-ink;
  font-size: 24rpx;
  font-weight: 800;
}
</style>
