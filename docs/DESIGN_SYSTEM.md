# 车车英语乐园 · 视觉设计规范（Design System）

> 主题方向：**Warm Storybook Paper & Forest Pine（温暖绘本纸感 × 森林松绿）**
> 适用范围：微信小程序端（`mp-weixin`）与 H5 端，涵盖儿童探索界面、亲子共读界面与家长管理界面。

---

## 1. 双角色体验分层原则（Dual-Role Architecture）

面向 **4–5 岁低龄儿童** 与 **家长** 两种截然不同的心智与操作场景，系统在统一纸感基底之上进行清晰的视觉分工：

| 维度 | 儿童探索端（Child Surfaces） | 家长管理端（Parent Surfaces · `.page--parent`） |
| --- | --- | --- |
| **适用页面** | 首页、绘本馆、认识车辆、英语乐园、小冒险、小搭档、故事录音机 | 家长中心、我的/资料与设置、我的单词本 |
| **视觉隐喻** | 温暖手绘童书卡片、分世界低饱和情绪色块 | 冷静清晰的纸质成长档案与统计看板 |
| **信息密度** | 图案 + 语音图标优先，短句退居次要辅助，一卡一动作 | 显式分组标题（`.parent-group-title`）、等宽统计数字（`tabular-nums`） |
| **色彩策略** | 森林松绿主行动 + 主题情绪粉彩底色 + 琥珀奖励色 + 珊瑚语音提示 | 素净卡片底色（`--bg-surface`）+ 低饱和灰绿边框与辅助标签（`$parent-surface-muted`） |
| **触控与容错** | 主操作按钮热区 `>= 48px`（`$touch-child`），容错与柔和提示 | 常规操作 `>= 44px`（`$touch-min`），破坏性操作显式使用危险色（`variant="danger"`） |

> 注：`pkg-space`（太阳系小旅行）与 `pkg-family/listen`（暗色陪听模式）作为显式沉浸场景保留深海夜空主题 `#0E182A` / `#203431`。其余所有页面统一使用温暖绘本纸感画布 `#FBF7EF`。

---

## 2. 三层设计令牌（Design Tokens）

令牌源文件位于 [`src/styles/variables.scss`](../src/styles/variables.scss)，并在 [`src/styles/global.scss`](../src/styles/global.scss) 的 `page, :root` 上暴露为同名 CSS Custom Properties，确保使用 `lang="scss"` 的页面与原生 CSS `scoped` 页面共享唯一视觉源。

### 2.1 画布与表面色（Surfaces）

| SCSS 变量 | CSS Custom Property | 色值 | 用途 |
| --- | --- | --- | --- |
| `$color-bg-canvas` (`$color-cream`) | `--bg-canvas` | `#FBF7EF` | 全站默认页面画布（与 `pages.json` 窗口底色一致） |
| `$color-bg-surface` (`$color-card`) | `--bg-surface` | `#FFFDF9` | 悬浮卡片、输入框、顶栏家居按钮、激活态分段滑块 |
| `$color-bg-subtle` | `--bg-subtle` | `#F2ECE1` | 分段控件底槽、次级标签底色、图片加载骨架基底 |
| `$color-sky-soft` | — | `#E5EFF0` | 绘本/车辆默认视觉底图容器 |
| `$parent-surface-muted` | — | `#F3F5F1` | 家长端表单底色、建议卡与非活跃统计圆点 |

### 2.2 文字与线条层级（Ink & Borders · WCAG AA+）

| SCSS 变量 | CSS Custom Property | 色值 | 用途 |
| --- | --- | --- | --- |
| `$color-ink` (`$color-primary-dark`, `$color-text`) | `--ink` | `#243B35` | 一级标题、英文主句、重要数字 |
| `$color-ink-secondary` (`$color-muted`) | `--ink-muted` | `#606F66` | 副标题、中文释义、卡片说明（纸底对比度 > 5.1:1） |
| `$color-ink-tertiary` | `--ink-tertiary` | `#849088` | 弱化页脚、箭头图标、未完成态辅助标记 |
| `$color-line` | `--line` | `rgba(36, 59, 53, 0.11)` | 卡片细边框、列表分割线、顶栏底线 |
| `$color-line-strong` | — | `rgba(36, 59, 53, 0.18)` | Ghost 按钮描边、聚焦/交互轮廓 |

### 2.3 品牌语义与反馈色（Brand & Semantic Actions）

| SCSS 变量 | CSS Custom Property | 色值 | 语义与用法 |
| --- | --- | --- | --- |
| `$color-brand` (`$color-primary`) | `--brand` | `#2F5D50` | **核心主行动**：主按钮、底部导航高亮、返回首页、激活滑块 |
| `$color-brand-strong` | `--brand-strong` | `#254B40` | 主行动深阶态 |
| `$color-brand-soft` | `--brand-soft` | `#E5EFE9` | 听原声提示卡、音频播放浮条、词卡标签、儿童端次级柔和底色 |
| `$color-voice` (`$color-coral`) | `--voice` | `#C2593F` | **语音与表达**：英文 Section Kicker、录音按钮、录音计时高亮 |
| `$color-voice-soft` | `--voice-soft` | `#FAEAE4` | 录音跟读按钮、点读图标圆钮底色 |
| `$color-reward` / `$color-warm` | `--reward` | `#C88A24` / `#D4952A` | **正向鼓励**：星星、印章、等级勋章、温暖引导按钮（Next/继续） |
| `$color-reward-soft` | `--reward-soft` | `#F7EBD2` | 星星口袋、故事卡底色、对话回答气泡 |
| `$color-success` / `$color-mint` | `--success` | `#4D8360` / `#6B9673` | 打卡完成、答对反馈、进度条填充 |
| `$color-success-soft` | `--success-soft` | `#E3EFE5` | 正确选项高亮底色、离线陪玩建议卡 |
| `$color-warning-soft` / `$color-warning-ink` | `--warning-soft` / `--warning-ink` | `#FFF0DA` / `#7D562A` | 本地存储重试横幅、音频错误提示、复习入口卡 |
| `$color-danger` / `$color-danger-soft` | `--danger` / `--danger-soft` | `#A63B32` / `#FCE8E5` | 删除故事、清除本地学习记录（仅用于家长高危操作） |

