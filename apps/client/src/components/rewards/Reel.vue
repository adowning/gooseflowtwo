<template>
  <div class="reel-container" :class="{ highlight: isWinner, 'wild-glow': isWild }">
    <div class="reel-strip" :style="stripStyle" @transitionend="handleTransitionEnd">
      <div v-for="(symbol, index) in displaySymbols" :key="index" class="symbol">
        {{ symbol }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";

const props = defineProps<{
  symbols: string[];
  spinning: boolean;
  stopSymbol: string | null;
  stopDelay: number;
  isWinner?: boolean;
}>();

const emit = defineEmits(["stopped"]);

const isTransitioning = ref(false);

// Duplicate symbols to create a long spinning track
const displaySymbols = computed(() => {
  return [
    ...props.symbols,
    ...props.symbols,
    ...props.symbols,
    ...props.symbols,
    props.stopSymbol || props.symbols[0],
  ];
});

const isWild = computed(() => props.isWinner && props.stopSymbol === "WILD");

const stripStyle = computed(() => {
  if (props.spinning) {
    return {
      transform: `translateY(-${(displaySymbols.value.length - 1) * 100}px)`,
      transition: `transform ${props.stopDelay}ms cubic-bezier(0.1, 0.7, 0.1, 1)`,
    };
  }
  return {
    transform: `translateY(0px)`,
    transition: "none",
  };
});

watch(
  () => props.spinning,
  (newVal) => {
    if (newVal) {
      isTransitioning.value = true;
    }
  },
);

const handleTransitionEnd = () => {
  if (props.spinning) {
    isTransitioning.value = false;
    emit("stopped");
  }
};
</script>

<style scoped>
.reel-container {
  width: 100px;
  height: 100px;
  overflow: hidden;
  border: 2px solid #333;
  border-radius: 8px;
  background: #1a1a1a;
  position: relative;
  transition: all 0.3s ease;
}

.reel-strip {
  display: flex;
  flex-direction: column;
}

.symbol {
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  color: white;
  font-size: 1.2rem;
  text-align: center;
}

.highlight {
  border-color: #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.5);
}

.wild-glow {
  border-color: #ff00ff;
  box-shadow: 0 0 25px rgba(255, 0, 255, 0.8);
  animation: pulse 1s infinite alternate;
}

@keyframes pulse {
  from {
    box-shadow: 0 0 10px rgba(255, 0, 255, 0.5);
  }
  to {
    box-shadow: 0 0 30px rgba(255, 0, 255, 1);
  }
}
</style>
