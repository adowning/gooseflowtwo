<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onMounted, ref, computed } from 'vue'
import { useFavoritesStore, type FavoriteGame } from '@/stores/favorites.store'
import { apiClient } from '@/libs/orpc'

const IMAGE_BASE_URL = 'https://images.cashflowcasino.com'

const favoritesStore = useFavoritesStore()
const { favorites, isLoading, hasFavorites } = storeToRefs(favoritesStore)

const mostPlayed = ref<FavoriteGame[]>([])
const isLoadingMostPlayed = ref(false)

const displayGames = computed(() => hasFavorites.value ? favorites.value : mostPlayed.value)
const showMostPlayed = computed(() => !hasFavorites.value && mostPlayed.value.length > 0)
const showEmptyState = computed(() => !hasFavorites.value && mostPlayed.value.length === 0 && !isLoadingMostPlayed.value)

const carouselRef = ref<HTMLElement | null>(null)
const isDragging = ref(false)
const startX = ref(0)
const scrollLeftStart = ref(0)

function getGameImageUrl(game: FavoriteGame): string {
  if (game.thumbnailUrl) {
    return game.thumbnailUrl
  }
  if (game.developer === 'redtiger') {
    return `${IMAGE_BASE_URL}/redtiger/${game.name.toLowerCase()}.avif`
  }
  return `${IMAGE_BASE_URL}/${game.name}.webp`
}

function handleMouseDown(e: MouseEvent): void {
  if (!carouselRef.value) return

  isDragging.value = true
  startX.value = e.pageX - carouselRef.value.offsetLeft
  scrollLeftStart.value = carouselRef.value.scrollLeft

  carouselRef.value.style.cursor = 'grabbing'
  carouselRef.value.style.userSelect = 'none'
  carouselRef.value.style.scrollSnapType = 'none'
  carouselRef.value.style.scrollBehavior = 'auto'
}

function handleMouseUp(): void {
  if (!carouselRef.value) return

  isDragging.value = false
  carouselRef.value.style.cursor = 'grab'
  carouselRef.value.style.userSelect = ''
  carouselRef.value.style.scrollBehavior = 'smooth'
  carouselRef.value.style.scrollSnapType = 'x mandatory'
}

function handleMouseLeave(): void {
  if (!carouselRef.value) return

  if (isDragging.value) {
    isDragging.value = false
    carouselRef.value.style.cursor = 'grab'
    carouselRef.value.style.userSelect = ''
    carouselRef.value.style.scrollBehavior = 'smooth'
    carouselRef.value.style.scrollSnapType = 'x mandatory'
  }
}

function handleMouseMove(e: MouseEvent): void {
  if (!isDragging.value || !carouselRef.value) return

  e.preventDefault()
  const x = e.pageX - carouselRef.value.offsetLeft
  const walk = (x - startX.value) * 1.5
  carouselRef.value.scrollLeft = scrollLeftStart.value - walk
}

function handleTouchStart(e: TouchEvent): void {
  if (!carouselRef.value) return

  isDragging.value = true
  startX.value = e.touches[0]!.pageX - carouselRef.value.offsetLeft
  scrollLeftStart.value = carouselRef.value.scrollLeft

  carouselRef.value.style.scrollSnapType = 'none'
  carouselRef.value.style.scrollBehavior = 'auto'
}

function handleTouchMove(e: TouchEvent): void {
  if (!isDragging.value || !carouselRef.value) return

  const x = e.touches[0]!.pageX - carouselRef.value.offsetLeft
  const walk = (x - startX.value) * 1.5
  carouselRef.value.scrollLeft = scrollLeftStart.value - walk
}

function handleTouchEnd(): void {
  handleMouseUp()
}

async function removeFavorite(gameId: string): Promise<void> {
  await favoritesStore.removeFavorite(gameId)
}

