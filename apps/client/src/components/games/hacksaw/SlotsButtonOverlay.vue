<script setup lang="ts">
/**
 * Slots Button Overlay Component
 *
 * Renders game control buttons using a spritesheet overlay on top of the game iframe.
 * Uses the SlotsBottomHUD spritesheet for button graphics.
 */
import { computed, ref } from "vue";

// Props
const props = defineProps<{
  isVisible?: boolean;
  isSpinning?: boolean;
  isAutoSpinning?: boolean;
  currentBet?: number;
  minBet?: number;
  maxBet?: number;
}>();

// Emits
const emit = defineEmits<{
  spin: [];
  stop: [];
  autoSpin: [];
  betUp: [];
  betDown: [];
  maxBet: [];
  payTable: [];
}>();

// Button states for hover/press effects
const buttonStates = ref({
  spin: 0,
  autoSpin: 0,
  betUp: 0,
  betDown: 0,
  maxBet: 0,
  payTable: 0,
});

// Sprite configuration based on SlotsBottomHUD_00-hd.plist
const SPRITE_SHEET_URL = "/slots/Slots/SlotsBottomHUD_00-hd.png";

// Button sprite definitions (textureRect from plist)
const SPRITES = {
  spinBtn: {
    normal: { x: 1379, y: 733, w: 172, h: 172 },
    hover: { x: 1379, y: 907, w: 172, h: 172 },
    pressed: { x: 1087, y: 985, w: 172, h: 172 },
  },
  autoSpinBtn: {
    normal: { x: 941, y: 400, w: 172, h: 172 },
    hover: { x: 941, y: 574, w: 172, h: 172 },
    pressed: { x: 913, y: 932, w: 172, h: 172 },
  },
  betUpBtn: {
    normal: { x: 2010, y: 133, w: 34, h: 42 },
    hover: { x: 317, y: 218, w: 34, h: 42 },
    pressed: { x: 317, y: 262, w: 34, h: 42 },
  },
  betDownBtn: {
    normal: { x: 2010, y: 1, w: 34, h: 42 },
    hover: { x: 2010, y: 45, w: 34, h: 42 },
    pressed: { x: 2010, y: 89, w: 34, h: 42 },
  },
  maxBetBtn: {
    normal: { x: 1916, y: 1, w: 92, h: 52 },
    hover: { x: 1916, y: 55, w: 92, h: 52 },
    pressed: { x: 1916, y: 109, w: 92, h: 52 },
  },
  payTableBtn: {
    normal: { x: 991, y: 84, w: 60, h: 61 },
    hover: { x: 1054, y: 84, w: 60, h: 61 },
    pressed: { x: 991, y: 146, w: 60, h: 61 },
  },
  betBox: { x: 1, y: 84, w: 352, h: 81 },
  hudBg: { x: 1, y: 1, w: 1136, h: 81 },
};

// Layout positions based on SlotsBottomHUD_layout_iPad.json (portrait)
const LAYOUT = {
  hudBg: { x: 192, y: 35.25, w: 768, h: 141 },
  payTableBtn: { x: 42.75, y: 51, w: 63, h: 64 },
  maxBetBtn: { x: 43.25, y: 18.75, w: 89, h: 49 },
  spinBtn: { x: 320.25, y: 22.75, w: 15, h: 15 },
  autoSpinBtn: { x: 320.25, y: 22.75, w: 15, h: 15 },
  betBox: { x: 170.5, y: 20.5, w: 342, h: 82 },
  betDownBtn: { x: 130, y: 17.75, w: 32, h: 39 },
  betUpBtn: { x: 267.25, y: 17.75, w: 31, h: 39 },
};

// Computed styles for buttons
function getButtonStyle(type: keyof typeof buttonStates.value, spriteKey: keyof typeof SPRITES) {
  const state = buttonStates.value[type];
  const sprite = SPRITES[spriteKey] as {
    normal: { x: number; y: number; w: number; h: number };
    hover: { x: number; y: number; w: number; h: number };
    pressed: { x: number; y: number; w: number; h: number };
  };
  const rect = state === 2 ? sprite.pressed : state === 1 ? sprite.hover : sprite.normal;

  return {
    backgroundImage: `url(${SPRITE_SHEET_URL})`,
    backgroundPosition: `-${rect.x}px -${rect.y}px`,
    width: `${rect.w}px`,
    height: `${rect.h}px`,
    backgroundRepeat: "no-repeat",
  };
}

function getPositionedStyle(
  layoutKey: keyof typeof LAYOUT,
  additionalStyles: Record<string, string> = {},
) {
  const pos = LAYOUT[layoutKey];
  return {
    position: "absolute" as const,
    left: `${pos.x}px`,
    top: `${pos.y}px`,
    width: `${pos.w}px`,
    height: `${pos.h}px`,
    ...additionalStyles,
  };
}

// Event handlers
function handleSpin() {
  if (props.isSpinning) {
    emit("stop");
  } else {
    emit("spin");
  }
}

