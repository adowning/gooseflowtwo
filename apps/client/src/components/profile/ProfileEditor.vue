<script setup lang="ts">
import type { UserWithRelations } from "@cashflow/core/db";
import { ChevronLeft, Pencil } from "lucide-vue-next";
import { storeToRefs } from "pinia";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useMonitor } from "@/composables/useMonitor";
import { useAuthStore } from "@/stores/auth.store";
import { useUserStore } from "@/stores/user.store";

const authStore = useAuthStore();
const { userWithRelations } = storeToRefs(authStore);
const userStore = useUserStore();
const { isMobile } = useMonitor();

const thumbWidth = ref("20%");
const thumbLeft = ref("0%");
const isDraggingThumb = ref(false);
const thumbStartX = ref(0);
const thumbStartLeft = ref(0);
const isScrollable = ref(false);
const scrollbarTrack = ref<HTMLElement | null>(null);
let dragRafId: number | null = null;

const user = computed(() => userWithRelations.value || ({} as UserWithRelations));

// Local form state
const form = ref({
  username: user.value.username || "",
  location: user.value.location || "Earth, Texas",
  gender: user.value.gender || "Male",
  age: user.value.age || 18,
  cashtagName: user.value.cashtagName || "",
  cashtag: user.value.cashtag || "",
});

const isAvatarModalOpen = ref(false);
const selectedAvatar = ref(user.value.avatar || "avatar-1");
const avatars = [
  "avatar-1",
  "avatar-2",
  "avatar-3",
  "avatar-4",
  "avatar-6",
  "avatar-7",
  "avatar-12",
  "avatar-19",
  "avatar-15",
  "avatar-13",
  "avatar-14",
  "avatar-16",
  "avatar-17",
  "avatar-18",
  "avatar-20",
  "avatar-21",
  "avatar-22",
  "avatar-23",
  "avatar-24",
  "avatar-25",
  "avatar-26",
];

const carouselRef = ref<HTMLElement | null>(null);

async function openAvatarModal() {
  isAvatarModalOpen.value = true;
  const currentAvatar = user.value.avatar?.split(".")[0] || "avatar-1";
  selectedAvatar.value = currentAvatar;

  const { nextTick } = await import("vue");
  await nextTick();

  if (carouselRef.value) {
    const index = avatars.indexOf(currentAvatar);
    if (index !== -1) {
      const itemWidth = 150; // Item width (120) + gap (30)
      // On mount/open, centering the current avatar
      carouselRef.value.scrollLeft = index * itemWidth;
    }
  }
}

async function saveAvatar() {
  await handleUpdate(
    "avatar",
    `https://gameui.cashflowcasino.com/public/avatars/${selectedAvatar.value}.webp`,
  );
  isAvatarModalOpen.value = false;
}

function handleScroll(e: Event) {
  const container = e.target as HTMLElement;
  if (!container) return;

  const scrollPosition = container.scrollLeft;
  const itemWidth = 150; // Item width (120) + gap (30)
  const index = Math.round(scrollPosition / itemWidth);

  if (index >= 0 && index < avatars.length) {
    selectedAvatar.value = avatars[index]!;
  }
  updateScrollbar();
}

function updateScrollbar() {
  if (!carouselRef.value || !scrollbarTrack.value) return;

  const { scrollLeft, scrollWidth, clientWidth } = carouselRef.value;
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

  if (carouselRef.value) {
    carouselRef.value.style.scrollSnapType = "none";
    carouselRef.value.style.scrollBehavior = "auto";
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

  if (carouselRef.value) {
    carouselRef.value.style.scrollBehavior = "smooth";
    carouselRef.value.style.scrollSnapType = "x mandatory";
  }

  setTimeout(() => {
    isDraggingThumb.value = false;
    updateScrollbar();
  }, 100);
}

function handleThumbMouseMoveGlobal(e: MouseEvent) {
  if (!isDraggingThumb.value || !carouselRef.value || !scrollbarTrack.value) return;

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
    const { scrollWidth, clientWidth } = carouselRef.value!;
    const maxScroll = scrollWidth - clientWidth;

    if (maxScroll > 0) {
      carouselRef.value!.scrollTo({
        left: ratio * maxScroll,
        behavior: "auto",
      });
    }
  });
}

function handleTrackClick(e: MouseEvent) {
  if (!carouselRef.value || !scrollbarTrack.value) return;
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
  const { scrollWidth, clientWidth } = carouselRef.value;
  const maxScroll = scrollWidth - clientWidth;

  if (maxScroll > 0) {
    carouselRef.value.scrollBy({
      left: ratio * maxScroll - carouselRef.value.scrollLeft,
      behavior: "smooth",
    });
  }
}

