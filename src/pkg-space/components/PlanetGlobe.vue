<template>
  <button class="globe" role="button" hover-class="none" :aria-label="'让' + body.nameCn + '自转一圈'" @tap="$emit('spin')">
    <view v-if="!painted" :key="body.id + '-' + turn" class="globe-fallback" :class="{ 'globe-fallback--spin': active && turn > 0 }">
      <PlanetArt :body="body" :turn="active ? turn : 0" />
    </view>
    <!-- #ifdef MP-WEIXIN -->
    <canvas id="planet-surface" type="webgl" class="globe-canvas" :class="{ 'globe-canvas--ready': painted }" @tap.stop="$emit('spin')" />
    <!-- #endif -->
    <!-- #ifdef H5 -->
    <view ref="webHost" class="globe-canvas" :class="{ 'globe-canvas--ready': painted }" />
    <!-- #endif -->
  </button>
</template>
<script setup lang="ts">
import { getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { SpaceBody } from "@/mock/solarSystem";
import PlanetArt from "./PlanetArt.vue";
import { createPlanetRenderer, type GlobeCanvas } from "./planetRenderer";

defineOptions({ options: { virtualHost: true } });
const props = defineProps<{ body: SpaceBody; turn: number; active: boolean }>();
defineEmits<{ spin: [] }>();
const instance = getCurrentInstance();
const webHost = ref<{ $el?: HTMLElement }>();
const painted = ref(false);
let renderer: ReturnType<typeof createPlanetRenderer>;
let canvas: GlobeCanvas | undefined;
let pendingSpin = props.turn > 0, version = 0, disposed = false;
let resizeObserver: ResizeObserver | undefined;

function sizeCanvas(node: GlobeCanvas, width: number) {
  const size = Math.max(1, Math.round(width * Math.min(2, uni.getSystemInfoSync().pixelRatio || 1)));
  if (node.width === size && node.height === size) return;
  node.width = node.height = size;
  if (painted.value) renderer?.draw();
}

function loadSurface() {
  const token = ++version;
  painted.value = false;
  renderer?.stop();
  if (!canvas || !renderer) return;
  let image: HTMLImageElement;
  // #ifdef H5
  image = new Image();
  // #endif
  // #ifdef MP-WEIXIN
  if (!canvas.createImage) return;
  image = canvas.createImage();
  // #endif
  image!.onload = () => {
    if (token !== version || !renderer) return;
    try {
      renderer.setSurface(image, props.body.id, props.body.color);
      painted.value = true;
      if (pendingSpin && props.active) renderer.spin();
      pendingSpin = false;
    } catch { painted.value = false; }
  };
  image!.src = props.body.image;
}

function init(node: GlobeCanvas, width: number) {
  if (disposed || width <= 0) return;
  canvas = node;
  try {
    sizeCanvas(node, width);
    renderer = createPlanetRenderer(node);
    loadSurface();
  } catch { painted.value = false; }
}
onMounted(async () => {
  await nextTick();
  if (disposed) return;
  // #ifdef MP-WEIXIN
  uni.createSelectorQuery().in(instance?.proxy).select("#planet-surface").fields({ node: true, size: true }, result => {
    const field = result as { node?: GlobeCanvas; width?: number } | null;
    if (field?.node && field.width) init(field.node, field.width);
  }).exec();
  // #endif
  // #ifdef H5
  const host = webHost.value?.$el;
  if (host) {
    const node = document.createElement("canvas") as GlobeCanvas;
    node.style.cssText = "display:block;width:100%;height:100%";
    node.requestAnimationFrame = window.requestAnimationFrame.bind(window);
    node.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
    host.appendChild(node);
    init(node, host.clientWidth);
    node.addEventListener("webglcontextlost", () => { renderer?.stop(); painted.value = false; });
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => sizeCanvas(node, host.clientWidth));
      resizeObserver.observe(host);
    }
  }
  // #endif
});
watch(() => [props.body.id, props.turn] as const, ([id, turn], [oldId, oldTurn]) => {
  pendingSpin = props.active && turn !== oldTurn;
  if (id !== oldId) loadSurface();
  else if (painted.value && pendingSpin) { renderer?.spin(); pendingSpin = false; }
});
watch(() => props.active, active => {
  if (!active) { renderer?.stop(); pendingSpin = false; }
  else if (painted.value) renderer?.draw();
});
onBeforeUnmount(() => {
  disposed = true;
  version++;
  resizeObserver?.disconnect();
  renderer?.dispose();
});
</script>
<style scoped>
.globe { display: block; position: relative; width: 100%; height: 100%; overflow: visible; border-radius: 50%; background: transparent; }
.globe:active { opacity: 1; }
.globe-canvas, .globe-fallback { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
.globe-canvas { opacity: 0; pointer-events: none; }
.globe-canvas--ready { opacity: 1; }
.globe-fallback--spin { animation: globe-approach 1.9s ease-in-out; }
@keyframes globe-approach {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.065); }
}
</style>
