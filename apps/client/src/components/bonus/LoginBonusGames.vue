<template>
  <div
    class="fixed inset-0 z-[100] bg-black/95 backdrop-blur-lg flex flex-col items-center justify-center p-2 sm:p-4 font-sans select-none overflow-y-auto overflow-x-hidden"
  >
    <CashflowContainer class="w-full max-w-[95vw] sm:max-w-[500px]" :title="containerTitle">
      <div class="flex flex-col items-center justify-center w-full py-1">
        <!-- Loading State -->
        <div
          v-if="bonusStore.isPlayerLoading && !bonusStore.streakStatus"
          class="flex flex-col items-center justify-center h-64"
        >
          <span class="material-symbols-outlined text-4xl text-cyan-400 animate-spin mb-3"
            >autorenew</span
          >
          <p class="text-sm font-bold uppercase tracking-widest text-white/70">Loading Bonus...</p>
        </div>

        <!-- Cannot Spin State -->
        <div
          v-else-if="
            bonusStore.streakStatus && !bonusStore.streakStatus.canSpin && !bonusStore.spinResult
          "
          class="flex flex-col items-center justify-center h-64 gap-4"
        >
          <p class="text-2xl font-bold text-white/70">Come Back Tomorrow!</p>
          <p v-if="countdownText" class="text-lg text-cyan-400 font-mono">{{ countdownText }}</p>
          <p class="text-sm text-white/40">You've already claimed today's bonus.</p>
        </div>

        <!-- Error State -->
        <div
          v-else-if="bonusStore.playerError"
          class="flex flex-col items-center justify-center h-64 gap-4"
        >
          <p class="text-lg text-red-400 font-bold">{{ bonusStore.playerError }}</p>
          <button
            @click="bonusStore.fetchPlayerData()"
            class="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold text-white transition-colors"
          >
            Retry
          </button>
        </div>

        <!-- Game Area -->
        <template v-else>
          <div
            class="relative w-full max-w-[280px] sm:max-w-[320px] aspect-square rounded-2xl overflow-hidden flex items-center justify-center bg-gray-900/50"
          >
            <!-- Spin In Progress Overlay -->
            <div
              v-if="bonusStore.isSpinning"
              class="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-xl z-40 backdrop-blur-sm"
            >
              <span class="material-symbols-outlined text-5xl text-cyan-400 animate-spin mb-4"
                >autorenew</span
              >
              <p class="text-xl font-bold text-white">Claiming Bonus...</p>
            </div>

            <!-- SCRATCH OFF MODE -->
            <div
              v-if="
                gameType === 'scratch' && bonusStore.spinResult?.success && !bonusStore.isSpinning
              "
              class="absolute inset-2 z-20 w-full h-full"
            >
              <!-- The Grid (Hidden under canvas) -->
              <div
                class="grid grid-cols-3 grid-rows-3 gap-1 sm:gap-2 bg-gray-900 p-1 sm:p-2 w-full h-full rounded-lg"
              >
                <div
                  v-for="(symbol, index) in flatGrid"
                  :key="'scratch-' + index"
                  class="flex items-center justify-center text-[10px] sm:text-xs font-bold text-center leading-tight bg-gray-800 rounded-md shadow-inner p-1"
                >
                  {{ symbol }}
                </div>
              </div>
              <!-- Scratch Canvas Overlay -->
              <canvas
                ref="scratchCanvasRef"
                class="absolute top-0 left-0 w-full h-full cursor-crosshair rounded-lg touch-none"
                @mousedown="mouseDown"
                @mousemove="mouseMove"
                @touchstart="touchDown"
                @touchmove="touchMove"
              ></canvas>
            </div>

            <!-- SLOT MACHINE MODE -->
            <div
              v-if="gameType === 'slot' && bonusStore.spinResult?.success && !bonusStore.isSpinning"
              class="w-full h-full flex flex-col items-center justify-center bg-gray-900 rounded-lg p-2"
            >
              <div ref="slotWrapperRef" class="slot-machine flex gap-2"></div>
            </div>

            <!-- Result Overlay -->
            <div
              v-if="revealed && bonusStore.spinResult?.success"
              class="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-xl z-30 p-4 text-center backdrop-blur-sm"
            >
              <h2 class="text-4xl font-bold mb-2 text-green-400">🎉 WINNER! 🎉</h2>
              <p class="text-2xl text-yellow-300 font-bold mb-2">
                {{ bonusStore.spinResult.result.label }}
              </p>
              <p
                v-if="bonusStore.spinResult.result.rewardType === 'cash'"
                class="text-xl text-green-300 font-bold mb-4"
              >
                ${{ (bonusStore.spinResult.result.rewardAmount / 100).toFixed(2) }}
              </p>
              <p v-else class="text-xl text-cyan-300 font-bold mb-4">
                {{ bonusStore.spinResult.result.rewardAmount }} Free Spins
              </p>
              <button
                @click="resetGame"
                class="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold text-white transition-colors"
              >
                Done
              </button>
            </div>

            <!-- Spin Failed Overlay -->
            <div
              v-if="revealed && bonusStore.spinResult && !bonusStore.spinResult.success"
              class="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-xl z-30 p-4 text-center backdrop-blur-sm"
            >
              <h2 class="text-2xl font-bold mb-4 text-red-400">Cannot Claim</h2>
              <p class="text-lg text-white/70 mb-6">{{ bonusStore.spinResult.result.label }}</p>
              <button
                @click="resetGame"
                class="px-6 py-3 bg-gray-600 hover:bg-gray-500 rounded-lg font-bold text-white transition-colors"
              >
                OK
              </button>
            </div>
          </div>

          <!-- <p v-if="gameType === 'scratch' && bonusStore.spinResult?.success && !revealed" class="mt-6 text-sm text-gray-500">Scratched: {{ scratchPercent }}%</p> -->
          <!-- <p v-else-if="bonusStore.spinResult?.success && !revealed" class="mt-6 text-sm text-gray-500">Good luck!</p> -->
        </template>
      </div>
    </CashflowContainer>

    <!-- Coin Fountain Canvas -->
    <canvas ref="coinCanvasRef" class="fixed inset-0 pointer-events-none z-[110]"></canvas>
  </div>
