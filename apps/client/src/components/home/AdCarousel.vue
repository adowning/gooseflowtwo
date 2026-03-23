<script setup lang="ts">
import { useWindowSize } from "@vueuse/core";
import Autoplay from "embla-carousel-autoplay";
import emblaCarouselVue from "embla-carousel-vue";
import { onMounted } from "vue";
import { useMonitor } from "@/composables/useMonitor";

const [emblaRef, emblaApi] = emblaCarouselVue({ loop: false }, [Autoplay()]);
void emblaRef;
void emblaApi;

const TWEEN_FACTOR_BASE = 0.52;
let tweenFactor = 0;
let tweenNodes: HTMLElement[] = [];
const { height } = useWindowSize();
const numberWithinRange = (number: number, min: number, max: number) =>
  Math.min(Math.max(number, min), max);
const { isMobile } = useMonitor();

function setTweenNodes(api: any) {
  if (api) {
    tweenNodes = api.slideNodes().map((slideNode: any) => {
      return slideNode;
    });
  }
}

function setTweenFactor(api: any) {
  if (api) {
    tweenFactor = TWEEN_FACTOR_BASE * api.scrollSnapList().length;
  }
}

function tweenScale(api: any, eventName?: string) {
  if (api) {
    const engine = api.internalEngine();
    const scrollProgress = api.scrollProgress();
    const slidesInView = api.slidesInView();
    const isScrollEvent = eventName === "scroll";
    api.scrollSnapList().forEach((scrollSnap: number, snapIndex: number) => {
      let diffToTarget = scrollSnap - scrollProgress;
      const slidesInSnap = engine.slideRegistry[snapIndex];

      slidesInSnap.forEach((slideIndex: number) => {
        if (isScrollEvent && !slidesInView.includes(slideIndex)) return;

        if (engine.options.loop) {
          engine.slideLooper.loopPoints.forEach((loopItem: any) => {
            const target = loopItem.target();

            if (slideIndex === loopItem.index && target !== 0) {
              const sign = Math.sign(target);

              if (sign === -1) {
                diffToTarget = scrollSnap - (1 + scrollProgress);
              }
              if (sign === 1) {
                diffToTarget = scrollSnap + (1 - scrollProgress);
              }
            }
          });
        }
        const tweenValue = 1 - Math.abs(diffToTarget * tweenFactor);
        const scale = numberWithinRange(tweenValue, 0, 1).toString();
        const tweenNode = tweenNodes[slideIndex];
        if (tweenNode) {
          tweenNode.style.transform = `scale(${scale})`;
        }
      });
    });
  }
}

function setupTweenScale(api: any) {
  if (api.value) {
    setTweenNodes(api.value);
    setTweenFactor(api.value);
    tweenScale(api.value);

    api.value
      .on("reInit", setTweenNodes)
      .on("reInit", setTweenFactor)
      .on("reInit", tweenScale)
      .on("scroll", tweenScale)
      .on("slideFocus", tweenScale);

    return () => {
      tweenNodes.forEach((slide) => slide.removeAttribute("style"));
    };
  }
}

onMounted(() => {
  setupTweenScale(emblaApi);
});
</script>

<template>
  <div
    style="
      width: 100%;
      max-width: 432px;
      height: 13vh;
      max-height: 112px;
      margin: 0 auto;
      padding-top: 20px;
    "
    class="justify-center items-center flex grow-1"
    :class="isMobile ? '' : 'pt-[10vh]'"
  >
    <div v-if="isMobile" class="h-[2.75vh] flex grow-1" />
    <div v-if="height > 700" id="AdCarousel" class="adcarousel max-w-[700px]">
      <div ref="emblaRef" class="embla">
        <div
          class="embla__container justify-center items-center flex h-[100%] m-auto max-w-[500px]"
        >
          <div class="embla__slide">
            <img src="/images/ads/dailyrewards.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/cashback.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/depositrefund.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/cashflowwheel2.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/dailyrewards.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/cashback.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/depositrefund.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/cashflowwheel2.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/dailyrewards.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/cashback.png" style="height: 100%" />
          </div>
          <div class="embla__slide">
            <img src="/images/ads/depositrefund.png" style="height: 100%" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.adcarousel {
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  background-image: url("/images/ads/promo-dock.webp");
  background-size: 90% 50%;
  background-repeat: no-repeat;
  background-position-x: center;
  background-position-y: 65px;
  overflow: hidden;
}

.embla {
  overflow: hidden;
  height: 100%;
  align-items: start;
  justify-content: center;
  width: 100%;
  margin: auto;
}

.embla__container {
  display: flex;
  width: 100%;
  align-items: start;
  justify-content: center;
}

.embla__slide {
  flex: 0 0 100%;
  min-width: 0;
  padding-bottom: 45px;
  padding-left: 26px;
  padding-right: 26px;
}
</style>
