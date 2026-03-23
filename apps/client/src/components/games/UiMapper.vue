<template>
  <div class="mapper-container">
    <slot></slot>

    <button class="draw-btn" @click="toggleDrawingMode">
      {{ isDrawingMode ? "Cancel Mapping" : "Map UI Component" }}
    </button>

    <div
      v-if="isDrawingMode"
      class="drawing-overlay"
      @mousedown="startDrawing"
      @mousemove="draw"
      @mouseup="stopDrawing"
    >
      <div v-if="isDrawing" class="box active-box" :style="activeBoxStyle"></div>
    </div>

    <div
      v-for="(box, index) in boxes"
      :key="index"
      class="box saved-box"
      :style="getBoxStyle(box)"
    ></div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";

const isDrawingMode = ref(false);
const isDrawing = ref(false);
const startPos = ref({ x: 0, y: 0 });
const currentPos = ref({ x: 0, y: 0 });
const boxes = ref([]);

// Load existing boxes from local storage on mount
onMounted(() => {
  const saved = localStorage.getItem("ui-mappings");
  if (saved) {
    boxes.value = JSON.parse(saved);
  }
});

const toggleDrawingMode = () => {
  isDrawingMode.value = !isDrawingMode.value;
  isDrawing.value = false; // Reset if cancelled mid-draw
};

const startDrawing = (e) => {
  isDrawing.value = true;
  startPos.value = { x: e.offsetX, y: e.offsetY };
  currentPos.value = { x: e.offsetX, y: e.offsetY };
};

const draw = (e) => {
  if (!isDrawing.value) return;
  currentPos.value = { x: e.offsetX, y: e.offsetY };
};

const stopDrawing = () => {
  if (!isDrawing.value) return;
  isDrawing.value = false;
  isDrawingMode.value = false; // Turn off mode after one box is drawn

  const newBox = {
    x: Math.min(startPos.value.x, currentPos.value.x),
    y: Math.min(startPos.value.y, currentPos.value.y),
    w: Math.abs(currentPos.value.x - startPos.value.x),
    h: Math.abs(currentPos.value.y - startPos.value.y),
    // Randomly assign semi-transparent blue or green
    color: Math.random() > 0.5 ? "rgba(0, 0, 255, 0.3)" : "rgba(0, 255, 0, 0.3)",
  };

  // Prevent saving accidental tiny clicks
  if (newBox.w > 5 && newBox.h > 5) {
    boxes.value.push(newBox);
    localStorage.setItem("ui-mappings", JSON.stringify(boxes.value));
  }
};

const activeBoxStyle = computed(() => ({
  left: `${Math.min(startPos.value.x, currentPos.value.x)}px`,
  top: `${Math.min(startPos.value.y, currentPos.value.y)}px`,
  width: `${Math.abs(currentPos.value.x - startPos.value.x)}px`,
  height: `${Math.abs(currentPos.value.y - startPos.value.y)}px`,
  backgroundColor: "rgba(0, 0, 255, 0.3)", // Default active draw color
}));

const getBoxStyle = (box) => ({
  left: `${box.x}px`,
  top: `${box.y}px`,
  width: `${box.w}px`,
  height: `${box.h}px`,
  backgroundColor: box.color,
});
</script>

<style scoped>
.mapper-container {
  position: relative;
  display: inline-block;
}

.draw-btn {
  position: absolute;
  top: 50px;
  left: 50px;
  z-index: 100;
  padding: 8px 12px;
  cursor: pointer;
  background-color: #333;
  color: #fff;
  border: none;
  border-radius: 4px;
}

.drawing-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 50;
  cursor: crosshair;
}

.box {
  position: absolute;
  pointer-events: none; /* Lets you click the iframe underneath when not drawing */
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-sizing: border-box;
  z-index: 40;
}
</style>
