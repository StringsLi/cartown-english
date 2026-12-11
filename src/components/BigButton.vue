<template>
  <button
    role="button"
    class="big-button"
    :class="[
      `big-button--${props.variant}`,
      `big-button--${props.size}`,
      { 'big-button--disabled': props.disabled }
    ]"
    :disabled="props.disabled"
    :aria-disabled="props.disabled"
    @tap.stop="handleTap"
  >
    <slot>{{ props.label }}</slot>
  </button>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label?: string;
    variant?: "primary" | "warm" | "voice" | "secondary" | "ghost" | "danger";
    size?: "md" | "lg";
    disabled?: boolean;
  }>(),
  {
    label: "",
    variant: "primary",
    size: "lg",
    disabled: false
  }
);

const emit = defineEmits<{
  (event: "tap"): void;
}>();

function handleTap() {
  if (!props.disabled) {
    emit("tap");
  }
}
</script>

<style scoped lang="scss">
.big-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: $touch-child;
  padding: 0 30rpx;
  border-radius: $radius-button;
  font-size: 28rpx;
  font-weight: 800;
  color: #ffffff;
  letter-spacing: 0;
  box-shadow: $shadow-button;
  transition: transform 0.16s ease, opacity 0.16s ease;
}

.big-button--md {
  min-height: $touch-min;
  font-size: 26rpx;
}

.big-button--lg {
  min-height: $touch-child;
  font-size: 28rpx;
}

.big-button:active:not([disabled]) {
  transform: scale(0.98);
}

.big-button--primary {
  background: $color-brand;
  box-shadow: $shadow-button;
}

.big-button--warm {
  color: #ffffff;
  background: $color-reward;
  box-shadow: $shadow-button-warm;
}

.big-button--voice {
  color: #ffffff;
  background: $color-voice;
  box-shadow: $shadow-button-voice;
}

.big-button--secondary {
  color: $color-brand;
  border: 1rpx solid rgba(47, 93, 80, 0.18);
  background: $color-brand-soft;
  box-shadow: none;
}

.big-button--ghost {
  color: $color-ink;
  border: 1rpx solid $color-line-strong;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.big-button--danger {
  color: $color-danger;
  border: 1rpx solid rgba(166, 59, 50, 0.22);
  background: $color-danger-soft;
  box-shadow: none;
}

.big-button--disabled {
  opacity: 0.55;
  box-shadow: none;
}

.big-button.big-button--primary.big-button--disabled {
  background: $color-brand;
  color: #ffffff;
}

.big-button.big-button--warm.big-button--disabled {
  background: $color-reward;
  color: #ffffff;
}

.big-button.big-button--voice.big-button--disabled {
  background: $color-voice;
  color: #ffffff;
}

.big-button.big-button--secondary.big-button--disabled {
  background: $color-brand-soft;
  color: $color-brand;
}

.big-button.big-button--ghost.big-button--disabled {
  background: $color-bg-subtle;
  color: $color-ink;
}

.big-button.big-button--danger.big-button--disabled {
  background: $color-danger-soft;
  color: $color-danger;
}
</style>
