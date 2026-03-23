<script setup lang="ts">
import type { GameSummary } from "@cashflow/core/db";
// import { useMediaQuery } from '@vueuse/core'
import { storeToRefs } from "pinia";
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useMonitor } from "@/composables/useMonitor";
import { useGameStore } from "@/stores/game.store";
import OrientationModal from "../common/OrientationModal.vue";
import GameCard from "./GameCard.vue";

const router = useRouter();
const route = useRoute();

const IMAGE_BASE_URL = "https://images.cashflowcasino.com";

function getGameImageUrl(game: GameSummary): string {
  if (game.developer === "redtiger") {
    return `${IMAGE_BASE_URL}/redtiger/${game.name.toLowerCase()}.avif`;
  } else {
    return `${IMAGE_BASE_URL}/${game.name}.webp`;
  }
}

// const modalsStore = useModalsStore();

const SCROLL_DISTANCES = {
  VERY_SMALL: { width: 360, cards: 2, cardWidth: 140, gap: 10 },
  SMALL: { width: 480, cards: 2, cardWidth: 160, gap: 12 },
  MOBILE: { width: 768, cards: 2, cardWidth: 180, gap: 12 },
  DEFAULT: { scrollDistance: 200 },
};

const SHOULD_CENTER_CARDS = false; // Flag for testing purposes: toggles centering of first/last cards

const gameStore = useGameStore();
const { allGames, gameFilterText } = storeToRefs(gameStore);
const { isMobile } = useMonitor();
// const isPortrait = useMediaQuery('(orientation: portrait)')

const showOrientationModal = ref(false);
const pendingGame = ref<GameSummary | null>(null);

const games = ref<GameSummary[]>([]);
const carousel = ref<HTMLElement | null>(null);
const scrollbarTrack = ref<HTMLElement | null>(null);
const thumbWidth = ref("20%");
const thumbLeft = ref("0%");
const isDraggingThumb = ref(false);
const isLoading = ref(false);
const thumbStartX = ref(0);
const thumbStartLeft = ref(0);
const isScrollable = ref(false);
let dragRafId: number | null = null;

const isDragging = ref(false);
const startX = ref(0);
const scrollLeftStart = ref(0);

watch(
  () => route.path,
  (newPath, oldPath) => {
    if (oldPath && oldPath.startsWith("/game/enter") && !newPath.startsWith("/game/enter")) {
      isLoading.value = false;
    }
  },
);

function getScrollDistance(): number {
  const screenWidth = window.innerWidth;

  if (screenWidth <= SCROLL_DISTANCES.VERY_SMALL.width) {
    const { cards, cardWidth, gap } = SCROLL_DISTANCES.VERY_SMALL;
    return cards * cardWidth + gap + gap;
  } else if (screenWidth <= SCROLL_DISTANCES.SMALL.width) {
    const { cards, cardWidth, gap } = SCROLL_DISTANCES.SMALL;
    return cards * cardWidth + gap + gap;
  } else if (screenWidth <= SCROLL_DISTANCES.MOBILE.width) {
    const { cards, cardWidth, gap } = SCROLL_DISTANCES.MOBILE;
    return cards * cardWidth + gap + gap;
  } else {
    return SCROLL_DISTANCES.DEFAULT.scrollDistance;
  }
}

function scrollLeft(distance?: number): void {
  if (carousel.value) {
    const scrollDistance = distance || getScrollDistance();
    carousel.value.scrollBy({
      left: -scrollDistance,
      behavior: "smooth",
    });
  }
}

function scrollRight(distance?: number): void {
  if (carousel.value) {
    const scrollDistance = distance || getScrollDistance();
    carousel.value.scrollBy({
      left: scrollDistance,
      behavior: "smooth",
    });
  }
}

function handleMouseDown(e: MouseEvent): void {
  if (!carousel.value) return;

  isDragging.value = true;
  startX.value = e.pageX - carousel.value.offsetLeft;
  scrollLeftStart.value = carousel.value.scrollLeft;

  // UI updates
  carousel.value.style.cursor = "grabbing";
  carousel.value.style.userSelect = "none";

  // FIX: Disable snap and smooth behavior during drag to prevent "fighting"
  carousel.value.style.scrollSnapType = "none";
  carousel.value.style.scrollBehavior = "auto";
}

function handleTouchStart(e: TouchEvent): void {
  if (!carousel.value) return;

  isDragging.value = true;
  startX.value = e.touches[0]!.pageX - carousel.value.offsetLeft;
  scrollLeftStart.value = carousel.value.scrollLeft;

  // Disable snap and smooth behavior during drag
  carousel.value.style.scrollSnapType = "none";
  carousel.value.style.scrollBehavior = "auto";
}

