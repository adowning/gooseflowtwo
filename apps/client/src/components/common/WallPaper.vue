<template>
  <div class="wallpaper-container">
    <div class="wallpaper-grid">
      <div v-for="n in tileCount" :key="n" class="tile">
        <img :src="`/images/cards/${getImageName(n)}`" :alt="getImageName(n)" loading="lazy" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue";

const images = ["a_spade.jpg", "k_club.jpg", "q_spade.jpg", "j_spade.jpg", "logo.webp"];

const tileCount = ref(100);

// Calculate how many tiles we need based on screen size
const updateTileCount = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const tileSize = 150; // Matches minmax in CSS
  const cols = Math.ceil(width / tileSize) + 2;
  const rows = Math.ceil(height / (tileSize * 1.4)) + 2;
  tileCount.value = cols * rows;
};

const getImageName = (index) => {
  return images[index % images.length];
};

onMounted(() => {
  updateTileCount();
  window.addEventListener("resize", updateTileCount);
});

onUnmounted(() => {
  window.removeEventListener("resize", updateTileCount);
});
</script>

<style scoped>
.wallpaper-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 2;
  background-color: #1a1a1a;
  overflow: hidden;
  pointer-events: none;
}

.wallpaper-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, 120px);
  grid-auto-rows: 168px;
  width: 110%;
  height: 110%;
  position: absolute;
  top: 0%;
  left: 0%;
  gap: 0px 0px;
}

.tile {
  aspect-ratio: 1 / 1.4;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.tile img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  /* Black and White + 0.3 Opacity */
  filter: grayscale(100%) brightness(1.2);
  opacity: 0.1;
}
</style>