</template>

<script setup lang="ts">
// @ts-expect-error - Library lacks official typescript definitions
import SlotMachineGen from "slot-machine-gen";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import "slot-machine-gen/dist/slot-machine.min.css";
import { useRouter } from "vue-router";
import CashflowContainer from "@/components/common/CashflowContainer.vue";
import { useBonusStore } from "@/stores/bonus.store";
import { useModalsStore } from "@/stores/modal.store";

const bonusStore = useBonusStore();
const modalsStore = useModalsStore();
const router = useRouter();

// --- Types ---
type GameType = "scratch" | "slot";

interface Coin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spinSpeed: number;
  color: string;
}

/**
 * Custom debounce implementation
 */
function debounce<T extends (...args: unknown[]) => unknown>(fn: T, delay: number) {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return function (this: unknown, ...args: Parameters<T>) {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

// --- Derived Symbol Pool ---
// Build a short list of display symbols from the current prize config segments.
// Falls back to generic symbols if no config is loaded yet.
function getDisplaySymbols(): string[] {
  const segments = bonusStore.currentPrizeConfig?.segments;
  if (segments && segments.length > 0) {
    // Map each segment label to a short display symbol.
    // For cash: show $, $$, $$$ tiers. For free spins: show FS tiers.
    return segments.map((seg) => {
      if (seg.rewardType === "cash") {
        const dollars = seg.rewardAmount / 100;
        if (dollars >= 100) return "💰";
        if (dollars >= 25) return "💎";
        if (dollars >= 10) return "⭐";
        if (dollars >= 5) return "🔔";
        if (dollars >= 2) return "🍋";
        return "🍒";
      }
      // Free spins
      if (seg.rewardAmount >= 50) return "🌀🌀";
      if (seg.rewardAmount >= 10) return "🌀";
      return "🎰";
    });
  }
  return ["🍒", "🍋", "🔔", "💎", "⭐"];
}

// --- State ---
const gameType = ref<GameType>("scratch");
const grid = ref<string[][]>([]);
const scratchPercent = ref<number>(0);
const revealed = ref<boolean>(false);
const prizeLabel = ref<string>("");

// Slot Machine State
const slotPlay = ref<boolean>(false);
const slotReels = ref<
  Array<{
    imageSrc: string;
    symbols: Array<{ title: string; position: number; weight: number }>;
  }>
>([]);
const slotWrapperRef = ref<HTMLElement | null>(null);
let slotMachineInstance: { play: () => void } | null = null;

// Scratch Canvas State
const scratchCanvasRef = ref<HTMLCanvasElement | null>(null);
let scratchCtx: CanvasRenderingContext2D | null = null;
const isPressed = ref<boolean>(false);
const offset = ref({ top: 0, left: 0 });
const position = ref({ currX: 0, currY: 0, lastX: 0, lastY: 0 });

// Coin Canvas State
const coinCanvasRef = ref<HTMLCanvasElement | null>(null);
let coins: Coin[] = [];
let coinAnimId: number | null = null;

// --- Countdown Timer ---
const countdownText = ref<string>("");

let countdownInterval: ReturnType<typeof setInterval> | null = null;

function updateCountdown() {
  const ms = bonusStore.streakStatus?.timeUntilReset;
  if (!ms || ms <= 0) {
    countdownText.value = "";
    return;
  }
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  countdownText.value = `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

// --- Computed ---
const flatGrid = computed(() => grid.value.flat());

const containerTitle = computed(() => {
  if (bonusStore.spinResult?.newDay) {
    return `Day ${bonusStore.spinResult.newDay}`;
  }
  if (bonusStore.streakStatus) {
    // If we've already spun today but are resuming, find the day of the reward
    if (!bonusStore.streakStatus.canSpin && !bonusStore.spinResult) {
      const lastReward = [...bonusStore.pendingRewards].sort(
        (a, b) => b.dayNumber - a.dayNumber,
      )[0];
      if (lastReward) return `Day ${lastReward.dayNumber}`;
    }
    return `Day ${bonusStore.streakStatus.currentDay}`;
  }
  return gameType.value === "scratch" ? "Scratch & Win!" : "Spin & Win!";
});

// --- Sprite Generation ---
function generateSpriteBase64(symbols: string[]): string {
  const canvas = document.createElement("canvas");
  canvas.width = 80;
  canvas.height = symbols.length * 120;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.font = "55px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  symbols.forEach((sym, i) => {
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(0, i * 120, canvas.width, 120);
    ctx.fillText(sym, canvas.width / 2, i * 120 + 60);
  });

  return canvas.toDataURL("image/png");
}

// --- Game Initialization ---
function setupGame() {
  if (!bonusStore.spinResult?.success) return;

  const result = bonusStore.spinResult.result;
  gameType.value = Math.random() > 0.5 ? "scratch" : "slot";
  slotPlay.value = false;

  // Display the prize label and amount from backend
  prizeLabel.value = result.label;

  // Build display symbols from the prize config
  const symbols = getDisplaySymbols();
  // Use the label as the "win" display
  const winLabel = result.label.length > 8 ? result.label.substring(0, 8) : result.label;

  if (gameType.value === "scratch") {
    generateScratchGrid(symbols, winLabel);
    nextTick(() => initScratchCanvas());
  } else {
    generateSlotReels(symbols, winLabel);
    // Auto-spin the slots after a short delay to allow the machine to initialize
    nextTick(() => {
      setTimeout(() => spinSlots(), 500);
    });
  }
}

function generateScratchGrid(symbols: string[], winLabel: string) {
  const allLabels = [...symbols, winLabel];
  grid.value = [];
  for (let r = 0; r < 3; r++) {
    const row: string[] = [];
    for (let c = 0; c < 3; c++) {
      row.push(allLabels[Math.floor(Math.random() * allLabels.length)] ?? symbols[0] ?? "🍒");
    }
    grid.value.push(row);
  }
  // Place the winning label in a random row
  const winRow = Math.floor(Math.random() * 3);
  for (let c = 0; c < 3; c++) {
    const row = grid.value[winRow];
    if (row) row[c] = winLabel;
  }
}

function generateSlotReels(symbols: string[], winLabel: string) {
  // Combine symbols with the win label
  const allLabels = [...symbols];
  if (!allLabels.includes(winLabel)) allLabels.push(winLabel);

  const spriteBase64 = generateSpriteBase64(allLabels);

  const symbolConfig = allLabels.map((sym, index) => ({
    title: sym,
    position: index * 120,
    weight: sym === winLabel ? 1 : 0,
  }));

  slotReels.value = [
    { imageSrc: spriteBase64, symbols: symbolConfig },
    { imageSrc: spriteBase64, symbols: symbolConfig },
    { imageSrc: spriteBase64, symbols: symbolConfig },
  ];
}

// --- Slot Machine Logic ---
watch(slotWrapperRef, (el) => {
  if (el && gameType.value === "slot" && slotReels.value.length > 0) {
    el.innerHTML = "";
    slotMachineInstance = new SlotMachineGen(el, slotReels.value, slotCallback, {
      animSpeed: 1000,
      reelHeight: 120,
      reelWidth: 80,
      reelOffset: 0,
    });
  }
});

function spinSlots() {
  if (slotPlay.value || !slotMachineInstance) return;
  slotPlay.value = true;
  slotMachineInstance.play();
}

function slotCallback() {
  revealed.value = true;
  sprayCoins();
  handleClaim();
}

// --- Scratch Off Logic ---
const handleResize = debounce(() => {
  if (gameType.value === "scratch") initScratchCanvas();
}, 500);

function initScratchCanvas() {
  if (!scratchCanvasRef.value) return;
  const canvas = scratchCanvasRef.value;
  const rect = canvas.parentElement?.getBoundingClientRect();
  if (!rect) return;

  canvas.width = Math.ceil(rect.width);
  canvas.height = Math.ceil(rect.height);
  scratchCtx = canvas.getContext("2d", { willReadFrequently: true });

  fillScratchArea();
}

function fillScratchArea() {
  if (!scratchCtx || !scratchCanvasRef.value) return;
  const { width, height } = scratchCanvasRef.value;
  scratchCtx.globalCompositeOperation = "source-over";
  scratchCtx.fillStyle = "#9CA3AF";
  scratchCtx.fillRect(0, 0, width, height);
  scratchPercent.value = 0;
}

function clearScratchArea() {
  if (!scratchCtx || !scratchCanvasRef.value) return;
  const { width, height } = scratchCanvasRef.value;
  scratchCtx.globalCompositeOperation = "destination-out";
  scratchCtx.fillRect(0, 0, width, height);
}

function setOffsets() {
  if (!scratchCanvasRef.value) return;
  const { top, left } = scratchCanvasRef.value.getBoundingClientRect();
  offset.value.top = top + window.scrollY;
  offset.value.left = left + window.scrollX;
}

function drawScratch() {
  if (!scratchCtx) return;
  const { currX, currY, lastX, lastY } = position.value;

  scratchCtx.beginPath();
  scratchCtx.globalCompositeOperation = "destination-out";
  scratchCtx.lineWidth = 46;
  scratchCtx.lineJoin = "round";
  scratchCtx.lineCap = "round";
  scratchCtx.moveTo(lastX, lastY);

  if (isPressed.value) scratchCtx.lineTo(currX, currY);
  else scratchCtx.lineTo(currX + 0.01, currY + 0.01);

  scratchCtx.closePath();
  scratchCtx.stroke();

  position.value.lastX = currX;
  position.value.lastY = currY;

  calculateDebounced();
}

const calculateDebounced = debounce(() => {
  if (!scratchCtx || !scratchCanvasRef.value) return;
  const { width, height } = scratchCanvasRef.value;
  const { data } = scratchCtx.getImageData(0, 0, width, height);

  const stride = 150;
  const total = data.length / stride;
  let clearedCount = 0;

  for (let i = 0; i < data.length; i += stride) {
    if (data[i + 3] === 0) clearedCount += 1;
  }

  const percent = Math.round((clearedCount / total) * 100);
  scratchPercent.value = percent;

  if (percent > 80 && !revealed.value) {
    clearScratchArea();
    setTimeout(() => {
      revealed.value = true;
      sprayCoins();
      handleClaim();
    }, 400);
  }
}, 50);

// Mouse & Touch Handlers
function mouseDown(e: MouseEvent) {
  setOffsets();
  position.value.currX = e.clientX - offset.value.left;
  position.value.currY = e.clientY - offset.value.top;
  position.value.lastX = position.value.currX;
  position.value.lastY = position.value.currY;
  isPressed.value = true;
  drawScratch();
}
function mouseMove(e: MouseEvent) {
  if (!isPressed.value) return;
  position.value.currX = e.clientX - offset.value.left;
  position.value.currY = e.clientY - offset.value.top;
  drawScratch();
}
function mouseUp() {
  isPressed.value = false;
}

function touchDown(e: TouchEvent) {
  setOffsets();
  const touch = e.targetTouches[0];
  if (!touch) return;
  position.value.currX = touch.clientX - offset.value.left;
  position.value.currY = touch.clientY - offset.value.top;
  position.value.lastX = position.value.currX;
  position.value.lastY = position.value.currY;
  isPressed.value = true;
  drawScratch();
}
function touchMove(e: TouchEvent) {
  e.preventDefault();
  const touch = e.targetTouches[0];
  if (!touch) return;
  position.value.currX = touch.clientX - offset.value.left;
  position.value.currY = touch.clientY - offset.value.top;
  drawScratch();
}
function touchUp() {
  isPressed.value = false;
}

// --- Coin Fountain Logic ---
function sprayCoins() {
  if (!coinCanvasRef.value) return;
  const canvas = coinCanvasRef.value;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  coins = [];
  let coinsEmitted = 0;
  const maxCoins = 100;
  const coinsPerFrame = 2;

  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;

    if (coinsEmitted < maxCoins) {
      for (let i = 0; i < coinsPerFrame; i++) {
        if (coinsEmitted >= maxCoins) break;
        coins.push({
          x: canvas.width / 2,
          y: canvas.height / 2 + 100,
          vx: (Math.random() - 0.5) * 12,
          vy: Math.random() * -16 - 12,
          size: Math.random() * 12 + 10,
          rotation: Math.random() * Math.PI,
          spinSpeed: Math.random() * 0.2 + 0.1,
          color: `hsl(45, 100%, ${Math.random() * 20 + 40}%)`,
        });
        coinsEmitted++;
      }
      active = true;
    }

    for (let i = 0; i < coins.length; i++) {
      const p = coins[i];
      if (!p) continue;

      p.vy += 0.8;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spinSpeed;

      if (p.y < canvas.height + p.size) active = true;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        p.size,
        Math.max(0.1, p.size * Math.abs(Math.cos(p.rotation))),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = "#B8860B";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    if (active) {
      coinAnimId = requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  animate();
}

// --- Main Spin Action ---
async function handleSpin() {
  if (bonusStore.isSpinning || !bonusStore.streakStatus?.canSpin) return;

  await bonusStore.spinPrize();

  if (bonusStore.spinResult?.success) {
    setupGame();
  } else {
    // Show failure message
    revealed.value = true;
  }
}

async function handleClaim() {
  const rewardId = bonusStore.spinResult?.result?.rewardId;
  if (rewardId) {
    await bonusStore.claimReward(rewardId);
  }
}

async function resetGame() {
  // If for some reason it wasn't claimed yet (e.g. error), try one last time
  const rewardId = bonusStore.spinResult?.result?.rewardId;
  if (rewardId && !bonusStore.isClaiming) {
    await bonusStore.claimReward(rewardId);
  }

  revealed.value = false;
  scratchPercent.value = 0;
  bonusStore.resetSpinResult();
  slotPlay.value = false;
  slotMachineInstance = null;

  if (coinAnimId) cancelAnimationFrame(coinAnimId);
  if (coinCanvasRef.value) {
    const ctx = coinCanvasRef.value.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, coinCanvasRef.value.width, coinCanvasRef.value.height);
  }

  // Refresh data for next day
  bonusStore.fetchPlayerData();
  modalsStore.close();
  router.push("/");
}

// --- Lifecycle ---
onMounted(async () => {
  window.addEventListener("mouseup", mouseUp);
  window.addEventListener("touchend", touchUp);
  window.addEventListener("touchcancel", touchUp);
  window.addEventListener("resize", handleResize);

  // Start countdown timer
  countdownInterval = setInterval(updateCountdown, 1000);

  // Load player data from backend
  await bonusStore.fetchPlayerData();
  updateCountdown();

  // Auto-start the spin if available to go straight to the game
  if (bonusStore.streakStatus?.canSpin && !bonusStore.spinResult) {
    handleSpin();
  }
  // If already spun today but result was lost (e.g. refresh), resume from the most recent pending reward
  else if (
    !bonusStore.streakStatus?.canSpin &&
    !bonusStore.spinResult &&
    bonusStore.streakStatus &&
    bonusStore.pendingRewards.length > 0
  ) {
    // Sort to get the most recent day number
    const sortedRewards = [...bonusStore.pendingRewards].sort((a, b) => b.dayNumber - a.dayNumber);
    const latestReward = sortedRewards[0];

    if (latestReward) {
      bonusStore.spinResult = {
        success: true,
        result: {
          segmentId: "1",
          label:
            latestReward.rewardType === "cash"
              ? `$${(latestReward.rewardAmount / 100).toFixed(2)}`
              : `${latestReward.rewardAmount} FS`,
          rewardType: latestReward.rewardType,
          rewardAmount: latestReward.rewardAmount,
          rewardId: latestReward.id,
        },
        newDay: latestReward.dayNumber,
        streakContinues: true,
      };
      setupGame();
    }
  }
});

onUnmounted(() => {
  window.removeEventListener("mouseup", mouseUp);
  window.removeEventListener("touchend", touchUp);
  window.removeEventListener("touchcancel", touchUp);
  window.removeEventListener("resize", handleResize);
  if (coinAnimId) cancelAnimationFrame(coinAnimId);
  if (countdownInterval) clearInterval(countdownInterval);
});
</script>

<style scoped>
:deep(.slot-machine) {
  display: flex;
  gap: 0.25rem;
  justify-content: center;
  align-items: center;
  width: 100%;
}

:deep(.slot-machine) > div,
:deep(.slot-machine__reel) {
  border: 2px solid #374151 !important;
  border-radius: 8px !important;
  background-color: #1f2937 !important;
  background-repeat: repeat-y !important;
  background-size: 100% auto !important;
  box-shadow: inset 0 4px 8px rgba(0, 0, 0, 0.7) !important;
  margin: 0 2px;
  flex: 1;
  max-width: 80px;
}

@media (min-width: 640px) {
  :deep(.slot-machine) {
    gap: 0.5rem;
  }
  :deep(.slot-machine) > div,
  :deep(.slot-machine__reel) {
    border-width: 3px !important;
    border-radius: 12px !important;
    margin: 0 5px;
  }
}
</style>