function handleTouchMove(e: TouchEvent): void {
  if (!isDragging.value || !carousel.value) return;

  const x = e.touches[0]!.pageX - carousel.value.offsetLeft;
  const walk = (x - startX.value) * 1.5;
  carousel.value.scrollLeft = scrollLeftStart.value - walk;
}

function handleTouchEnd(): void {
  handleMouseUp();
}

function handleMouseUp(): void {
  if (!carousel.value) return;

  isDragging.value = false;
  carousel.value.style.cursor = "grab";
  carousel.value.style.userSelect = "";

  // FIX: Re-enable snap and smooth behavior to create the "glide" effect
  carousel.value.style.scrollBehavior = "smooth";
  carousel.value.style.scrollSnapType = "x mandatory";
}

function handleMouseLeave(): void {
  if (!carousel.value) return;

  // Apply same cleanup as MouseUp to prevent getting stuck in "no snap" mode
  if (isDragging.value) {
    isDragging.value = false;
    carousel.value.style.cursor = "grab";
    carousel.value.style.userSelect = "";
    carousel.value.style.scrollBehavior = "smooth";
    carousel.value.style.scrollSnapType = "x mandatory";
  }
}

function handleMouseMove(e: MouseEvent): void {
  if (!isDragging.value || !carousel.value) return;

  e.preventDefault();
  const x = e.pageX - carousel.value.offsetLeft;
  const walk = (x - startX.value) * 1.5;
  carousel.value.scrollLeft = scrollLeftStart.value - walk;
}

function updateScrollbar() {
  if (!carousel.value || !scrollbarTrack.value) return;

  const { scrollLeft, scrollWidth, clientWidth } = carousel.value;
  isScrollable.value = scrollWidth > clientWidth;

  if (!isScrollable.value) {
    thumbWidth.value = "0px";
    thumbLeft.value = "0px";
    return;
  }

  const trackWidth = scrollbarTrack.value.clientWidth;
  const minThumbWidth = 40;
  const coverage = clientWidth / scrollWidth;
  let calculatedThumbWidth = coverage * trackWidth;

  if (calculatedThumbWidth < minThumbWidth) calculatedThumbWidth = minThumbWidth;

  thumbWidth.value = `${calculatedThumbWidth}px`;

  if (!isDraggingThumb.value) {
    const maxScroll = scrollWidth - clientWidth;
    const maxThumbLeft = trackWidth - calculatedThumbWidth;
    const scrollRatio = maxScroll > 0 ? scrollLeft / maxScroll : 0;
    const left = scrollRatio * maxThumbLeft;
    thumbLeft.value = `${left}px`;
  }
}
function handleThumbMouseDown(e: MouseEvent) {
  isDraggingThumb.value = true;
  thumbStartX.value = e.clientX;
  thumbStartLeft.value = parseFloat(thumbLeft.value) || 0;

  // FIX: Disable snap on the carousel while manipulating the scrollbar
  if (carousel.value) {
    carousel.value.style.scrollSnapType = "none";
    carousel.value.style.scrollBehavior = "auto";
  }

  document.addEventListener("mousemove", handleThumbMouseMoveGlobal);
  document.addEventListener("mouseup", handleThumbMouseUpGlobal);
  e.preventDefault();
  e.stopPropagation();
}

function handleThumbMouseUpGlobal() {
  if (dragRafId) {
    cancelAnimationFrame(dragRafId);
    dragRafId = null;
  }

  document.removeEventListener("mousemove", handleThumbMouseMoveGlobal);
  document.removeEventListener("mouseup", handleThumbMouseUpGlobal);

  // FIX: Restore snap and smooth behavior
  if (carousel.value) {
    carousel.value.style.scrollBehavior = "smooth";
    carousel.value.style.scrollSnapType = "x mandatory";
  }

  setTimeout(() => {
    isDraggingThumb.value = false;
    updateScrollbar();
  }, 100);
}
function handleThumbMouseMoveGlobal(e: MouseEvent) {
  if (!isDraggingThumb.value || !carousel.value || !scrollbarTrack.value) return;

  if (dragRafId) cancelAnimationFrame(dragRafId);

  dragRafId = requestAnimationFrame(() => {
    const deltaX = e.clientX - thumbStartX.value;
    const trackWidth = scrollbarTrack.value!.clientWidth;
    const tWidth = parseFloat(thumbWidth.value);

    let newLeft = thumbStartLeft.value + deltaX;
    const maxThumbLeft = trackWidth - tWidth;

    if (newLeft < 0) newLeft = 0;
    if (newLeft > maxThumbLeft) newLeft = maxThumbLeft;

    thumbLeft.value = `${newLeft}px`;

    const ratio = newLeft / maxThumbLeft;
    const { scrollWidth, clientWidth } = carousel.value!;
    const maxScroll = scrollWidth - clientWidth;

    if (maxScroll > 0) {
      carousel.value!.scrollTo({
        left: ratio * maxScroll,
        behavior: "auto",
      });
    }
  });
}

