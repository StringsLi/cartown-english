<template>
  <view class="page car-page">
    <PageTopbar section="真车声音卡" fallback="/pages/vehicles/index" />
    <StorageFeedback />
    <AudioFeedback />
    <view class="ranking-header">
      <view class="ranking-header__copy">
        <text class="section-kicker">50 REAL CARS</text>
        <text class="page-title">真车声音卡</text>
        <text class="page-subtitle">看大图，听一听，一次认识一辆车。</text>
      </view>
      <view class="ranking-header__actions">
        <button role="button"
          class="map-shortcut"
          aria-label="切换到世界地图"
          hover-class="map-shortcut--pressed"
          @tap="goWorld"
        >
          <image
            class="map-shortcut__icon"
            :src="worldMapIcon"
            mode="aspectFit"
          />
        </button>
        <view class="ranking-header__count">
          <text class="ranking-header__current">{{ currentIndex + 1 }}</text>
          <text class="ranking-header__total">/ 50</text>
        </view>
        <text class="ranking-header__learned">已听过 {{ learnedCount }}</text>
      </view>
    </view>

    <view class="vehicle-stage" @tap="playVehicleName">
      <BestSellingCarPhoto :vehicle="vehicle" />
      <view class="vehicle-facts">
        <view class="vehicle-facts__name-row">
          <view class="vehicle-facts__name-copy">
            <text class="vehicle-facts__english">{{ vehicle.englishName }}</text>
            <text class="vehicle-facts__cn">{{ vehicle.brand }} · {{ vehicle.model }}</text>
          </view>
          <view class="vehicle-facts__pronunciation">
            <button role="button" class="vehicle-facts__pronounce" :aria-label="`播放 ${vehicle.englishName} 读音`" @tap.stop="playName">▶</button>
            <text>听一听</text>
          </view>
        </view>
        <text class="vehicle-facts__sentence">{{ vehicle.sentence }}</text>
        <view v-if="currentIsLearned" class="vehicle-learned">✓ 已听过</view>
      </view>
    </view>

    <view class="rank-progress" aria-label="车型学习进度">
      <view class="rank-progress__fill" :style="{ width: progressWidth }" />
    </view>

    <BigButton class="learn-listen" label="▶ 听车型名" @tap="playVehicleName" />
    <ReadAlongLink :source-key="'car-' + vehicle.id" :title="vehicle.brand + ' · ' + vehicle.model" :text="vehicle.sentence" :audio="vehicle.sentenceAudio" :return-url="'/pkg-cars/car-learn/index'" :listen="true" /><view class="learn-actions">
      <BigButton label="上一辆" variant="ghost" @tap="previousVehicle" />
      <BigButton label="下一辆" variant="warm" @tap="nextVehicle" />
    </view>

  </view>
</template>

<script setup lang="ts">
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import StorageFeedback from "@/components/StorageFeedback.vue";
import { navigate } from "@/services/navigationService";
import { onShow } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import BigButton from "@/components/BigButton.vue";
import BestSellingCarPhoto from "@/pkg-cars/BestSellingCarPhoto.vue";
import { bestSellingCars } from "@/pkg-cars/bestSellingCars";
import { playAudio } from "@/services/audioService";
import { completeCartownVehicle, getCartownProgress, saveCartownProgress } from "@/services/cartownProgressService";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const worldMapIcon = "/pkg-cars/static/world-outline.png";
const savedProgress = getCartownProgress();
const currentIndex = ref(Math.max(0, Math.min(savedProgress.learnedVehicleIndex, bestSellingCars.length - 1)));
const learnedVehicleIds = ref<string[]>(savedProgress.learnedVehicleIds);
const vehicle = computed(() => bestSellingCars[currentIndex.value]);
const progressWidth = computed(() => `${((currentIndex.value + 1) / bestSellingCars.length) * 100}%`);
onShow(() => { learnedVehicleIds.value = getCartownProgress().learnedVehicleIds; });
const learnedCount = computed(() => learnedVehicleIds.value.length);
const currentIsLearned = computed(() => learnedVehicleIds.value.includes(vehicle.value.id));

function playVehicleName() {
  const item = vehicle.value;
  playAudio(item.audio, item.englishName, () => {
    const result = completeCartownVehicle(item.id);
    learnedVehicleIds.value = result.progress.learnedVehicleIds;
    if (result.earned) uni.showToast({ title: "听过新车型，获得 1 颗星", icon: "none" });
  });
}

