<template>
  <view class="page vehicles-page ">
    <PageTopbar section="车车小镇" fallback="/pages/index/index" />
    <AudioFeedback />
    <view class="topic-header">
      <view>
        <text class="page-title">交通工具 Vehicles</text>
        <text class="page-subtitle">看图认识车辆，点一下听自然英文发音。</text>
      </view>
      <button role="button" class="header-audio" aria-label="播放示范句" @tap="playSentence">▶</button>
    </view>

    <view class="vehicle-hero soft-card" role="button" aria-label="打开 2025 畅销真车 TOP 50" @tap="goStation('/pkg-cars/car-learn/index')">
      <view class="vehicle-hero__image"><CachedImage src="/static/ui/top-selling-car.jpg" mode="aspectFill" aria-label="吉利银河星愿真实车型照片" /></view>
      <view class="vehicle-hero__shade" />
      <view class="vehicle-hero__copy">
        <text class="vehicle-hero__eyebrow">2025 畅销真车 TOP 50</text>
        <text class="vehicle-hero__title">Meet the real cars.</text>
        <text class="vehicle-hero__desc">看真实车型，听品牌与车型英文。</text>
      </view>
    </view>

    <scroll-view class="station-scroll" scroll-x>
      <view class="station-scroll__inner">
        <button role="button" v-for="station in stations" :key="station.path" class="station-tab" @tap="goStation(station.path)">
          <text class="station-tab__tag">{{ station.tag }}</text>
          <text class="station-tab__title">{{ station.title }}</text>
        </button>
      </view>
    </scroll-view>

    <view class="section-head">
      <text class="section-title">常用车种</text>
      <text class="section-link" @tap="goStation('/pkg-cars/car-learn/index')">学习 50 辆</text>
    </view>

    <view class="vehicle-reading soft-card"><text class="vehicle-reading__word">{{ selectedVehicle.word }} · {{ selectedVehicle.meaning }}</text><text class="vehicle-reading__sentence">{{ selectedVehicle.sentence }}</text><ReadAlongLink :source-key="'vehicle-' + selectedVehicle.id" :title="'交通工具 · ' + selectedVehicle.meaning" :text="selectedVehicle.word + '. ' + selectedVehicle.sentence" :audio="phraseAudioPath(selectedVehicle.word + '. ' + selectedVehicle.sentence)" :listen="true" return-url="/pages/vehicles/index" /></view>
    <view class="vehicle-grid">
      <button role="button" v-for="item in featuredWords" :key="item.id" class="vehicle-word soft-card" @tap="playWord(item)">
        <view class="vehicle-word__image-wrap">
          <CachedImage class="vehicle-word__image" :src="item.image" mode="aspectFit" />
        </view>
        <text class="vehicle-word__cn">{{ item.meaning }}</text>
        <text class="vehicle-word__en">{{ item.word }}</text>
        <text class="vehicle-word__listen">▶ 听发音</text>
      </button>
    </view>

    <button role="button" class="brand-section soft-card" @tap="goStation('/pkg-cars/car-logos/index')">
      <view class="brand-section__head">
        <view>
          <text class="brand-section__eyebrow">品牌认知</text>
          <text class="brand-section__title">认识真实汽车品牌</text>
        </view>
        <text class="brand-section__more">50 个车标 ›</text>
      </view>
      <view class="brand-row">
        <CartownLogoBadge v-for="logo in featuredLogos" :key="logo.id" :logo-id="logo.id" :name="logo.name" :badge-text="logo.badgeText" :shape="logo.shape" :primary="logo.primary" :secondary="logo.secondary" size="small" :show-name="false" />
      </view>
    </button>


  </view>
</template>

<script setup lang="ts">
import ReadAlongLink from "@/components/ReadAlongLink.vue";
import { ref } from "vue";
import { phraseAudioPath } from "@/services/audioCatalog";
import AudioFeedback from "@/components/AudioFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import { navigate } from "@/services/navigationService";
import CachedImage from "@/components/CachedImage.vue";

import CartownLogoBadge from "@/components/CartownLogoBadge.vue";
import { carLogos } from "@/mock/cartown";
import { vehicleGroups } from "@/mock/topics";
import { speakEnglish } from "@/services/audioService";
import type { TopicWord } from "@/types/topic";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const stationItems = [
  ["畅销榜", "50 辆真车", "/pkg-cars/car-learn/index"],
  ["车标", "品牌认知", "/pkg-cars/car-logos/index"],
  ["颜色", "听音选车", "/pkg-cars/car-colors/index"],
  ["数字", "1 到 5", "/pkg-cars/car-count/index"],
  ["动作", "红绿灯", "/pkg-cars/car-traffic/index"],
  ["故事", "汽车绘本", "/pkg-cars/car-stories/index"],
  ["奖励", "我的车库", "/pkg-cars/car-garage/index"]
] as const;