function handleTrackClick(e: MouseEvent) {
  if (!carousel.value || !scrollbarTrack.value) return;
  if ((e.target as HTMLElement).closest(".scrollbar-thumb")) return;

  const trackRect = scrollbarTrack.value.getBoundingClientRect();
  const clickX = e.clientX - trackRect.left;
  const tWidth = parseFloat(thumbWidth.value);

  let newLeft = clickX - tWidth / 2;
  const trackWidth = scrollbarTrack.value.clientWidth;
  const maxThumbLeft = trackWidth - tWidth;

  if (newLeft < 0) newLeft = 0;
  if (newLeft > maxThumbLeft) newLeft = maxThumbLeft;

  const ratio = newLeft / maxThumbLeft;
  const { scrollWidth, clientWidth } = carousel.value;
  const maxScroll = scrollWidth - clientWidth;

  if (maxScroll > 0) {
    carousel.value.scrollBy({
      left: ratio * maxScroll - carousel.value.scrollLeft,
      behavior: "smooth",
    });
  }
}

watch(
  [allGames, gameFilterText],
  () => {
    let filtered = allGames.value;
    if (gameFilterText.value && gameFilterText.value !== "") {
      filtered = allGames.value.filter(
        (game) => game.category?.toLowerCase() === gameFilterText.value.toLowerCase(),
      );
    }
    games.value = filtered;
    nextTick(() => {
      updateScrollbar();
    });
  },
  { deep: true },
);

onMounted(() => {
  let filtered = gameStore.allGames;
  if (gameStore.gameFilterText && gameStore.gameFilterText !== "") {
    filtered = gameStore.allGames.filter(
      (game) => game.category?.toLowerCase() === gameStore.gameFilterText.toLowerCase(),
    );
  }
  games.value = filtered;

  nextTick(() => {
    if (carousel.value) {
      carousel.value.addEventListener("mousedown", handleMouseDown);
      carousel.value.addEventListener("mouseleave", handleMouseLeave);
      carousel.value.addEventListener("mouseup", handleMouseUp);
      carousel.value.addEventListener("mousemove", handleMouseMove);
      carousel.value.addEventListener("touchstart", handleTouchStart, {
        passive: false,
      });
      carousel.value.addEventListener("touchmove", handleTouchMove, {
        passive: false,
      });
      carousel.value.addEventListener("touchend", handleTouchEnd);
      carousel.value.addEventListener("touchcancel", handleTouchEnd);

      carousel.value.style.cursor = "grab";
      carousel.value.addEventListener("scroll", updateScrollbar);
      window.addEventListener("resize", updateScrollbar);
      updateScrollbar();
    }
  });
});

onBeforeUnmount(() => {
  if (carousel.value) {
    carousel.value.removeEventListener("mousedown", handleMouseDown);
    carousel.value.removeEventListener("mouseleave", handleMouseLeave);
    carousel.value.removeEventListener("mouseup", handleMouseUp);
    carousel.value.removeEventListener("mousemove", handleMouseMove);
    carousel.value.removeEventListener("touchstart", handleTouchStart);
    carousel.value.removeEventListener("touchmove", handleTouchMove);
    carousel.value.removeEventListener("touchend", handleTouchEnd);
    carousel.value.removeEventListener("touchcancel", handleTouchEnd);

    carousel.value.removeEventListener("scroll", updateScrollbar);
  }
  window.removeEventListener("resize", updateScrollbar);
  document.removeEventListener("mousemove", handleThumbMouseMoveGlobal);
  document.removeEventListener("mouseup", handleThumbMouseUpGlobal);
});

defineExpose({
  scrollLeft,
  scrollRight,
});
const handleScrollLeft = () => {
  scrollLeft();
};

const handleScrollRight = () => {
  scrollRight();
};

function navigateToGame(game: GameSummary) {
  router.push({
    path: `/game/enter/${game.developer}/${game.name}/${game.version}`,
  });
}

function handleGameClickStart(_game: GameSummary) {
  isLoading.value = true;
}

function handleGameClick(game: GameSummary) {
  isLoading.value = true;
  if (game.isPortrait !== true && isMobile.value) {
    pendingGame.value = game;
    showOrientationModal.value = true;
    return;
  }
  if (!gameStore.isGameLoading) {
    gameStore.setIsPortrait(game.isPortrait ?? true);
    navigateToGame(game);
  }
}

function handleOrientationRotated() {
  showOrientationModal.value = false;
  if (pendingGame.value) {
    navigateToGame(pendingGame.value);
    pendingGame.value = null;
  }
}
</script>

