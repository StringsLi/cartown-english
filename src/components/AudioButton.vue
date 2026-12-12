<template>
  <button role="button" class="audio-button" :class="[`audio-button--${props.size}`, { 'audio-button--disabled': props.disabled }]" :disabled="props.disabled"
    :aria-disabled="props.disabled" @tap="handlePlay">
    <text class="audio-button__icon">▶</text>
    <text class="audio-button__label">{{ props.label }}</text>
  </button>
</template>

<script setup lang="ts">
import { playAudio } from "@/services/audioService";

const props = withDefaults(
  defineProps<{
    label?: string;
    src?: string;
    fallbackText?: string;
    size?: "medium" | "large";
    disabled?: boolean;
  }>(),
  {
    label: "播放",
    src: "",
    fallbackText: "",
    size: "medium",
    disabled: false
  }
);

const emit = defineEmits<{
  (event: "play", src: string): void;
}>();

function handlePlay() {
  if (props.disabled) return;
  playAudio(props.src, props.fallbackText);
  emit("play", props.src);
}
</script>

<style scoped lang="scss">
.audio-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
  min-height: $touch-min;
  padding: 0 24rpx;
  border-radius: $radius-button;
  color: $color-voice;
  border: 1rpx solid rgba(194, 89, 63, 0.2);
  background: $color-voice-soft;
  box-shadow: $shadow-soft;
  transition: transform 0.16s ease;
}

.audio-button:active:not([disabled]) {
  transform: scale(0.98);
}

.audio-button--disabled {
  opacity: 0.5;
}

.audio-button--large {
  min-height: $touch-child;
  padding: 12rpx 40rpx;
  border-color: transparent;
  background: $color-brand;
  color: #ffffff;
  box-shadow: $shadow-button;
}

.audio-button__icon {
  font-size: 26rpx;
  line-height: 1;
}

.audio-button__label {
  font-size: 28rpx;
  font-weight: 800;
  letter-spacing: 0;
}
</style>