const stations = stationItems.map(([tag, title, path]) => ({ tag, title, path }));
const allVehicleWords = vehicleGroups.flatMap((group) => group.words);
const featuredVehicleIds = [
  "vehicle_car",
  "vehicle_fire_truck",
  "vehicle_excavator",
  "vehicle_bus",
  "vehicle_train",
  "vehicle_truck"
] as const;

const featuredWords = featuredVehicleIds.flatMap((id) => {
  const item = allVehicleWords.find((word) => word.id === id);
  return item ? [item] : [];
});
const selectedVehicle = ref(featuredWords[0]);
const featuredLogos = carLogos.slice(0, 4);

function playSentence() {
  speakEnglish("I see a car.");
}

function playWord(item: TopicWord) {
  selectedVehicle.value = item;
  speakEnglish(`${item.word}. ${item.sentence}`);
}

function goStation(path: string) {
  navigate({ url: path });
}
</script>

<style scoped lang="scss">
.vehicle-reading {
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.vehicle-reading__word,
.vehicle-reading__sentence {
  display: block;
  line-height: 1.6;
}

.vehicle-reading__word {
  font-size: 28rpx;
  font-weight: 800;
  color: $color-ink;
}

.vehicle-reading__sentence {
  font-size: 24rpx;
  margin-top: 10rpx;
  color: $color-ink-secondary;
}

.topic-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  padding: 4rpx 0 20rpx;
}

.header-audio {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: $touch-min;
  height: $touch-min;
  border: 1rpx solid rgba(194, 89, 63, 0.22);
  border-radius: 50%;
  font-size: 24rpx;
  color: $color-voice;
  background: $color-voice-soft;
}

.vehicle-hero {
  position: relative;
  min-height: 250rpx;
  overflow: hidden;
  background: $color-sky-soft;
}

.vehicle-hero__copy {
  position: relative;
  z-index: 2;
  width: 68%;
  padding: 30rpx;
}

.vehicle-hero__eyebrow,
.vehicle-hero__title,
.vehicle-hero__desc {
  display: block;
}

.vehicle-hero__eyebrow {
  font-size: 22rpx;
  font-weight: 800;
  color: $color-reward-soft;
}

.vehicle-hero__title {
  margin-top: 12rpx;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 36rpx;
  font-weight: 700;
  color: #ffffff;
}

.vehicle-hero__desc {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.88);
}

.vehicle-hero__image,
.vehicle-hero__shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.vehicle-hero__shade {
  z-index: 1;
  background: linear-gradient(90deg, rgba(36, 59, 53, 0.92) 0%, rgba(36, 59, 53, 0.58) 58%, rgba(36, 59, 53, 0.08) 100%);
}

.station-scroll {
  margin: 18rpx -28rpx 0;
  white-space: nowrap;
}

.station-scroll__inner {
  display: inline-flex;
  gap: 12rpx;
  padding: 0 28rpx 8rpx;
}

.station-tab {
  min-width: 136rpx;
  min-height: $touch-min;
  padding: 12rpx 18rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-small;
  text-align: left;
  background: $color-bg-surface;
  box-shadow: $shadow-soft;
}

.station-tab__tag,
.station-tab__title {
  display: block;
}

.station-tab__tag {
  font-size: 18rpx;
  font-weight: 800;
  color: $color-brand;
}

.station-tab__title {
  margin-top: 4rpx;
  font-size: 22rpx;
  font-weight: 800;
  color: $color-ink;
}

.vehicle-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14rpx;
}

.vehicle-word {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  min-height: 302rpx;
  margin: 0;
  padding: 16rpx;
  text-align: center;
}

.vehicle-word__image-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 170rpx;
  border-radius: $radius-small;
  background: $color-bg-subtle;
}

.vehicle-word__image {
  width: 164rpx;
  height: 164rpx;
}

.vehicle-word__cn {
  margin-top: 13rpx;
  font-size: 25rpx;
  font-weight: 800;
  color: $color-ink;
}

.vehicle-word__en {
  margin-top: 3rpx;
  font-size: 21rpx;
  color: $color-ink-secondary;
  text-transform: capitalize;
}

.vehicle-word__listen {
  margin-top: 8rpx;
  font-size: 20rpx;
  font-weight: 800;
  color: $color-brand;
}

.brand-section {
  margin-top: 22rpx;
  padding: 24rpx;
}

.brand-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20rpx;
}

.brand-section__eyebrow,
.brand-section__title {
  display: block;
}

.brand-section__eyebrow {
  font-size: 19rpx;
  font-weight: 800;
  color: $color-brand;
}

.brand-section__title {
  margin-top: 5rpx;
  font-size: 27rpx;
  font-weight: 800;
  color: $color-ink;
}

.brand-section__more {
  font-size: 20rpx;
  color: $color-ink-secondary;
}

.brand-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8rpx;
  margin-top: 18rpx;
}

@media (min-width: 680px) {
  .vehicle-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