<template>
  <div
    class="carousel-container bungee align-start relative flex flex-col items-start justify-start"
    :class="isMobile ? '' : ' '"
  >
    <div
      ref="carousel"
      class="carousel-scroll-area overflow-x-auto max-w-[100vw]"
      :class="{ 'centered-flow': SHOULD_CENTER_CARDS }"
    >
      <div class="carousel-track" :class="{ 'centered-track': SHOULD_CENTER_CARDS }">
        <GameCard
          v-for="(game, index) in games"
          :key="`${game.name}-${index}`"
          class="carousel-game-card"
          :rtp="index % 10 === 0 ? 'hot' : index % 10 === 1 ? 'cold' : 'standard'"
          :jackpot-group="game.jackpotGroupType === 'mega' ? 'mega' : null"
          :game="game"
          :jackpotValue="12345"
          :volatility="[1, 2, 3, 3, 3, 3, 4, 5][index % 8]"
          footer-text="MIN BET 0.10"
          @game-click="handleGameClick"
          @game-click-start="handleGameClickStart"
        >
          <div
            class="game-image-slot"
            :style="{
              backgroundImage: `url(${getGameImageUrl(game)})`,
              backgroundSize: '100% 100%',
            }"
          ></div>
        </GameCard>
      </div>
    </div>

    <!-- <div
      v-if="!isMobile"
      class="custom-scrollbar-container  bottom-0 left-1/2 transform -translate-x-1/2 w-4/5 max-w-[400px]"
      :class="{ 'opacity-0': !isScrollable }"
      @click.stop
    > -->
    <div
      v-if="!isMobile"
      v-show="!isLoading && !gameStore.isGameLoading"
      class="custom-scrollbar-container m-auto flex w-4/5 max-w-[400px] pt-6 self-center"
      :class="{ 'opacity-0': !isScrollable }"
      @click.stop
    >
      <div ref="scrollbarTrack" class="scrollbar-track" @click="handleTrackClick"></div>
      <div
        v-if="isScrollable"
        class="scrollbar-thumb"
        :style="{
          width: thumbWidth,
          transform: `translateX(${thumbLeft})`,
          cursor: isDraggingThumb ? 'grabbing' : 'grab',
          transition: isDraggingThumb ? 'none' : 'transform 0.1s linear',
        }"
        @mousedown="handleThumbMouseDown"
      ></div>
    </div>
    <FilterBar
      v-show="!isLoading && !gameStore.isGameLoading"
      @scroll-left="handleScrollLeft"
      @scroll-right="handleScrollRight"
    />
    <OrientationModal :show="showOrientationModal" @rotated="handleOrientationRotated" />
  </div>
</template>

<style scoped>
.custom-scrollbar-container {
  height: 12px;
  z-index: 50;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.scrollbar-track {
  width: 100%;
  height: 15px;
  position: relative;
  top: 50%;
  transform: translateY(-50%);
  border: white;
  border-width: 2px;
  border-style: solid;
  border-radius: 10px;
  background: rgba(82, 7, 77, 0.623);
}

.scrollbar-thumb {
  position: absolute;
  top: 50%;
  height: 24px;
  margin-top: -8px;
  z-index: 100;
  background-image: url("/images/common/scroll_thumb.webp");
  background-size: 100% 100%;
  background-repeat: no-repeat;
  touch-action: none;
}

.carousel-container {
  height: 100%;
  width: 100%;
  max-width: 100%;
  margin: -20px 0 0 0;
  padding-top: 0px;
}

@media (min-width: 768px) {
  .carousel-container {
    margin-top: 0;
    padding-bottom: 25px;
  }
}

@media (min-width: 1280px) {
  .carousel-container {
    max-width: 1400px;
  }
}

.carousel-scroll-area {
  display: flex;
  overflow-x: auto;
  overflow-y: hidden;
  /* height: 60vh; */
  width: 100%;
  /* max-height: 360px; */

  /* scrollbar-width: none;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  touch-action: none;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain; */
  justify-content: flex-start;
  position: relative;
  z-index: 10;

  &::-webkit-scrollbar {
    display: none;
    height: 0;
  }
}

.centered-flow {
  scroll-padding-inline: calc(50% - 110px);
}

.carousel-track {
  display: flex;
  gap: 20px;
  height: 100%;
  box-sizing: border-box;
  width: max-content;
  padding: 0 10px;
}

.carousel-game-card {
  width: 260px;
  max-height: 320px;
  margin-top: 3.5rem;
  flex-shrink: 0;
  scroll-snap-align: start;
}

.game-image-slot {
  width: 100%;
  height: 250px;
  border-style: solid;
  border-width: 1px;
  border-color: #fff;
  border-radius: 12px;
  background-position: center;
  background-repeat: no-repeat;
}

.centered-track {
  padding: 0 calc(50% - 110px) !important;
}
</style>
