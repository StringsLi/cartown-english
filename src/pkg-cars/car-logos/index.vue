<template>
  <view class="page logos-page">
    <PageTopbar section="图形认知" fallback="/pages/vehicles/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="logos-hero soft-card">
      <view>
        <text class="section-kicker">Brand Badges</text>
        <text class="page-title">50 个车标</text>
        <text class="page-subtitle">先当图形认知，不强调品牌消费。听名字，找徽章。</text>
      </view>
      <text class="logos-hero__count">{{ activeIndex + 1 }} / {{ carLogos.length }}</text>
    </view>

    <view class="mode-tabs">
      <BigButton :variant="mode === 'learn' ? 'warm' : 'ghost'" label="学习" @tap="learnMode" />
      <BigButton :variant="mode === 'play' ? 'warm' : 'ghost'" label="游戏" @tap="startQuiz" />
    </view>

    <view v-if="mode === 'learn'" class="logo-learn soft-card">
      <CartownLogoBadge :logo-id="activeLogo.id" :name="activeLogo.name" :badge-text="activeLogo.badgeText" :shape="activeLogo.shape" :primary="activeLogo.primary" :secondary="activeLogo.secondary" :show-name="false" />
      <text class="logo-learn__name">{{ activeLogo.name }}</text>
      <text class="logo-learn__zh">{{ activeLogo.zh }} · {{ activeLogo.country }}</text>
      <text class="logo-learn__cue">{{ activeLogo.cue }}</text>
      <ReadAlongLink :source-key="'logo-' + activeLogo.id" :title="'车标 · ' + activeLogo.zh" :text="activeLogo.name" :audio="phraseAudioPath(activeLogo.name)" :return-url="'/pkg-cars/car-logos/index'"  /><view class="logo-learn__actions">
        <BigButton label="听名字" @tap="speakLogo(activeLogo.name)" />
        <BigButton label="下一个" variant="warm" @tap="nextLogo" />
      </view>
    </view>

    <view v-else class="logo-quiz">
      <view class="quiz-head soft-card">
        <text class="quiz-head__title">Tap {{ targetLogo.name }}</text>
        <text class="quiz-head__feedback">{{ feedback }}</text>
      </view>
      <BigButton class="logo-quiz__listen" :label="promptHeard ? '再听一次' : '先听英文提示'" @tap="askAgain" />
      <text v-if="!answered" class="prompt-hint" role="status" aria-live="polite">{{ promptHint }}</text>
      <view class="logo-options">
        <button role="button" v-for="logo in quizOptions" :key="logo.id" class="logo-option soft-card" :class="{ 'logo-option--correct': answered && logo.id === targetLogo.id }" :disabled="answered || !promptHeard" :aria-disabled="answered || !promptHeard" @tap="chooseLogo(logo.id)">
          <CartownLogoBadge :logo-id="logo.id" :name="logo.name" :badge-text="logo.badgeText" :shape="logo.shape" :primary="logo.primary" :secondary="logo.secondary" size="small" :show-name="false" />
          <text class="logo-option__name">{{ logo.name }}</text>
          <text class="logo-option__zh">{{ logo.zh }}</text>
          <text v-if="answered && logo.id === targetLogo.id" class="answer-mark">✓ 找到了</text>
        </button>
      </view>
      <BigButton class="round-next" label="下一题" variant="warm" :disabled="!answered" @tap="nextRound" />
    </view>

    <text class="section-title">Logo Wall</text>
    <view class="logo-wall">
      <button role="button" v-for="(logo, index) in carLogos" :key="logo.id" class="logo-wall__item soft-card" @tap="selectLogo(index)">
        <CartownLogoBadge :logo-id="logo.id" :name="logo.name" :badge-text="logo.badgeText" :shape="logo.shape" :primary="logo.primary" :secondary="logo.secondary" size="small" :show-name="false" />
        <text class="logo-wall__name">{{ logo.name }}</text>
      </button>
    </view>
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
import CartownLogoBadge from "@/components/CartownLogoBadge.vue";
import { carLogos } from "@/mock/cartown";
import { phraseAudioPath } from "@/services/audioCatalog";
import { speakEnglish } from "@/services/audioService";
import { addCartownStar, getCartownProgress, saveCartownProgress } from "@/services/cartownProgressService";
import { useListeningPrompt } from "@/composables/useListeningPrompt";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const { promptHeard, promptHint, playPromptAudio, resetPrompt } = useListeningPrompt();
const mode = ref<"learn" | "play">("learn");
const activeIndex = ref(Math.min(getCartownProgress().logoIndex, carLogos.length - 1));
const targetIndex = ref(0);
const answered = ref(false);
const feedback = ref("Listen and tap!");
const activeLogo = computed(() => carLogos[activeIndex.value]);
const targetLogo = computed(() => carLogos[targetIndex.value]);
const quizOptions = computed(() => shuffleChoices([targetLogo.value, carLogos[(targetIndex.value + 7) % carLogos.length], carLogos[(targetIndex.value + 19) % carLogos.length]]));