function handleAutoSpin() {
  emit("autoSpin");
}

function handleBetUp() {
  emit("betUp");
}

function handleBetDown() {
  emit("betDown");
}

function handleMaxBet() {
  emit("maxBet");
}

function handlePayTable() {
  emit("payTable");
}

function setButtonState(type: keyof typeof buttonStates.value, state: number) {
  buttonStates.value[type] = state;
}

// Format bet amount for display
const formattedBet = computed(() => {
  return (props.currentBet || 0).toFixed(2);
});
</script>

<template>
  <div
    v-if="isVisible"
    class="slots-button-overlay"
    :style="{
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: '120px',
      pointerEvents: 'none',
    }"
  >
    <!-- HUD Background -->
    <div
      class="hud-bg"
      :style="{
        ...getPositionedStyle('hudBg'),
        backgroundImage: `url(${SPRITE_SHEET_URL})`,
        backgroundPosition: `-${SPRITES.hudBg.x}px -${SPRITES.hudBg.y}px`,
        backgroundRepeat: 'no-repeat',
        pointerEvents: 'none',
        opacity: 0.9,
      }"
    />

    <!-- Pay Table Button -->
    <button
      class="paytable-btn"
      :style="{
        ...getPositionedStyle('payTableBtn'),
        ...getButtonStyle('payTable', 'payTableBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('payTable', 1)"
      @mouseleave="setButtonState('payTable', 0)"
      @mousedown="setButtonState('payTable', 2)"
      @mouseup="setButtonState('payTable', 1)"
      @click="handlePayTable"
    />

    <!-- Max Bet Button -->
    <button
      class="maxbet-btn"
      :style="{
        ...getPositionedStyle('maxBetBtn'),
        ...getButtonStyle('maxBet', 'maxBetBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('maxBet', 1)"
      @mouseleave="setButtonState('maxBet', 0)"
      @mousedown="setButtonState('maxBet', 2)"
      @mouseup="setButtonState('maxBet', 1)"
      @click="handleMaxBet"
    />

    <!-- Bet Box Background -->
    <div
      class="bet-box"
      :style="{
        ...getPositionedStyle('betBox'),
        backgroundImage: `url(${SPRITE_SHEET_URL})`,
        backgroundPosition: `-${SPRITES.betBox.x}px -${SPRITES.betBox.y}px`,
        backgroundRepeat: 'no-repeat',
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }"
    >
      <span
        class="bet-amount"
        style="
          color: #fff;
          fontsize: 24px;
          fontweight: bold;
          textshadow: 0 2px 4px rgba(0, 0, 0, 0.5);
        "
      >
        ${{ formattedBet }}
      </span>
    </div>

    <!-- Bet Down Button -->
    <button
      class="betdown-btn"
      :style="{
        ...getPositionedStyle('betDownBtn'),
        ...getButtonStyle('betDown', 'betDownBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('betDown', 1)"
      @mouseleave="setButtonState('betDown', 0)"
      @mousedown="setButtonState('betDown', 2)"
      @mouseup="setButtonState('betDown', 1)"
      @click="handleBetDown"
    />

    <!-- Bet Up Button -->
    <button
      class="betup-btn"
      :style="{
        ...getPositionedStyle('betUpBtn'),
        ...getButtonStyle('betUp', 'betUpBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('betUp', 1)"
      @mouseleave="setButtonState('betUp', 0)"
      @mousedown="setButtonState('betUp', 2)"
      @mouseup="setButtonState('betUp', 1)"
      @click="handleBetUp"
    />

    <!-- Auto Spin Button -->
    <button
      v-if="!isSpinning"
      class="autospin-btn"
      :style="{
        ...getPositionedStyle('autoSpinBtn'),
        ...getButtonStyle('autoSpin', 'autoSpinBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('autoSpin', 1)"
      @mouseleave="setButtonState('autoSpin', 0)"
      @mousedown="setButtonState('autoSpin', 2)"
      @mouseup="setButtonState('autoSpin', 1)"
      @click="handleAutoSpin"
    />

    <!-- Spin/Stop Button -->
    <button
      class="spin-btn"
      :style="{
        ...getPositionedStyle('spinBtn'),
        ...getButtonStyle('spin', 'spinBtn'),
        pointerEvents: 'auto',
        cursor: 'pointer',
        backgroundColor: 'transparent',
        border: 'none',
        padding: 0,
      }"
      @mouseenter="setButtonState('spin', 1)"
      @mouseleave="setButtonState('spin', 0)"
      @mousedown="setButtonState('spin', 2)"
      @mouseup="setButtonState('spin', 1)"
      @click="handleSpin"
    />
  </div>
</template>

<style scoped>
.slots-button-overlay {
  z-index: 100;
}

button {
  transition: transform 0.1s ease;
}

button:active {
  transform: scale(0.95);
}

.bet-amount {
  font-family: "Ubuntu Mono", monospace;
}
</style>
