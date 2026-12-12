<template>
  <view class="page">
    <text class="page-title">英语声音词库</text>
    <text class="page-subtitle">包含日常短语与词卡示范发音，回到首页即可开始听读。</text>
    <button role="button" class="phrases-back" @tap="openHome">回到车车英语乐园 ›</button>
  </view>
</template>

<script setup lang="ts">
import { navigate } from "@/services/navigationService";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
function openHome() {
  navigate({ url: "/pages/index/index" }, "reLaunch");
}
</script>

<style scoped>
.phrases-back {
  min-height: 44px;
  padding: 20rpx;
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #45694f;
  background: #e9eee1;
  border-radius: 24rpx;
}
</style>
