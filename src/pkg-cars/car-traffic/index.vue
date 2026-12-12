<template>
  <view class="page traffic-page">
    <PageTopbar section="听动作 · 一起做" fallback="/pages/vehicles/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="traffic-hero soft-card">
      <text class="section-kicker">Traffic Light</text>
      <text class="page-title">红绿灯动作</text>
      <text class="page-subtitle">{{ prompt.task }} · {{ feedback }}</text>
      <ReadAlongLink class="hero-read-along" :source-key="'car-traffic-' + prompt.id" :title="'红绿灯动作'" :text="prompt.task" :audio="phraseAudioPath(prompt.task)" :return-url="'/pkg-cars/car-traffic/index'" />
    </view>

    <view class="traffic-scene soft-card">
      <view class="traffic-light">
        <view class="traffic-light__dot traffic-light__dot--red" :class="{ 'traffic-light__dot--active': prompt.light === 'red' }" />
        <view class="traffic-light__dot traffic-light__dot--yellow" :class="{ 'traffic-light__dot--active': prompt.light === 'yellow' }" />
        <view class="traffic-light__dot traffic-light__dot--green" :class="{ 'traffic-light__dot--active': prompt.light === 'green' }" />
      </view>
      <view class="traffic-scene__vehicle">
        <PremiumVehicleImage name="police-car" alt="警车" />
      </view>
    </view>

    <BigButton class="round-next" :label="promptHeard ? '再听一次' : '先听英文提示'" variant="ghost" @tap="askAgain" />
    <text v-if="!answered" class="prompt-hint" role="status" aria-live="polite">{{ promptHint }}</text>
    <view class="traffic-actions">
      <BigButton v-for="item in trafficPrompts" :key="item.id" :label="answered && item.action === prompt.action ? '✓ ' + item.action : item.action" :disabled="answered || !promptHeard" :variant="item.light === 'yellow' ? 'warm' : 'primary'" @tap="choose(item.action)" />
    </view>
    <BigButton class="round-next" label="下一题" variant="warm" :disabled="!answered" @tap="nextRound" />
  </view>
</template>

<script setup lang="ts">
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { computed, ref } from "vue";
import BigButton from "@/components/BigButton.vue";
import PremiumVehicleImage from "@/components/PremiumVehicleImage.vue";
import { trafficPrompts } from "@/mock/cartown";
import { phraseAudioPath } from "@/services/audioCatalog";
import { speakEnglish } from "@/services/audioService";
import { addCartownStar, getCartownProgress, saveCartownProgress } from "@/services/cartownProgressService";
import { useListeningPrompt } from "@/composables/useListeningPrompt";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const { promptHeard, promptHint, playPromptAudio, resetPrompt } = useListeningPrompt();
const progress = getCartownProgress();
const promptIndex = ref(progress.trafficTurnsDone % trafficPrompts.length);
const answered = ref(false);
const feedback = ref("Listen and choose!");
const prompt = computed(() => trafficPrompts[promptIndex.value]);

function askAgain() {
  playPromptAudio(phraseAudioPath(prompt.value.task), prompt.value.task);
}

function choose(action: string) {
  if (answered.value || !promptHeard.value || !trafficPrompts.some(item => item.action === action)) return;
  if (action !== prompt.value.action) {
    feedback.value = "再听一次，慢慢找。";
    speakEnglish("Try again!");
    return;
  }

  answered.value = true;
  feedback.value = "选对啦！准备好再继续。";
  speakEnglish("Great job!");
  addCartownStar();
  const nextDone = getCartownProgress().trafficTurnsDone + 1;
  saveCartownProgress({ trafficTurnsDone: nextDone });

}
function nextRound() {
  if (!answered.value) return;
  resetPrompt();
  answered.value = false;
  promptIndex.value = (getCartownProgress().trafficTurnsDone) % trafficPrompts.length;
  feedback.value = "先听一遍，再试一试。";
  askAgain();
}
</script>

<style scoped lang="scss">
.hero-read-along { margin-top: 16rpx; }
.round-next { margin-top: 24rpx; }
.prompt-hint { display: block; margin-top: 18rpx; font-size: 24rpx; line-height: 1.7; color: $color-ink-secondary; text-align: center; }
.traffic-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
}

.traffic-hero {
  padding: 32rpx;
  background:
    radial-gradient(circle at 92% 20%, rgba(200, 138, 36, 0.16), transparent 34%),
    linear-gradient(135deg, $color-bg-surface 0%, $color-brand-soft 58%, $color-reward-soft 100%);
}

.traffic-scene {
  display: grid;
  grid-template-columns: 190rpx 1fr;
  gap: 24rpx;
  align-items: center;
  margin-top: 28rpx;
  padding: 32rpx;
}

.traffic-scene__vehicle {
  height: 240rpx;
}

.traffic-light {
  display: flex;
  flex-direction: column;
  gap: 22rpx;
  padding: 24rpx;
  border-radius: 42rpx;
  background: $color-ink;
}

.traffic-light__dot {
  width: 104rpx;
  height: 104rpx;
  border: 7rpx solid rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  opacity: 0.26;
}

.traffic-light__dot--red {
  background: #ff5a5f;
}

.traffic-light__dot--yellow {
  background: #ffd447;
}

.traffic-light__dot--green {
  background: #43c66b;
}

.traffic-light__dot--active {
  opacity: 1;
  box-shadow: 0 0 30rpx rgba(255, 255, 255, 0.74);
}

.traffic-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 28rpx;
}
</style>
