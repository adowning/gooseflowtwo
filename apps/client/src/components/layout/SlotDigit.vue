<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";

const props = defineProps<{
  char: string;
  trigger?: number;
  isWin?: boolean;
}>();

const strip = ref<string[]>([]);
const style = ref<Record<string, string>>({});
const winActive = ref(false);
const isSpinning = ref(false);
const prevChar = ref<string | null>(null);

// Height must match the container height (h-[30px] = 30)
const CHAR_HEIGHT = 25;

const isStatic = computed(() => {
  return (
    props.char === " " || props.char === "." || props.char === "," || isNaN(parseInt(props.char))
  );
});

const generateStrip = () => {
  if (isStatic.value) {
    strip.value = [props.char];
    return;
  }

  // Generate sequence ending in target
  // We vary the length slightly each time so the spin looks dynamic
  const length = 15 + Math.floor(Math.random() * 10);
  const targetNum = parseInt(props.char, 10);

  const newStrip = Array.from({ length }, (_, i) => {
    // We want the sequence to end at 'targetNum' at the bottom of the strip
    const distanceFromBottom = length - 1 - i;
    const val = targetNum - distanceFromBottom;
    // Handle negative modulo correctly
    return ((val % 10) + 10) % 10;
  }).map(String);

  strip.value = newStrip;
};

const animate = async () => {
  // Reset win state immediately on new spin
  winActive.value = false;
  isSpinning.value = true;

  if (isStatic.value) {
    isSpinning.value = false;
    style.value = { transform: "translateY(0px)" };
    return;
  }

  // 1. Reset to top instantly (illusion of infinite spin)
  // We reset to 0px (start of the new strip)
  style.value = {
    transition: "none",
    transform: "translateY(0px)",
  };

  // 2. Wait for DOM update, then trigger animation
  await nextTick();

  // Short timeout ensures the browser paints the 'reset' state
  setTimeout(() => {
    const duration = props.isWin ? 1.8 : 0.3 + Math.random() * 0.5; // Randomize duration for "organic" feel

    style.value = {
      transition: `transform ${duration}s cubic-bezier(0.19, 1, 0.22, 1)`,
      transform: `translateY(-${(strip.value.length - 1) * CHAR_HEIGHT}px)`,
    };

    // Check for win condition and end spinning state after animation finishes
    setTimeout(() => {
      isSpinning.value = false;
      if (props.isWin) {
        winActive.value = true;
        // Keep glow active for 1.5 seconds so all digits glow together
        setTimeout(() => {
          winActive.value = false;
        }, 1500);
      }
    }, duration * 1000);
  }, 20);
};

// Only animate if the character actually changed or if there's a win
watch([() => props.char, () => props.trigger, () => props.isWin], () => {
  // Skip animation if the character hasn't changed from the previous value AND it's not a win
  if (prevChar.value !== null && prevChar.value === props.char && !props.isWin) {
    return;
  }

  prevChar.value = props.char;
  generateStrip();
  animate();
});

onMounted(() => {
  generateStrip();
  // Initial render: just show the result, no animation
  style.value = {
    transform: `translateY(-${(strip.value.length - 1) * CHAR_HEIGHT}px)`,
  };
});
</script>

<template>
  <div class="slot-char-container" :class="{ spinning: isSpinning }">
    <div class="slot-strip" :style="style">
      <div
        v-for="(c, i) in strip"
        :key="i"
        class="slot-char tracking-tighter p-0 m-0"
        :class="{ 'win-glow': winActive }"
      >
        {{ c }}
      </div>
    </div>
  </div>
</template>

<style scoped>
@font-face {
  font-family: "Onacona";
  src: url("https://gameui.cashflowcasino.com/Onacona.ttf") format("truetype");
}

.slot-char-container {
  position: relative;
  width: 100%;
  overflow: hidden;
  /* Matches parent height */
  height: 25px;
  width: 15px;
  display: flex;
  justify-content: end;
  transition: transform 0.2s ease-in-out;
  will-change: transform;
}

.slot-char-container.spinning {
  transform: scaleY(0.8);
}

.slot-strip {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;

  will-change: transform;
}

/* .slot-char {
  height: 25px;
  display: flex;
  align-items: center;
  justify-content: center;

  font-weight: 800;
  color: #fec203;
  text-shadow: 0 0 8px rgba(254, 194, 3, 0.5);
  backface-visibility: hidden;


 font-family: 'Onacona', sans-serif;
    -webkit-text-stroke: 1px #fff;
    color: #ffc700;
    background: linear-gradient(180deg, #ffd700, #ffa700);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    position: relative;
    overflow: hidden;
    animation: titleGlow 2s ease-in-out infinite alternate;
    transform-origin: center;
}
*/
.slot-char {
  height: 25px;
  display: flex;
  align-items: center;
  justify-content: center;

  font-weight: 800;
  /* color: #fec203; */
  /* text-shadow: 0 0 8px rgba(254, 194, 3, 0.5); */
  /* backface-visibility: hidden; */

  font-family: "Onacona", sans-serif;
  color: #fdcb14;
  background: linear-gradient(180deg, #ffffff, #e9ac3c);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  position: relative;
  overflow: hidden;
  animation: titleGlow 2s ease-in-out infinite alternate;
  transform-origin: center;
}

.slot-char::after {
  content: "";
  position: absolute;
  top: 0;
  left: -150%;
  width: 75%;
  height: 100%;
  background: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.8), transparent);
}

@keyframes titleGlow {
  0% {
    filter: drop-shadow(0 0 0px rgba(255, 215, 0, 0.6));
    text-shadow: 0 0 0px rgba(255, 215, 0, 0.4);
  }
  100% {
    filter: drop-shadow(0 0 0px rgba(255, 215, 0, 0.9));
    text-shadow: 0 0 0px rgba(255, 215, 0, 0.7);
  }
}

/* Win Glow Animation - All digits glow together on win */
.win-glow {
  animation: winGlow 0.4s ease-in-out infinite alternate;
  -webkit-text-fill-color: #ffd700 !important;
  background: linear-gradient(180deg, #fff9c4, #ffc107) !important;
  -webkit-background-clip: text !important;
  background-clip: text !important;
}

@keyframes winGlow {
  0% {
    filter: drop-shadow(0 0 4px rgba(255, 215, 0, 0.8)) brightness(1.1);
    transform: scale(1);
  }
  100% {
    filter: drop-shadow(0 0 12px rgba(255, 215, 0, 1)) drop-shadow(0 0 20px rgba(255, 193, 7, 0.6))
      brightness(1.3);
    transform: scale(1.05);
  }
}
</style>