function playName() {
  playVehicleName();
}

function goWorld() {
  navigate({ url: "/pkg-world/world/index" });
}

function nextVehicle() {
  currentIndex.value = (currentIndex.value + 1) % bestSellingCars.length;
  saveCartownProgress({ learnedVehicleIndex: currentIndex.value });
  playVehicleName();
}

function previousVehicle() {
  currentIndex.value = (currentIndex.value - 1 + bestSellingCars.length) % bestSellingCars.length;
  saveCartownProgress({ learnedVehicleIndex: currentIndex.value });
  playVehicleName();
}
</script>

<style scoped lang="scss">
.car-page {
  padding-bottom: calc(56rpx + env(safe-area-inset-bottom));
  background: $color-bg-canvas;
}

.ranking-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  padding: 4rpx 0 24rpx;
}

.ranking-header__copy {
  min-width: 0;
}

.ranking-header__actions {
  display: flex;
  flex: 0 0 100rpx;
  flex-direction: column;
  gap: 10rpx;
}

.ranking-header__learned {
  display: block;
  font-size: 18rpx;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: $color-brand;
  text-align: center;
}

.map-shortcut {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100rpx;
  min-height: $touch-min;
  margin: 0;
  padding: 10rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-small;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
  line-height: 1;
  transition: background-color 120ms ease, transform 120ms ease;
}

.map-shortcut::after {
  border: 0;
}

.map-shortcut--pressed {
  background: $color-brand-soft;
  transform: translateY(1rpx);
}

.map-shortcut__icon {
  width: 62rpx;
  height: 38rpx;
}

.ranking-header__count {
  display: flex;
  align-items: baseline;
  justify-content: center;
  padding: 12rpx 16rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-small;
  font-variant-numeric: tabular-nums;
  color: $color-ink;
  background: $color-bg-surface;
}

.ranking-header__current {
  font-size: 31rpx;
  font-weight: 900;
}

.ranking-header__total {
  margin-left: 4rpx;
  font-size: 19rpx;
  font-weight: 800;
  color: $color-ink-secondary;
}

.vehicle-stage {
  overflow: hidden;
  border: 1rpx solid $color-line;
  border-radius: $radius-card;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.vehicle-facts {
  padding: 25rpx 26rpx 28rpx;
}

.vehicle-facts__sentence {
  display: block;
}

.vehicle-facts__name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 16rpx;
}

.vehicle-facts__english {
  display: block;
  min-width: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 35rpx;
  font-weight: 700;
  color: $color-ink;
  line-height: 1.16;
}

.vehicle-facts__name-copy {
  min-width: 0;
}

.vehicle-facts__cn {
  display: block;
  margin-top: 9rpx;
  font-size: 22rpx;
  color: $color-ink-secondary;
}

.vehicle-facts__pronunciation {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  font-size: 17rpx;
  font-weight: 800;
  color: $color-ink-secondary;
}

.vehicle-facts__pronounce {
  display: flex;
  align-items: center;
  justify-content: center;
  width: $touch-child;
  height: $touch-child;
  border: 1rpx solid rgba(47, 93, 80, 0.22);
  border-radius: 50%;
  font-size: 26rpx;
  color: #ffffff;
  background: $color-brand;
  box-shadow: $shadow-button;
}

.vehicle-facts__sentence {
  margin-top: 18rpx;
  font-size: 23rpx;
  font-weight: 800;
  color: $color-brand;
}

.vehicle-learned {
  width: max-content;
  margin-top: 16rpx;
  padding: 9rpx 18rpx;
  border-radius: $radius-pill;
  font-size: 19rpx;
  font-weight: 900;
  color: #ffffff;
  background: $color-success;
}

.rank-progress {
  width: 100%;
  height: 12rpx;
  margin-top: 21rpx;
  overflow: hidden;
  border-radius: $radius-pill;
  background: $color-bg-subtle;
}

.rank-progress__fill {
  height: 100%;
  min-width: 2%;
  border-radius: inherit;
  background: $color-brand;
  transition: width 180ms ease;
}

.learn-listen {
  margin-top: 22rpx;
}

.learn-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
  margin-top: 14rpx;
}

</style>