function speakLogo(text: string) {
  speakEnglish(text);
}

function learnMode() {
  resetPrompt();
  mode.value = "learn";
}

function askAgain() {
  const text = `Tap ${targetLogo.value.name}.`;
  playPromptAudio(phraseAudioPath(text), text);
}

function selectLogo(index: number) {
  learnMode();
  activeIndex.value = index;
  saveCartownProgress({ logoIndex: index });
  speakLogo(carLogos[index].name);
}

function nextLogo() {
  activeIndex.value = (activeIndex.value + 1) % carLogos.length;
  saveCartownProgress({ logoIndex: activeIndex.value });
  speakLogo(activeLogo.value.name);
}

function startQuiz() {
  resetPrompt();
  answered.value = false;
  mode.value = "play";
  targetIndex.value = (getCartownProgress().logoQuizDone * 7) % carLogos.length;
  feedback.value = "Listen and tap!";
  askAgain();
}

function chooseLogo(id: string) {
  if (mode.value !== "play" || answered.value || !promptHeard.value || !quizOptions.value.some(logo => logo.id === id)) return;
  if (id !== targetLogo.value.id) {
    feedback.value = "再听一次，慢慢找。";
    speakEnglish("Try again!");
    return;
  }

  answered.value = true;
  feedback.value = "选对啦！准备好再继续。";
  speakEnglish("Great job!");
  addCartownStar();
  const nextDone = getCartownProgress().logoQuizDone + 1;
  saveCartownProgress({ logoQuizDone: nextDone });

}
function nextRound() { if (!answered.value) return; startQuiz(); }
</script>

<style scoped lang="scss">
.round-next { margin-top: 24rpx; }
.prompt-hint { display: block; margin-top: 18rpx; font-size: 24rpx; line-height: 1.7; color: $color-ink-secondary; text-align: center; }
.logo-option--correct { outline: 3rpx solid $color-success; background: $color-success-soft; }
.answer-mark { display: block; margin-top: 10rpx; color: $color-success; font-size: 24rpx; font-weight: 800; }
.logos-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
}

.logos-hero {
  display: flex;
  justify-content: space-between;
  gap: 24rpx;
  padding: 32rpx;
  background:
    radial-gradient(circle at 92% 20%, rgba(200, 138, 36, 0.16), transparent 34%),
    linear-gradient(135deg, $color-bg-surface 0%, $color-brand-soft 58%, $color-reward-soft 100%);
}

.logos-hero__count {
  flex: 0 0 auto;
  align-self: flex-start;
  padding: 12rpx 18rpx;
  border-radius: $radius-pill;
  font-size: 23rpx;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  color: $color-warning-ink;
  background: $color-reward-soft;
}

.mode-tabs,
.logo-learn__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 24rpx;
}

.logo-learn,
.quiz-head {
  margin-top: 24rpx;
  padding: 30rpx;
  text-align: center;
}

.logo-learn {
  overflow: hidden;
}

.logo-learn__name,
.quiz-head__title {
  display: block;
  margin-top: 14rpx;
  font-size: 44rpx;
  font-weight: 900;
  color: $color-ink;
}

.logo-learn__zh,
.logo-learn__cue,
.quiz-head__feedback,
.logo-option__zh {
  display: block;
  margin-top: 8rpx;
  font-size: 25rpx;
  color: $color-ink-secondary;
}

.logo-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14rpx;
  margin-top: 18rpx;
}

.logo-option,
.logo-wall__item {
  width: 100%;
  min-width: 0;
  padding: 18rpx 10rpx;
  text-align: center;
}

.logo-option__name,
.logo-wall__name {
  display: block;
  margin-top: 8rpx;
  overflow: hidden;
  color: $color-ink;
  font-size: 22rpx;
  font-weight: 900;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.logo-quiz__listen {
  margin-top: 18rpx;
}

.logo-wall {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
}

@media (min-width: 680px) {
  .logo-wall {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.logo-options .logo-option[disabled] { background: $color-bg-surface; color: $color-ink; }
.logo-options .logo-option--correct[disabled] { background: $color-success-soft; }
</style>
