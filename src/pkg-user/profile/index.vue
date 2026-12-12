<template>
  <view class="page page--parent profile-page">
    <PageTopbar section="资料与设置" fallback="/pkg-user/parent/index" />
    <text class="page-title">我的</text>
    <text class="page-subtitle">本地体验版只保存昵称和学习记录，不采集真实姓名、头像和位置。</text>
    <StorageFeedback />

    <view class="profile-card soft-card">
      <text class="profile-card__label">孩子昵称</text>
      <input :maxlength="16" v-model="nickname" class="profile-card__input" placeholder="最多 16 个字" />
      <BigButton label="保存昵称" @tap="saveNickname" />
    </view>

    <view class="profile-card soft-card"><text class="profile-card__label">点读音量 · {{ audioVolume }}%</text><text class="profile-card__text">{{ audioVolume === 0 ? "已静音，调大后可以听英语。" : "选一个舒服的音量，下次打开也会记住。" }}</text><slider :value="audioVolume" :min="0" :max="100" :step="10" show-value activeColor="#2f5d50" @change="changeVolume" /></view>

    <view class="profile-card soft-card"><text class="profile-card__label">录音与备份</text><text class="profile-card__text">先导出要保留的录音和记录，再清理学习数据。</text><BigButton label="打开孩子的录音小册" variant="warm" @tap="navigate({ url: '/pkg-reading/recordings/index' })" /></view>

    <view class="profile-card soft-card">
      <text class="profile-card__label">隐私与本机数据治理</text>
      <text class="profile-card__text">当前采用本机优先架构（零登录免账号）：不做儿童社交、不做排行榜、不采集位置。本机共保存 {{ dataSummary.recordingCount }} 条跟读录音、{{ dataSummary.storyCount }} 篇原创故事，共纳入 {{ dataSummary.syncableKeyCount }} 项统一数据档案管理。</text>
      <BigButton label="查看《隐私保护指引》" variant="ghost" @tap="openPrivacyContract" />
      <BigButton label="清理图片和音频缓存" variant="ghost" @tap="clearCache" />
      <BigButton label="清除本地学习记录" variant="danger" @tap="requestClearData" />
    </view>
    <ParentGateModal
      :visible="showClearGate"
      title="确认清除本机学习记录"
      description="清除后无法恢复，请家长先完成算式验证再继续。"
      @verified="handleClearVerified"
      @cancel="showClearGate = false"
    />
  </view>
</template>

<script setup lang="ts">
import StorageFeedback from "@/components/StorageFeedback.vue";
import PageTopbar from "@/components/PageTopbar.vue";
import ParentGateModal from "@/components/ParentGateModal.vue";
import { navigate } from "@/services/navigationService";
import { ref } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { getAudioVolume, setAudioVolume } from "@/services/audioService";
import BigButton from "@/components/BigButton.vue";
import { getLearningState, updateChildNickname } from "@/services/progressService";
import { clearMediaCache } from "@/services/mediaCacheService";
import { getLocalDataSummary, wipeAllLearningData } from "@/services/storageRegistry";
import { openPrivacyContract } from "@/services/privacyService";
import { lockParentGate } from "@/utils/parentGate";
import { usePageShare } from "@/composables/usePageShare";

usePageShare();
const showClearGate = ref(false);
const audioVolume = ref(Math.round(getAudioVolume() * 100));
function changeVolume(event: { detail: { value: number } }) { audioVolume.value = event.detail.value; setAudioVolume(audioVolume.value / 100); }
const nickname = ref(getLearningState().childNickname);
const dataSummary = ref(getLocalDataSummary());

onShow(() => {
  dataSummary.value = getLocalDataSummary();
});

function saveNickname() {
  nickname.value = nickname.value.trim();
  if (!nickname.value) { uni.showToast({ title: "先给宝贝起个昵称吧", icon: "none" }); return; }
  const saved = updateChildNickname(nickname.value.slice(0, 16));
  uni.showToast({ title: saved ? "已保存" : "昵称还没保存成功，请重新保存", icon: saved ? "success" : "none" });
}

function clearCache() {
  clearMediaCache();
  uni.showToast({ title: "缓存已清理", icon: "success" });
}

function requestClearData() {
  showClearGate.value = true;
}

function handleClearVerified() {
  showClearGate.value = false;
  clearData();
}

function clearData() {
  uni.showModal({
    title: "清除学习记录？",
    content: "将彻底清除昵称、绘本进度、跟读录音索引与音频文件、「我的故事」文字和原声、游戏记录、主题星星、国家探索、词汇收藏及演说草稿（音量设置保留，录音小册的备份仅包含跟读和演说录音）。此操作无法撤销。",
    confirmText: "确认清除",
    confirmColor: "#C84B31",
    success(result) {
      if (!result.confirm) return;
      const summary = wipeAllLearningData();
      nickname.value = getLearningState().childNickname;
      dataSummary.value = getLocalDataSummary();
      if (summary.failedKeys.length > 0) {
        uni.showToast({ title: "部分记录未清除，请重试", icon: "none" });
        return;
      }
      lockParentGate();
      uni.showToast({ title: "已彻底清除", icon: "success" });
    }
  });
}
</script>

<style scoped lang="scss">
.profile-card {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-top: 28rpx;
  padding: 30rpx;
}

.profile-card__label {
  font-size: 30rpx;
  font-weight: 900;
  color: $color-ink;
}

.profile-card__input {
  min-height: 86rpx;
  padding: 0 22rpx;
  border: 1rpx solid $color-line;
  border-radius: $radius-button;
  font-size: 30rpx;
  color: $color-ink;
  background: $parent-surface-muted;
}

.profile-card__text {
  font-size: 26rpx;
  color: $color-ink-secondary;
  line-height: 1.55;
}
</style>
