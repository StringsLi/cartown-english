import { CLOUD_ENV_ID, CLOUD_PUBLIC_ASSET_BASE } from "@/config/cloud";

interface WechatCloudApi {
  init?(options: {
    env: string;
    traceUser?: boolean;
  }): void;
}

declare const wx: {
  cloud?: WechatCloudApi;
};

let initialized = false;

export function ensureCloudInitialized(): boolean {
  // #ifdef MP-WEIXIN
  if (initialized) {
    return true;
  }

  if (typeof wx === "undefined" || !wx.cloud) {
    console.warn("WeChat CloudBase is unavailable in the current runtime.");
    return false;
  }

  if (typeof wx.cloud.init === "function") {
    wx.cloud.init({
      env: CLOUD_ENV_ID,
      traceUser: true
    });
  }
  initialized = true;
  return true;
  // #endif

  // #ifndef MP-WEIXIN
  return false;
  // #endif
}

export function initCloudEnvironment(): boolean {
  // #ifdef MP-WEIXIN
  // Public teaching images use the bucket's HTTPS domain; CloudBase initializes lazily if a cloud:// file is resolved.
  if (CLOUD_PUBLIC_ASSET_BASE) return true;
  return ensureCloudInitialized();
  // #endif

  // #ifndef MP-WEIXIN
  return false;
  // #endif
}
