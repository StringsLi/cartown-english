<script setup lang="ts">
import { onError, onHide, onLaunch, onUnhandledRejection } from "@dcloudio/uni-app";
import { initCloudEnvironment } from "@/services/cloudService";
import { configureAudioPlayback, stopAudio } from "@/services/audioService";
import { cancelPendingRecord, stopRecord, stopRecordPlayback } from "@/services/recordService";
import { flushPlaygroundLearning } from "@/services/playgroundLearningService";
import { flushLearningState } from "@/services/progressService";
import { flushCartownProgress } from "@/services/cartownProgressService";
import { preloadCachedMedia, trimMediaCache } from "@/services/mediaCacheService";
import { initPrivacyAuthorizationListener } from "@/services/privacyService";
import { logError, logInfo, logWarn } from "@/services/loggerService";
import { getBookById, getTodayBook } from "@/services/bookService";
import { mapIcon, vehicleIcon } from "@/mock/topicAssets";
import { highResolutionAsset } from "@/services/assetService";

interface WeChatAppHooks {
  onMemoryWarning?: (cb: (res?: { level?: number }) => void) => void;
  getUpdateManager?: () => {
    onUpdateReady?: (cb: () => void) => void;
    onUpdateFailed?: (cb: () => void) => void;
    applyUpdate?: () => void;
  };
}

function registerWeChatRuntimeGuards(): void {
  const wxRuntime = (globalThis as { wx?: WeChatAppHooks }).wx;
  if (!wxRuntime) return;

  if (typeof wxRuntime.onMemoryWarning === "function") {
    wxRuntime.onMemoryWarning((res) => {
      trimMediaCache(0.5);
      logWarn("app.memory", "Memory warning received; trimmed media cache", res);
    });
  }

  if (typeof wxRuntime.getUpdateManager === "function") {
    try {
      const updateManager = wxRuntime.getUpdateManager();
      updateManager?.onUpdateReady?.(() => {
        uni.showModal({
          title: "发现新版本",
          content: "新版本已经准备好，是否立即重启小程序以获得更好体验？",
          confirmText: "立即更新",
          cancelText: "稍后再说",
          success(result) {
            if (result.confirm) {
              updateManager.applyUpdate?.();
            }
          }
        });
      });
      updateManager?.onUpdateFailed?.(() => {
        logWarn("app.update", "Mini-program background update download failed");
      });
    } catch (error) {
      logWarn("app.update", "Update manager initialization skipped", error);
    }
  }
}

onLaunch(() => {
  initPrivacyAuthorizationListener();
  const cloudReady = initCloudEnvironment();
  configureAudioPlayback();
  registerWeChatRuntimeGuards();

  const explorerBook = getBookById("book_red_car_001") ?? getTodayBook();
  const criticalImages = [
    explorerBook.cover,
    vehicleIcon("fire-truck"),
    mapIcon("world"),
    highResolutionAsset("/static/cartown-logos/toyota.webp")
  ];
  void preloadCachedMedia(
    criticalImages.filter(Boolean).map((source) => ({ source, kind: "image" as const }))
  ).catch(() => {});

  logInfo("app.launch", "车车英语乐园 launched", { cloudReady });
});

onHide(() => {
  cancelPendingRecord();
  stopRecordPlayback();
  void stopRecord().catch(() => {});
  stopAudio();
  flushPlaygroundLearning();
  flushLearningState();
  flushCartownProgress();
});

onError((error) => {
  logError("app.error", "Uncaught application error", error);
});

onUnhandledRejection((event) => {
  logError("app.rejection", "Unhandled promise rejection", event?.reason);
});
</script>

<style lang="scss">
@use "@/styles/global.scss" as *;
</style>
