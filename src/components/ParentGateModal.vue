<template>
  <view v-if="visible" class="gate-mask" role="dialog" aria-modal="true" :aria-label="title">
    <view class="gate-card">
      <text class="gate-card__eyebrow">PARENT GATE · 家长守护锁</text>
      <text class="gate-card__title">{{ title }}</text>
      <text class="gate-card__desc">{{ description }}</text>
      <view class="gate-card__prompt-box">
        <text class="gate-card__prompt">{{ challenge.prompt }}</text>
      </view>
      <text v-if="wrongHint" class="gate-card__error" role="status">{{ wrongHint }}</text>
      <view class="gate-card__options">
        <button
          v-for="option in challenge.options"
          :key="option"
          role="button"
          class="gate-card__option"
          @tap="pickOption(option)"
        >
          {{ option }}
        </button>
      </view>
      <button role="button" class="gate-card__cancel" @tap="handleCancel">先不操作</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { createParentGateChallenge, verifyParentGateAnswer } from "@/utils/parentGate";

const props = withDefaults(
  defineProps<{
    visible: boolean;
    title?: string;
    description?: string;
  }>(),
  {
    title: "家长验证",
    description: "为防止小朋友误触，请家长点选下面算式的正确答案。"
  }
);

const emit = defineEmits<{
  verified: [];
  cancel: [];
}>();

const challenge = ref(createParentGateChallenge());
const wrongHint = ref("");

watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      challenge.value = createParentGateChallenge();
      wrongHint.value = "";
    }
  }
);

function pickOption(option: number) {
  if (verifyParentGateAnswer(challenge.value, option)) {
    wrongHint.value = "";
    emit("verified");
    return;
  }
  wrongHint.value = "答案不太对，再算一下试试看";
  challenge.value = createParentGateChallenge();
}

function handleCancel() {
  wrongHint.value = "";
  emit("cancel");
}
</script>

<style scoped lang="scss">
.gate-mask {
  position: fixed;
  inset: 0;
  z-index: 940;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28rpx;
  background: rgba(31, 41, 36, 0.5);
}

.gate-card {
  width: 100%;
  max-width: 600rpx;
  padding: 32rpx 28rpx;
  border-radius: $radius-lg;
  border: 1rpx solid $color-line;
  background: $color-bg-surface;
  box-shadow: $shadow-modal;
}

.gate-card__eyebrow {
  display: block;
  font-size: 19rpx;
  font-weight: 800;
  letter-spacing: 2rpx;
  color: $parent-accent;
}

.gate-card__title {
  display: block;
  margin-top: 10rpx;
  font-size: 32rpx;
  font-weight: 900;
  color: $color-ink;
}

.gate-card__desc {
  display: block;
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.55;
  color: $color-ink-secondary;
}

.gate-card__prompt-box {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 22rpx;
  padding: 22rpx;
  border-radius: $radius-card;
  background: $parent-surface-muted;
}

.gate-card__prompt {
  font-family: Georgia, "Times New Roman", serif;
  font-variant-numeric: tabular-nums;
  font-size: 44rpx;
  font-weight: 800;
  color: $color-ink;
}

.gate-card__error {
  display: block;
  margin-top: 14rpx;
  text-align: center;
  font-size: 22rpx;
  font-weight: 700;
  color: $color-danger;
}

.gate-card__options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 22rpx;
}

.gate-card__option {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  min-height: $touch-child;
  border-radius: $radius-button;
  border: 1rpx solid $color-line;
  background: $color-brand-soft;
  color: $color-brand-strong;
  font-variant-numeric: tabular-nums;
  font-size: 32rpx;
  font-weight: 900;
}

.gate-card__cancel {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: $touch-min;
  margin-top: 18rpx;
  border-radius: $radius-button;
  background: transparent;
  color: $color-ink-secondary;
  font-size: 24rpx;
  font-weight: 700;
}
</style>
