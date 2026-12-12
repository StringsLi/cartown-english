import { readonly, reactive } from "vue";

export type PrivacyAuthResult = {
  buttonId?: string;
  event: "agree" | "disagree";
};

export type PrivacyAuthResolver = (result: PrivacyAuthResult) => void;

interface WeChatPrivacyRuntime {
  getPrivacySetting?: (options: {
    success?: (res: { needAuthorization?: boolean; privacyContractName?: string }) => void;
    fail?: () => void;
  }) => void;
  onNeedPrivacyAuthorization?: (
    callback: (resolve: PrivacyAuthResolver, eventInfo?: { referrer?: string }) => void
  ) => void;
  openPrivacyContract?: (options?: {
    success?: () => void;
    fail?: () => void;
  }) => void;
}

const state = reactive({
  visible: false,
  contractName: "《小程序隐私保护指引》",
  referrer: ""
});

export const privacyState = readonly(state);

const pendingResolvers = new Set<PrivacyAuthResolver>();
let listenerInitialized = false;

function getWeChatRuntime(): WeChatPrivacyRuntime | undefined {
  return (globalThis as { wx?: WeChatPrivacyRuntime }).wx;
}

export function initPrivacyAuthorizationListener(): void {
  if (listenerInitialized) return;
  const wxRuntime = getWeChatRuntime();
  if (!wxRuntime) return;

  if (typeof wxRuntime.getPrivacySetting === "function") {
    try {
      wxRuntime.getPrivacySetting({
        success: (res) => {
          if (res?.privacyContractName) {
            state.contractName = res.privacyContractName;
          }
        }
      });
    } catch {
      // Ignore unsupported client versions.
    }
  }

  if (typeof wxRuntime.onNeedPrivacyAuthorization === "function") {
    wxRuntime.onNeedPrivacyAuthorization((resolve, eventInfo) => {
      pendingResolvers.add(resolve);
      state.referrer = eventInfo?.referrer || "";
      state.visible = true;
    });
    listenerInitialized = true;
  }
}

export function agreePrivacyAuthorization(buttonId = "agree-privacy-btn"): void {
  const resolvers = [...pendingResolvers];
  pendingResolvers.clear();
  state.visible = false;
  state.referrer = "";
  for (const resolve of resolvers) {
    try {
      resolve({ buttonId, event: "agree" });
    } catch {
      // Ignore stale resolver errors.
    }
  }
}

export function disagreePrivacyAuthorization(): void {
  const resolvers = [...pendingResolvers];
  pendingResolvers.clear();
  state.visible = false;
  state.referrer = "";
  for (const resolve of resolvers) {
    try {
      resolve({ event: "disagree" });
    } catch {
      // Ignore stale resolver errors.
    }
  }
}

export function openPrivacyContract(): void {
  const wxRuntime = getWeChatRuntime();
  if (wxRuntime && typeof wxRuntime.openPrivacyContract === "function") {
    wxRuntime.openPrivacyContract({
      fail: () => {
        showLocalPrivacyToast();
      }
    });
    return;
  }
  showLocalPrivacyToast();
}

function showLocalPrivacyToast(): void {
  if (typeof uni !== "undefined" && typeof uni.showModal === "function") {
    uni.showModal({
      title: "隐私保护说明",
      content: "车车英语乐园采用零登录、本机优先存储设计，不采集儿童真实姓名、位置或社交信息；录音仅保留在当前设备，可由家长随时导出或彻底清除。",
      showCancel: false,
      confirmText: "我知道了"
    });
  }
}

export function triggerPrivacyAuthorizationForTest(resolve: PrivacyAuthResolver, referrer = "wx.startRecord"): void {
  pendingResolvers.add(resolve);
  state.referrer = referrer;
  state.visible = true;
}

export function resetPrivacyStateForTest(): void {
  pendingResolvers.clear();
  state.visible = false;
  state.contractName = "《小程序隐私保护指引》";
  state.referrer = "";
  listenerInitialized = false;
}
