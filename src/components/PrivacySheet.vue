<template>
  <view v-if="privacyState.visible" class="privacy-mask" role="dialog" aria-modal="true" aria-label="小程序隐私保护提示">
    <view class="privacy-sheet">
      <text class="privacy-sheet__eyebrow">PRIVACY PROTECTION · 家长知情</text>
      <text class="privacy-sheet__title">需要家长确认隐私保护说明</text>
      <text class="privacy-sheet__body">
        为支持跟读录音或导出/恢复本地录音纪念，请家长先阅读并同意
        <text class="privacy-sheet__link" @tap="openPrivacyContract">{{ privacyState.contractName || "《小程序隐私保护指引》" }}</text>。
      </text>
      <view class="privacy-sheet__promise">
        <text class="privacy-sheet__promise-text">所有声音默认仅保存在本机设备，不自动上传、不做儿童画像或排行榜。</text>
      </view>
      <view class="privacy-sheet__actions">
        <button role="button" class="privacy-sheet__decline" @tap="handleDisagree">暂不使用</button>
        <!-- #ifdef MP-WEIXIN -->
        <button
          id="agree-privacy-btn"
          class="privacy-sheet__agree"
          open-type="agreePrivacyAuthorization"
          @agreeprivacyauthorization="handleAgree"
        >
          家长同意并继续
        </button>
        <!-- #endif -->
        <!-- #ifndef MP-WEIXIN -->
        <button id="agree-privacy-btn" role="button" class="privacy-sheet__agree" @tap="handleAgree">
          家长同意并继续
        </button>
        <!-- #endif -->
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import {
  agreePrivacyAuthorization,
  disagreePrivacyAuthorization,
  openPrivacyContract,
  privacyState
} from "@/services/privacyService";

function handleAgree() {
  agreePrivacyAuthorization("agree-privacy-btn");
}

function handleDisagree() {
  disagreePrivacyAuthorization();
}
</script>

<style scoped lang="scss">
.privacy-mask {
  position: fixed;
  inset: 0;
  z-index: 950;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 24rpx;
  background: rgba(31, 41, 36, 0.48);
}

.privacy-sheet {
  width: 100%;
  max-width: 720rpx;
  padding: 32rpx 28rpx calc(28rpx + env(safe-area-inset-bottom));
  border-radius: $radius-lg;
  border: 1rpx solid $color-line;
  background: $color-bg-surface;
  box-shadow: $shadow-modal;
}

.privacy-sheet__eyebrow {
  display: block;
  font-size: 19rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: $color-brand;
}

.privacy-sheet__title {
  display: block;
  margin-top: 10rpx;
  font-size: 32rpx;
  font-weight: 900;
  line-height: 1.35;
  color: $color-ink;
}

.privacy-sheet__body {
  display: block;
  margin-top: 14rpx;
  font-size: 24rpx;
  line-height: 1.65;
  color: $color-ink-secondary;
}

.privacy-sheet__link {
  color: $color-brand;
  font-weight: 800;
  text-decoration: underline;
}

.privacy-sheet__promise {
  margin-top: 18rpx;
  padding: 16rpx 18rpx;
  border-radius: $radius-small;
  background: $color-bg-subtle;
}

.privacy-sheet__promise-text {
  display: block;
  font-size: 22rpx;
  line-height: 1.55;
  color: $color-ink-secondary;
}

.privacy-sheet__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 24rpx;
}

.privacy-sheet__decline,
.privacy-sheet__agree {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  min-height: $touch-child;
  padding: 0 18rpx;
  border-radius: $radius-button;
  font-size: 25rpx;
  font-weight: 800;
}

.privacy-sheet__decline {
  border: 1rpx solid $color-line;
  background: $color-bg-subtle;
  color: $color-ink-secondary;
}

.privacy-sheet__agree {
  background: $color-brand;
  color: #ffffff;
  box-shadow: $shadow-button;
}
</style>