onMounted(() => {
  window.addEventListener("resize", updateScrollbar);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updateScrollbar);
  document.removeEventListener("mousemove", handleThumbMouseMoveGlobal);
  document.removeEventListener("mouseup", handleThumbMouseUpGlobal);
});

watch(isAvatarModalOpen, (val) => {
  if (val) {
    nextTick(() => {
      updateScrollbar();
      // Also check after a small delay for transitions
      setTimeout(updateScrollbar, 100);
      setTimeout(updateScrollbar, 300);
    });
  }
});

const emit = defineEmits(["close"]);

async function handleUpdate(field: string, value: any) {
  try {
    const { apiClient } = await import("@/libs/orpc");
    console.log(field);
    // Sync local store after successful backend update
    authStore.updateUser(field as any, field === "age" ? Number(value) : value);
    if (field === "cashtag") {
      console.log(value);
      const response: any = await userStore.dispatchUserCashtag(value);
      if (response.error) {
        console.error("Failed to update cashtag:", response.error);
      } else {
        console.log("Cashtag updated successfully:", response);
      }
      // updateUser() already spreads the response into authStore.userWithRelations
      // Only proceed if cashtagName is also set
      return;
    }
    if (field === "cashtagName") {
      const response: any = await userStore.dispatchUserCashtagName(value);
      if (response.error) {
        console.error("Failed to update cashtagName:", response.error);
      } else {
        console.log("cashtagName updated successfully:", response);
      }
      // updateUser() already spreads the response into authStore.userWithRelations
      return;
    }
    await apiClient.users.patch({
      id: user.value.id || "",
      [field]: field === "age" ? Number(value) : value,
    });
  } catch (err) {
    console.error(`Failed to update ${field}:`, err);
  }
}

function handleBack() {
  emit("close");
}
</script>

<template>
  <div class="profile-editor-container">
    <!-- Header -->
    <header class="editor-header">
      <button class="back-button" @click="handleBack">
        <ChevronLeft :size="32" color="#0a2e6b" stroke-width="3" />
      </button>
      <h1 class="header-title">Edit Profile</h1>
    </header>

    <!-- Main Content -->
    <main class="editor-content">
      <!-- Avatar Section -->
      <section class="avatar-section">
        <div class="avatar-wrapper">
          <div class="avatar-frame">
            <img :src="userWithRelations?.avatar || undefined" alt="Avatar" class="avatar-img" />
          </div>
        </div>

        <button class="edit-picture-btn" @click="openAvatarModal">
          <Pencil :size="16" color="white" fill="white" />
          <span>Edit Picture</span>
        </button>
      </section>

      <!-- Form Section -->
      <section class="form-section">
        <div class="form-field">
          <label class="field-label">Username</label>
          <input
            v-model="form.username"
            class="field-input"
            type="text"
            @blur="handleUpdate('username', form.username)"
          />
        </div>

        <div class="form-field">
          <label class="field-label">Location</label>
          <input
            v-model="form.location"
            class="field-input"
            type="text"
            @blur="handleUpdate('location', form.location)"
          />
        </div>

        <div class="form-field">
          <label class="field-label">Gender</label>
          <select
            v-model="form.gender"
            class="field-input select-input"
            @change="handleUpdate('gender', form.gender)"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div class="form-field">
          <label class="field-label">Age</label>
          <input
            v-model="form.age"
            class="field-input"
            type="number"
            @blur="handleUpdate('age', form.age)"
          />
        </div>

        <div class="form-field">
          <label class="field-label">Cashapp Name</label>
          <input
            v-model="form.cashtagName"
            class="field-input"
            type="text"
            @blur="handleUpdate('cashtagName', form.cashtagName)"
          />
        </div>

        <div class="form-field">
          <label class="field-label">Cashapp Cashtag</label>
          <input
            v-model="form.cashtag"
            class="field-input"
            type="text"
            @blur="handleUpdate('cashtag', form.cashtag)"
          />
        </div>
      </section>

      <!-- Placeholder for more content if needed -->
      <div class="content-spacer"></div>
    </main>

    <!-- Avatar Selection Modal -->
    <Transition name="fade">
      <div v-if="isAvatarModalOpen" class="avatar-modal-overlay">
        <CashflowContainer>
          <div class="avatar-carousel-container">
            <div ref="carouselRef" class="avatar-carousel" @scroll="handleScroll">
              <div
                v-for="avatar in avatars"
                :key="avatar"
                class="avatar-item"
                :class="{ 'is-selected': selectedAvatar === avatar }"
              >
                <div class="avatar-item-frame">
                  <img
                    :src="`/images/avatars/${avatar}.webp`"
                    alt="Avatar"
                    class="avatar-item-img"
                  />
                </div>
              </div>
            </div>
            <div v-if="!isMobile" class="custom-scrollbar-container mx-auto flex w-4/5 max-w-[400px] pt-6 self-center" :class="{ 'opacity-0': !isScrollable }" @click.stop>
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
            <div class="carousel-hint">{{ isMobile ? 'Swipe to select' : 'Scroll to select' }}</div>
          </div>

          <div class="modal-footer">
            <button class="save-avatar-btn" @click="saveAvatar">Select Avatar</button>
          </div>
        </CashflowContainer>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.profile-editor-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: #050a30;
  /* Deep dark blue */
  background-image: url("/images/starsbg.webp");
  background-size: cover;
  background-position: center;
  color: white;
  font-family: "Roboto", sans-serif;
  overflow: hidden;
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  height: 60px;
  position: relative;
  width: 100%;
}