### 2.4 探索世界情绪辅色（World Mood Tints）

用于首页与主题地图卡片的柔和水彩分区，严禁将高饱和霓虹色用于大面积底色：

- **英语乐园（Learn）**：`$theme-learn-bg: #EBE5F3` / `$theme-learn-fg: #4D4267`
- **车车绘本（Book）**：`$theme-book-bg: #F6EAD9` / `$theme-book-fg: #735235`
- **世界地图（World）**：`$theme-world-bg: #DFEEF1` / `$theme-world-fg: #346370`
- **车标发现（Logo）**：`$theme-logo-bg: #E7EFDE` / `$theme-logo-fg: #49663B`
- **车车小故事（Town）**：`$theme-town-bg: #F6E6DF` / `$theme-town-fg: #8A533E`
- **太阳系入口（Space）**：`$theme-space-bg: #E7E6F2` / `$theme-space-fg: #564F74`

### 2.5 圆角与阴影（Radii & Elevation）

- **圆角阶梯**：`$radius-lg: 32rpx`（Hero 大卡） / `$radius-card: 28rpx`（标准 `.soft-card`） / `$radius-page: 24rpx`（分段底座） / `$radius-button: 22rpx`（`BigButton` 与行动按钮） / `$radius-small: 18rpx`（标签、内嵌子块） / `$radius-pill: 999rpx`（胶囊徽章）。
- **阴影**：`$shadow-soft: 0 8rpx 24rpx rgba(36, 59, 53, 0.06)`、`$shadow-button: 0 8rpx 20rpx rgba(47, 93, 80, 0.20)`。

---

## 3. 人机工效与无障碍规范（Ergonomics & Accessibility）

1. **最小触控热区**：
   - 所有儿童核心操作按钮（`BigButton` 默认 `lg`、`BottomNav` 导航项、首页活动卡、小搭档行动按钮）：**`min-height: 48px`（`$touch-child`）**。
   - 所有常规图标按钮、返回/首页按钮、筛选胶囊、重试按钮：**`min-height: 44px`（`$touch-min`）**。
2. **动态降级与无障碍**：
   - H5 端所有可点击控件提供高对比度 `:focus-visible` 焦点环（`3px solid $color-brand`）。
   - 全局支持 `@media (prefers-reduced-motion: reduce)`，自动关闭骨架屏扫光与位移动效。
3. **听觉优先反馈**：
   - 任何音频播放/报错通过全局 `<AudioFeedback />` 浮条呈现“准备中 / 播放中 / 听完 / 重试”明确状态；
   - 存储失败通过 `<StorageFeedback />` 就地提供一键重新保存。

---

## 4. 标准页面骨架与基础组件（Chrome & Components）

1. **页面基础壳**：
   - 根节点使用 `.page`（或带底部导航的一级页面 `.page.screen-with-nav`），家长管理页附加 `.page--parent`。
   - 二级功能页顶部统一放置 `<PageTopbar section="栏目副标题" />` 与 `<StorageFeedback />`（或内置 `<StorageFeedback />` 的 `<AudioFeedback />`）。
   - 非暗黑主题路由在 `src/pages.json` 中的 `backgroundColor` 与 `navigationBarBackgroundColor` 必须统一为 `#FBF7EF`。
2. **核心组件规范**：
   - **`BigButton`**：提供 `primary`（松绿主行动）、`warm`（琥珀下一题/正向激励）、`voice`（珊瑚录音/发声）、`secondary`（浅松绿次要行动）、`ghost`（纸白描边）、`danger`（朱红删除/清除）六种语义，支持 `size="lg" | "md"`。
   - **`CachedImage`**：加载态内置温暖纸感渐变扫光骨架屏（`.cached-image__skeleton`），失败态提供 `44px`「重试 ↻」按钮。
   - **`ReadAlongLink`**：左右分工明确——「▶ 听原声」采用 `$color-brand-soft`，「● 录音跟读」采用 `$color-voice-soft`。
   - **`BottomNav`**：固定底部 4 栏安全区适配，选中态采用 `$color-brand` + `$color-brand-soft`。
   - **全局辅助类**：`.segmented-tabs` / `.segmented-tabs__tab` 与 `.filter-chip` / `.filter-chip--active` 供新页面直接复用。

---

## 5. 响应式断点规范（Breakpoints）

- **`<= 350px`（超窄小屏手机）**：收窄装饰图标尺寸与卡片内边距，隐藏次级右侧箭头，确保主标题与主按钮不折行挤压。
- **`375px – 430px`（标准手机基线）**：双栏探索卡片（`grid-template-columns: repeat(2, minmax(0, 1fr))`）、单栏绘本横卡。
- **`>= 680px`（iPad / 折叠屏展平态）**：容器保持 `max-width: 820px` 居中阅读线，增大外边距至 `36rpx 40rpx`；首页世界网格、英语乐园主题、车辆网格、单词本自动扩展为 **3 栏**，绘本馆扩展为 **2 栏**。