async function fetchMostPlayed(): Promise<void> {
  isLoadingMostPlayed.value = true
  try {
    const response = await apiClient.favorites.getMostPlayed()
    mostPlayed.value = response.map((item) => ({
      id: item.gameId,
      gameId: item.gameId,
      name: item.gameName ?? '',
      title: item.gameTitle ?? '',
      thumbnailUrl: item.gameThumbnailUrl ?? null,
      developer: item.gameDeveloper ?? null,
      category: null,
      isActive: true,
      createdAt: new Date(),
    }))
  } catch (error) {
    console.error('Failed to fetch most played:', error)
  } finally {
    isLoadingMostPlayed.value = false
  }
}

onMounted(async () => {
  if (!favoritesStore.hasFetched) {
    await favoritesStore.fetchFavorites()
  }
  if (!hasFavorites.value) {
    await fetchMostPlayed()
  }
})
</script>

<template>
  <div class="favorites-carousel-container relative">
    <!-- Loading State -->
    <div v-if="isLoading || isLoadingMostPlayed" class="flex items-center justify-center py-8">
      <div class="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
    </div>

    <!-- Empty State -->
    <div v-else-if="showEmptyState" class="flex flex-col items-center justify-center py-8 px-4">
      <div class="text-slate-500 text-xs uppercase tracking-widest mb-2">No favorites yet</div>
      <div class="text-slate-600 text-[10px]">Add games to your favorites to see them here</div>
    </div>

    <!-- Carousel -->
    <div
      v-else
      ref="carouselRef"
      class="carousel-scroll-area overflow-x-auto"
      @mousedown="handleMouseDown"
      @mouseleave="handleMouseLeave"
      @mouseup="handleMouseUp"
      @mousemove="handleMouseMove"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <!-- Most Played Section Header -->
      <div v-if="showMostPlayed" class="text-slate-500 text-xs uppercase tracking-widest mb-2 px-1">Most Played</div>

      <div class="carousel-track">
        <div
          v-for="game in displayGames"
          :key="game.id"
          class="favorite-card relative group"
          :class="{ 'most-played-card': showMostPlayed }"
        >
          <!-- Remove Button (only for favorites, not most played) -->
          <button
            v-if="hasFavorites"
            class="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-black/60 border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-500/80 hover:border-red-400"
            @click.stop="removeFavorite(game.gameId)"
          >
            <svg class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <!-- Game Thumbnail -->
          <div class="favorite-card-image-wrapper">
            <img
              :src="getGameImageUrl(game)"
              :alt="game.title || game.name"
              class="favorite-card-image"
              loading="lazy"
            />
          </div>

          <!-- Game Title -->
          <div class="favorite-card-footer">
            <span class="favorite-card-title truncate text-white text-xs font-bold">
              {{ game.title || game.name }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.favorites-carousel-container {
  width: 100%;
}

.carousel-scroll-area {
  display: flex;
  overflow-x: auto;
  overflow-y: hidden;
  width: 100%;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;
  scroll-snap-type: x mandatory;
  cursor: grab;
  padding: 8px 4px 16px 4px;
}

.carousel-scroll-area::-webkit-scrollbar {
  display: none;
  height: 0;
}

.carousel-track {
  display: flex;
  gap: 12px;
  width: max-content;
  padding: 4px;
}

.favorite-card {
  width: 120px;
  min-width: 120px;
  flex-shrink: 0;
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  overflow: visible;
  position: relative;
  transition: transform 0.2s ease;
}

.favorite-card:hover {
  transform: translateY(-4px);
}

.favorite-card-image-wrapper {
  width: 120px;
  height: 140px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: linear-gradient(135deg, rgba(17, 0, 36, 0.9) 0%, rgba(9, 9, 121, 0.4) 50%, rgba(176, 38, 255, 0.1) 100%);
  box-shadow: 0 0 20px rgba(176, 38, 255, 0.3);
}

.favorite-card:hover .favorite-card-image-wrapper {
  box-shadow: 0 0 30px rgba(176, 38, 255, 0.5);
  border-color: rgba(176, 38, 255, 0.4);
}

.favorite-card-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.favorite-card-footer {
  padding: 8px 4px 0 4px;
  text-align: center;
}

.favorite-card-title {
  display: block;
  max-width: 100%;
  font-family: 'Rajdhani', sans-serif;
  letter-spacing: 0.5px;
  text-shadow: 0 0 8px rgba(176, 38, 255, 0.5);
}
</style>
