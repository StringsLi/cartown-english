# 车车英语乐园 · 企业级架构与合规治理说明

本文档概述 `StringsLi/cartown-english` 在本机优先（Local-First）、零账号隐私克制与轻量运维前提下的企业级架构约束与演进接口。

## 1. 四层模块化职责

1. **展示与交互层 (`src/pages/**`, `src/pkg-*/**`, `src/components/**`)**
   - 严格区分**儿童探索面**（首页主任务、绘本点读、车车游戏、小搭档、星球冒险）与**家长管理面**（`.page--parent` 成长看板、作品词库、资料与数据治理）。
   - 所有破坏性或家长设置入口通过 [`ParentGateModal`](file:///home/antigravity/StringsLi/cartown-english/src/components/ParentGateModal.vue) 阻断 4–5 岁儿童误触。
2. **领域与治理服务层 (`src/services/**`)**
   - [`storageRegistry.ts`](file:///home/antigravity/StringsLi/cartown-english/src/services/storageRegistry.ts)：全量 17 个本地存储键的单一事实来源，按 `learning` / `ugc` / `preference` / `cache` 分类管理，提供一键彻底清除 [`wipeAllLearningData`](file:///home/antigravity/StringsLi/cartown-english/src/services/storageRegistry.ts) 及同步快照导出 [`exportSyncSnapshot`](file:///home/antigravity/StringsLi/cartown-english/src/services/storageRegistry.ts)。
   - [`privacyService.ts`](file:///home/antigravity/StringsLi/cartown-english/src/services/privacyService.ts)：统一接管微信小程序 `__usePrivacyCheck__` 授权队列，配合 [`PrivacySheet.vue`](file:///home/antigravity/StringsLi/cartown-english/src/components/PrivacySheet.vue) 在麦克风录音与文件导入前获得家长明确同意。
   - [`mediaCacheService.ts`](file:///home/antigravity/StringsLi/cartown-english/src/services/mediaCacheService.ts)：80 MiB LRU 本地持久化媒体缓存，内置 `MAX_CONCURRENT_DOWNLOADS = 4` 下载并发池（低于微信 10 并发上限），并响应内存告警自动裁剪 50% 缓存。
   - [`loggerService.ts`](file:///home/antigravity/StringsLi/cartown-english/src/services/loggerService.ts)：封装 `wx.getRealtimeLogManager()` 与有界环形日志缓冲区，联动 [`App.vue`](file:///home/antigravity/StringsLi/cartown-english/src/App.vue) 的 `onError`、`onUnhandledRejection`、`onMemoryWarning` 与 `getUpdateManager()`。
   - [`entitlementService.ts`](file:///home/antigravity/StringsLi/cartown-english/src/services/entitlementService.ts)：预留轻量分级权益与特性开关抽象，默认全本地自由探索，未来可无侵入接入会员或实验开关。
3. **基础设施工具层 (`src/utils/**`)**
   - [`storage.ts`](file:///home/antigravity/StringsLi/cartown-english/src/utils/storage.ts)：容错写入队列与安全本地文件回收（[`removeSavedAudioFile`](file:///home/antigravity/StringsLi/cartown-english/src/utils/storage.ts) 优先调用微信 `FileSystemManager.unlink`，自动跳过远端与包内静态路径）。
   - [`parentGate.ts`](file:///home/antigravity/StringsLi/cartown-english/src/utils/parentGate.ts)：家长算式防误触验证器与 5 分钟免重复验证窗口。
4. **构建与分包边界 (`vite.config.ts`)**
   - `cartown-package-boundaries` 将主包共享服务锁定在主包公共 chunk，防止子包同步回指或体积超限。

## 2. 本地音频文件垃圾回收（GC）策略

- **滚动上限淘汰**：[`saveRepeatRecord`](file:///home/antigravity/StringsLi/cartown-english/src/services/progressService.ts) 与 [`mergeRepeatRecords`](file:///home/antigravity/StringsLi/cartown-english/src/services/progressService.ts) 在裁剪超限（> 30 条）或修复替换 `audioUrl` 时，即时对比新旧集合并释放被淘汰的本地音频文件。
- **全量数据清除**：[`wipeAllLearningData`](file:///home/antigravity/StringsLi/cartown-english/src/services/storageRegistry.ts) 汇总跟读录音、故事录音机与演说草稿引用路径并删除磁盘文件，清空内存防抖状态后移除全部 `learning` 与 `ugc` 存储键，同时保留全局音量与媒体磁盘缓存索引。
