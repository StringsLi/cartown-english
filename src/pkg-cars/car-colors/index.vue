<template>
  <view class="page car-page">
    <PageTopbar section="听颜色 · 找小车" fallback="/pages/vehicles/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="car-hero soft-card">
      <text class="section-kicker">Color Cars</text>
      <text class="page-title">颜色汽车</text>
      <text class="page-subtitle">{{ target.task }} · {{ feedback }}</text>
    </view>

    <view class="quiz-card soft-card">
      <text class="quiz-card__title">Listen and tap!</text>
      <BigButton :label="promptHeard ? '再听一次' : '先听英文提示'" @tap="askAgain" />
      <ReadAlongLink class="quiz-read-along" :source-key="'car-colors-' + target.id" :title="'颜色汽车'" :text="target.task" :audio="phraseAudioPath(target.task)" :return-url="'/pkg-cars/car-colors/index'" />
    </view>

    <text v-if="!answered" class="prompt-hint" role="status" aria-live="polite">{{ promptHint }}</text>
    <view class="choice-grid">
      <button role="button" v-for="car in choices" :key="car.id" class="choice-card soft-card" :class="{ 'choice-card--correct': answered && car.id === target.id }" :disabled="answered || !promptHeard" :aria-disabled="answered || !promptHeard" @tap="choose(car.id)">
        <view class="choice-card__vehicle">
          <PremiumVehicleImage :name="`color-car-${car.id}`" :alt="`${car.zh}小汽车`" />
        </view>
        <text class="choice-card__word">{{ car.label }}</text>
        <text class="choice-card__zh">{{ car.zh }}</text>
        <text v-if="answered && car.id === target.id" class="answer-mark">✓ 找到了</text>
      </button>
    </view>
    <BigButton class="round-next" label="下一题" variant="warm" :disabled="!answered" @tap="nextRound" />
  </view>
</template>

<script setup lang="ts">
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { shuffleChoices } from "@/utils/practice";
import { computed, ref } from "vue";
import BigButton from "@/components/BigButton.vue";
import PremiumVehicleImage from "@/components/PremiumVehicleImage.vue";
import { colorCars } from "@/mock/cartown";
import { phraseAudioPath } from "@/services/audioCatalog";
import { speakEnglish } from "@/services/audioService";
import { addCartownStar, getCartownProgress, saveCartownProgress } from "@/services/cartownProgressService";
import { useListeningPrompt } from "@/composables/useListeningPrompt";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const { promptHeard, promptHint, playPromptAudio, resetPrompt } = useListeningPrompt();
const progress = getCartownProgress();
const targetIndex = ref(progress.colorQuestionsDone % colorCars.length);
const answered = ref(false);
const feedback = ref("听一听，选对颜色车。");
const target = computed(() => colorCars[targetIndex.value]);
const choices = computed(() => shuffleChoices([target.value, colorCars[(targetIndex.value + 2) % colorCars.length], colorCars[(targetIndex.value + 4) % colorCars.length]]));

function askAgain() {
  playPromptAudio(phraseAudioPath(target.value.task), target.value.task);
}

function choose(id: string) {
  if (answered.value || !promptHeard.value || !choices.value.some(car => car.id === id)) return;
  if (id !== target.value.id) {
    feedback.value = "再听一次，慢慢找。";
    speakEnglish("Try again!");
    return;
  }

  answered.value = true;
  feedback.value = "选对啦！准备好再继续。";
  speakEnglish("Great job!");
  addCartownStar();
  const nextDone = getCartownProgress().colorQuestionsDone + 1;
  saveCartownProgress({ colorQuestionsDone: nextDone });

}
function nextRound() {
  if (!answered.value) return;
  resetPrompt();
  answered.value = false;
  targetIndex.value = (getCartownProgress().colorQuestionsDone) % colorCars.length;
  feedback.value = "先听一遍，再试一试。";
  playPromptAudio(phraseAudioPath(target.value.task), target.value.task);
}
</script>

<style scoped lang="scss">
.round-next { margin-top: 24rpx; }
.quiz-read-along { margin-top: 16rpx; }
.prompt-hint { display: block; margin-top: 18rpx; font-size: 24rpx; line-height: 1.7; color: $color-ink-secondary; text-align: center; }
.choice-card--correct { outline: 3rpx solid $color-success; background: $color-success-soft; }
.answer-mark { display: block; margin-top: 10rpx; color: $color-success; font-size: 24rpx; font-weight: 800; }
.car-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
}

.car-hero,
.quiz-card {
  padding: 32rpx;
}

.car-hero {
  background:
    radial-gradient(circle at 92% 20%, rgba(200, 138, 36, 0.16), transparent 34%),
    linear-gradient(135deg, $color-bg-surface 0%, $color-brand-soft 58%, $color-reward-soft 100%);
}

.quiz-card {
  margin-top: 26rpx;
  text-align: center;
}

.quiz-card__title {
  display: block;
  margin-bottom: 24rpx;
  font-size: 42rpx;
  font-weight: 900;
  color: $color-ink;
}

.choice-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 24rpx;
}

.choice-card {
  min-height: 300rpx;
  padding: 18rpx 12rpx;
  text-align: center;
}

.choice-card__vehicle {
  width: 100%;
  height: auto;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: $radius-small;
  background: $color-bg-subtle;
}

.choice-card__word,
.choice-card__zh {
  display: block;
}

.choice-card__word {
  margin-top: 8rpx;
  font-size: 30rpx;
  font-weight: 900;
  color: $color-ink;
}

.choice-card__zh {
  margin-top: 6rpx;
  font-size: 23rpx;
  color: $color-ink-secondary;
}
.choice-grid .choice-card[disabled] { background: $color-bg-surface; color: $color-ink; }
.choice-grid .choice-card--correct[disabled] { background: $color-success-soft; }
</style>
