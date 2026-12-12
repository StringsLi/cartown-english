<template>
  <view class="page game-page">
    <PageTopbar section="小耳朵练习" fallback="/pages/books/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="game-hero soft-card">
      <text class="section-kicker">{{ book.title }} · LISTEN & CHOOSE</text>
      <text class="page-title">单词听音小游戏</text>
      <text class="page-subtitle">听一个单词，选出对应的图片。答对不是终点，愿意再听一次才是收获。</text>
    </view>

    <view v-if="!showResult && currentWord" class="quiz-card soft-card">
      <view class="quiz-card__top">
        <text class="quiz-card__count">第 {{ questionIndex + 1 }} / {{ totalQuestions }} 题</text>
        <text class="quiz-card__score">已答对 {{ score }}</text>
      </view>
      <text class="quiz-card__title">听一听，选出你听到的单词</text>
      <AudioButton label="播放单词" :src="currentWord.audio" size="large" />
    </view>

    <view v-if="!showResult" class="choice-grid">
      <button role="button"
        v-for="word in choices"
        :key="word.id"
        class="choice-card soft-card"
        :class="choiceClass(word.word)"
        @tap="chooseWord(word.word)"
      >
        <view class="choice-card__visual">
          <CachedImage :src="word.image" :alt="word.meaning" mode="aspectFit" />
        </view>
        <text class="choice-card__word">{{ word.word }}</text>
        <text class="choice-card__meaning">{{ word.meaning }}</text>
      </button>
    </view>

    <view v-if="selectedWord && !showResult" class="answer-note" role="status">{{ selectedWord === currentWord?.word ? "找对啦！再听一次也可以。" : `这次答案是 ${currentWord?.word}，一起再听一遍吧。` }}</view>
    <view v-if="!showResult" class="game-next">
      <BigButton :label="isLastQuestion ? '完成游戏' : '下一题'" :disabled="!selectedWord" @tap="nextQuestion" />
    </view>

    <view v-else class="result-card soft-card">
      <text class="result-card__en">Great job!</text>
      <text class="result-card__score">{{ score }} / {{ totalQuestions }}</text>
      <text class="result-card__cn">今天的小耳朵很认真。</text>
      <view class="result-card__actions">
        <BigButton label="再玩一次" variant="warm" @tap="restartGame" />
        <BigButton label="回绘本详情" variant="ghost" @tap="goBookDetail" />
        <BigButton label="返回首页" variant="ghost" @tap="goHome" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import CachedImage from "@/components/CachedImage.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { navigate } from "@/services/navigationService";
import { shuffleChoices } from "@/utils/practice";
import { computed, ref } from "vue";
import { onLoad } from "@dcloudio/uni-app";
import AudioButton from "@/components/AudioButton.vue";
import BigButton from "@/components/BigButton.vue";
import { resolveBookId, getBookById, getBookWords, getTodayBook } from "@/services/bookService";
import { stopAudio } from "@/services/audioService";
import { saveGameRecord } from "@/services/progressService";
import type { Word } from "@/types/book";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const bookId = ref(getTodayBook().id);
const questionIndex = ref(0);
const selectedWord = ref("");
const score = ref(0);
const showResult = ref(false);
const savedResult = ref(false);

const book = computed(() => getBookById(bookId.value) ?? getTodayBook());
const words = computed(() => getBookWords(book.value.id));
const round = ref(0);
const choices = computed<Word[]>(() => { void questionIndex.value; void round.value; return shuffleChoices(words.value); });
const totalQuestions = computed(() => Math.max(words.value.length, 1));
const currentWord = computed(() => words.value[questionIndex.value] ?? words.value[0]);
const isLastQuestion = computed(() => questionIndex.value >= totalQuestions.value - 1);

onLoad((query) => {
  const params = query as Record<string, string | undefined>;
  bookId.value = resolveBookId(params.bookId);
});