.back-button {
  position: absolute;
  left: 10px;
  background: none;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
}

.header-title {
  color: #0a2e6b;
  font-size: 28px;
  font-weight: 800;
  margin: 0;
  font-family: "Onacona", sans-serif;
}

.editor-content {
  flex: 1;
  padding: 20px 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  backdrop-filter: blur(5px);
}

.avatar-section {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 20px;
  margin-bottom: 10px;
}

.avatar-wrapper {
  position: relative;
  width: 100px;
  height: 100px;
}

.avatar-frame {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid white;
  /* Reddish pink border as in screenshot */
  overflow: hidden;
  background: #2a2a2a;
  box-shadow: 0 0 15px rgba(211, 26, 80, 0.5);
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.level-badge {
  position: absolute;
  bottom: 0;
  left: -10px;
  z-index: 2;
}

.level-star {
  width: 45px;
  height: 45px;
  background-image: url("/images/avatars/level-star.avif");
  background-size: contain;
  background-repeat: no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
}

.level-number {
  color: #000;
  font-weight: 900;
  font-size: 18px;
  margin-top: 5px;
  margin-right: 2px;
}

.edit-picture-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(to bottom, #2da8e8, #0e6db6);
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 30px;
  padding: 12px 24px;
  color: white;
  font-weight: bold;
  font-size: 18px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: transform 0.2s;
  font-family: "Onacona", sans-serif;
}

.edit-picture-btn:active {
  transform: scale(0.95);
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  padding-top: 10px;
  padding-left: 15px;
}

.form-field {
  padding: 12px 25px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
}

.field-label {
  color: #f6e05e;
  /* Yellow */
  font-size: 20px;
  text-transform: uppercase;
  font-family: "Onacona", sans-serif;
  text-align: left;
  letter-spacing: 1px;
}

.field-input {
  background: transparent;
  border: none;
  color: white;
  font-size: 24px;
  font-weight: 600;
  outline: none;
  padding: 0;
  width: 100%;
}

.select-input {
  appearance: none;
  cursor: pointer;
}

.select-input option {
  background: #050a30;
  color: white;
}

.content-spacer {
  flex: 1;
  min-height: 100px;
}

.avatar-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(10px);
}

.avatar-modal-content {
  width: 90%;
  max-width: 400px;
  border: 2px solid #2da8e8;
  border-radius: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 0 30px rgba(45, 168, 232, 0.4);
}

.avatar-carousel-container {
  padding: 40px 0;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar-carousel {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: center;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  gap: 30px;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
}

.avatar-carousel::before,
.avatar-carousel::after {
  content: '';
  flex: 0 0 calc(50% - 75px);
}

.avatar-carousel::-webkit-scrollbar {
  display: none;
}

.avatar-item {
  flex: 0 0 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  scroll-snap-align: center;
  position: relative;
  transition: transform 0.3s;
  cursor: pointer;
}

.avatar-item-frame {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 4px solid transparent;
  overflow: hidden;
  background: #1a1a1a;
  transition: all 0.3s;
}

.avatar-item.is-selected .avatar-item-frame {
  border-color: #f6e05e;
  box-shadow: 0 0 20px #f6e05e;
  transform: scale(1.2);
}

.avatar-item-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.carousel-hint {
  text-align: center;
  color: #2da8e8;
  font-family: "Onacona", sans-serif;
  font-size: 12px;
  margin-top: 15px;
  opacity: 0.6;
}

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

.modal-footer {
  padding: 20px;
  display: flex;
  justify-content: center;
}

.save-avatar-btn {
  background: linear-gradient(to bottom, #2da8e8, #0e6db6);
  border: none;
  border-radius: 30px;
  padding: 12px 40px;
  color: white;
  font-family: "Onacona", sans-serif;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

.save-avatar-btn:active {
  transform: scale(0.95);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
