<template>
  <view class="page voice-redirect-page">
    <PageTopbar section="英文演说 · 4–5 岁" fallback="/pages/index/index" />
    <view class="soft-card voice-redirect">
      <text class="section-kicker">ENGLISH SPEAKER BOOKSHELF</text>
      <text class="page-title">英文演说小书架</text>
      <text class="page-subtitle">十篇一分钟示范，听一听，再讲自己的故事。</text>
      <view class="voice-redirect__action">
        <BigButton label="进入小小演说家 ›" variant="primary" @tap="open" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import PageTopbar from "@/components/PageTopbar.vue";
import BigButton from "@/components/BigButton.vue";
import { navigate } from "@/services/navigationService";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();

function open() {
  navigate({ url: "/pkg-speech/index/index?lang=en" }, "redirectTo");
}
</script>

<style scoped lang="scss">
.voice-redirect-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
}

.voice-redirect {
  margin-top: 24rpx;
  padding: 36rpx 32rpx;
  border-radius: $radius-card;
  background: linear-gradient(135deg, $color-bg-surface 0%, $color-brand-soft 100%);
  box-shadow: $shadow-soft;
}

.voice-redirect__action {
  margin-top: 32rpx;
}
</style>