function chooseWord(word: string) {
  if (showResult.value || selectedWord.value || !currentWord.value) {
    return;
  }

  selectedWord.value = word;

  if (word === currentWord.value.word) {
    score.value += 1;
  }
}

function choiceClass(word: string) {
  if (!selectedWord.value || !currentWord.value) {
    return "";
  }

  if (word === currentWord.value.word) {
    return "choice-card--correct";
  }

  return selectedWord.value === word ? "choice-card--wrong" : "";
}

function nextQuestion() {
  if (showResult.value) return;
  if (!selectedWord.value) {
    return;
  }

  stopAudio();
  if (isLastQuestion.value) {
    finishGame();
    return;
  }

  questionIndex.value += 1;
  selectedWord.value = "";
}

function finishGame() {
  showResult.value = true;

  if (!savedResult.value) {
    saveGameRecord({
      bookId: book.value.id,
      gameType: "listen_choose_image",
      score: score.value,
      total: totalQuestions.value
    });
    savedResult.value = true;
  }
}

function restartGame() {
  stopAudio();
  round.value += 1;
  questionIndex.value = 0;
  selectedWord.value = "";
  score.value = 0;
  showResult.value = false;
  savedResult.value = false;
}

function goBookDetail() {
  navigate({ url: `/pkg-reading/book-detail/index?bookId=${book.value.id}` }, "redirectTo");
}

function goHome() {
  navigate({ url: "/pages/index/index" }, "reLaunch");
}
</script>

<style scoped lang="scss">
.answer-note {
  margin-top: 24rpx;
  padding: 22rpx;
  border-radius: $radius-button;
  background: $color-brand-soft;
  font-size: 24rpx;
  line-height: 1.5;
  color: $color-brand-strong;
}

.game-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
}

.game-hero {
  padding: 32rpx;
  background:
    radial-gradient(circle at 92% 20%, rgba(200, 138, 36, 0.16), transparent 34%),
    linear-gradient(135deg, $color-bg-surface 0%, $color-brand-soft 58%, $color-reward-soft 100%);
}

.quiz-card {
  margin-top: 26rpx;
  padding: 30rpx;
  text-align: center;
}

.quiz-card__top {
  display: flex;
  justify-content: space-between;
  gap: 20rpx;
  margin-bottom: 22rpx;
}

.quiz-card__count,
.quiz-card__score {
  font-size: 23rpx;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
  color: $color-ink-secondary;
}

.quiz-card__title {
  display: block;
  margin-bottom: 28rpx;
  font-size: 36rpx;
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
  min-height: 246rpx;
  padding: 20rpx 12rpx;
  text-align: center;
  transition: transform 0.16s ease;
}

.choice-card:active {
  transform: scale(0.98);
}

.choice-card--correct {
  border-color: $color-success;
  background: $color-success-soft;
}

.choice-card--wrong {
  border-color: $color-voice;
  background: $color-voice-soft;
}

.choice-card__visual {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 190rpx;
  margin: 0 auto 18rpx;
  border-radius: $radius-card;
  background: $color-bg-subtle;
}

.choice-card__word {
  display: block;
  font-size: 30rpx;
  font-weight: 900;
  color: $color-ink;
}

.choice-card__meaning {
  display: block;
  margin-top: 8rpx;
  font-size: 23rpx;
  color: $color-ink-secondary;
}

.game-next {
  margin-top: 26rpx;
}

.result-card {
  margin-top: 28rpx;
  padding: 34rpx 30rpx;
  text-align: center;
}

.result-card__en,
.result-card__score,
.result-card__cn {
  display: block;
}

.result-card__en {
  font-size: 46rpx;
  font-weight: 900;
  color: $color-ink;
}

.result-card__score {
  margin-top: 18rpx;
  font-variant-numeric: tabular-nums;
  font-size: 64rpx;
  font-weight: 900;
  color: $color-brand;
}

.result-card__cn {
  margin-top: 12rpx;
  font-size: 27rpx;
  color: $color-ink-secondary;
}

.result-card__actions {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-top: 30rpx;
}
</style>
