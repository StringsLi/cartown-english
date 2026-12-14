import { onShareAppMessage, onShareTimeline, onShow, onHide, onUnload } from "@dcloudio/uni-app";

import { onBeforeUnmount, onDeactivated } from "vue";
import { stopAudio } from "@/services/audioService";

type ShareQueryValue = string | number | boolean | null | undefined;

interface RuntimePage {
  route?: string;
  options?: Record<string, ShareQueryValue>;
}

interface PageShareOptions {
  path?: () => string;
  title?: string | (() => string);
}

const HOME_ROUTE = "pages/index/index";

const pageShareTitles: Record<string, string> = {
  "pkg-speaking/record/index": "跟我读一句，一起练习自然表达",
  "pkg-music/index/index": "小小节奏儿歌，和孩子一起念、一起动",
  "pkg-space/index/index": "太阳系小旅行，一起认识太阳和八大行星",
  "pkg-space/body/index": "听一听，认识我们的太空邻居",
  "pkg-space/quiz/index": "听英语找行星，一起收集太空印章",
  [HOME_ROUTE]: "车车英语乐园，开启今天的亲子探索",
  "pages/books/index": "精选趣味绘本，陪孩子边听边探索",
  "pages/vehicles/index": "一起认识有趣的交通工具",
  "pkg-cars/car-learn/index": "听一听，认识生活中的车辆",
  "pkg-cars/car-logos/index": "挑战认识 50 个常见汽车品牌",
  "pkg-cars/car-colors/index": "听颜色，找到正确的小汽车",
  "pkg-cars/car-count/index": "数一数，看看有几辆小汽车",
  "pkg-cars/car-traffic/index": "红灯停绿灯行，一起认识交通规则",
  "pkg-cars/car-stories/index": "有趣的小汽车故事等你来听",
  "pkg-cars/car-garage/index": "来看看我的小汽车收藏",
  "pkg-learning/car-logos/index": "挑战认识 50 个常见汽车品牌",
  "pkg-learning/car-colors/index": "听颜色，找到正确的小汽车",
  "pkg-learning/car-count/index": "数一数，看看有几辆小汽车",
  "pkg-learning/car-traffic/index": "红灯停绿灯行，一起认识交通规则",
  "pkg-learning/car-stories/index": "有趣的小汽车故事等你来听",
  "pkg-learning/car-garage/index": "来看看我的小汽车收藏",
  "pkg-learning/playground/index": "八个英语主题，和孩子听一听、找一找",
  "pkg-learning/playground-game/index": "一起玩小小英语主题游戏",
  "pkg-adventure/index/index": "车车英语小冒险，开车送水果、一起演英语",
  "pkg-adventure/delivery/index": "送货小司机，听英语完成一趟水果快递",
  "pkg-adventure/roleplay/index": "亲子小剧场，你一句、我一句，演出英语小故事",
  "pkg-world/world/index": "跟着车车一起探索世界",
  "pkg-reading/recordings/index": "孩子的录音小册，留住开口成长的小纪念",
  "pkg-reading/book-detail/index": "亲子绘本时间，一起听故事",
  "pkg-reading/reader/index": "这本绘本真有趣，一起听一听",
  "pkg-reading/point-read/index": "点一点图片，发现更多英语声音",
  "pkg-reading/repeat/index": "跟我读一句，一起练习自然表达",
  "pkg-reading/game/index": "来玩一个轻松的英语小游戏",
  "pkg-family/listen/index": "英文跟听练习，对照双语原文一起听英语",
  "pkg-family/routines/index": "生活里的英语，刷牙穿衣边玩边说",
  "pkg-speech/index/index": "小小演说家，每天一分钟自信表达",
  "pkg-voice/index/index": "英文演说小书架，先听示范再轻声说",
  "pkg-buddy/index/index": "英语小搭档，和哔哔聊一聊、猜单词",
  "pkg-buddy/story-recorder/index": "故事录音机，录下孩子自己的成长小故事",
  "pkg-user/parent/index": "车车英语乐园，记录孩子的每次进步",
  "pkg-user/profile/index": "车车英语乐园，陪孩子快乐探索",
  "pkg-user/wordbook/index": "我的单词本，收藏、点读与温故知新",
  "pkg-phrases/index/index": "车车英语乐园，日常短语与词卡示范发音"
};

export const PAGE_SHARE_TITLES: Readonly<Record<string, string>> = pageShareTitles;

function getCurrentPage(): RuntimePage {
  const pages = getCurrentPages() as unknown as RuntimePage[];
  return pages[pages.length - 1] ?? {};
}

function buildQuery(options: RuntimePage["options"] = {}): string {
  return Object.entries(options)
    .filter(([key, value]) => !key.startsWith("__") && value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");
}

function resolveTitle(options: PageShareOptions): string {
  if (typeof options.title === "function") {
    return options.title();
  }

  if (options.title) {
    return options.title;
  }

  const page = getCurrentPage();
  return pageShareTitles[page.route ?? HOME_ROUTE] ?? pageShareTitles[HOME_ROUTE];
}

export function usePageShare(options: PageShareOptions = {}) {
  onBeforeUnmount(stopAudio);
  onDeactivated(stopAudio);
  onHide(stopAudio);
  onUnload(stopAudio);
  onShow(() => {
    // #ifdef MP-WEIXIN
    uni.showShareMenu({
      withShareTicket: true,
      menus: options.path ? ["shareAppMessage"] : ["shareAppMessage", "shareTimeline"]
    });
    if (options.path) uni.hideShareMenu({ hideShareItems: ["shareTimeline"], menus: ["shareTimeline"] });
    // #endif
  });

  onShareAppMessage(() => {
    const page = getCurrentPage();
    const route = page.route ?? HOME_ROUTE;
    const query = buildQuery(page.options);

    return {
      title: resolveTitle(options),
      path: options.path ? options.path() : `/${route}${query ? `?${query}` : ""}`
    };
  });

  onShareTimeline(() => {
    const page = getCurrentPage();

    return {
      title: resolveTitle(options),
      query: buildQuery(page.options)
    };
  });
}
