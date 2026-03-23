<script setup lang="ts">
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import LogoJson from "@/assets/anim/logo_shine.json";
import ChatMessageList from "@/components/chat/ChatMessageList.vue";
import ChatTabs from "@/components/chat/ChatTabs.vue";
import MOTDBanner from "@/components/chat/MOTDBanner.vue";
import type { Message, User } from "@/components/chat/types";
import { useBonusStore } from "@/stores/bonus.store";
import { useChatStore } from "@/stores/chat.store";
import { useUserStore } from "@/stores/user.store";

const chatStore = useChatStore();
const userStore = useUserStore();
const newMessageText = ref("");
const isExpanded = ref(false);
const route = useRoute();
const bonusStore = useBonusStore();
const shadowColors = ["#7206b5dd", "#530080dd"];
const closeDefaultImgSrc = "https://images.cashflowcasino.com/misc/close.webp";
const closePressedImgSrc = "https://images.cashflowcasino.com/misc/close-pressed.webp";
const closeImgSrc = ref(closeDefaultImgSrc);

// Hide morph-container if we're not on home OR if the bonus game modal is active
const shouldShowMorphContainer = computed(() => {
  const isHome = route.path === "/home";
  if (!isHome) return false;

  // If there's a streak status and the user can spin, or if there's a spin result (game in progress/result shown), hide chat
  const isBonusActive = !!(
    (bonusStore.streakStatus && bonusStore.streakStatus.canSpin) ||
    bonusStore.isSpinning ||
    bonusStore.spinResult
  );

  return !isBonusActive;
});

gsap.registerPlugin(Flip, ScrollToPlugin);

// --- Refs for DOM Elements ---
const morphContainer = ref<HTMLDivElement | null>(null);
const neonBox = ref<HTMLDivElement | null>(null);
const chatUI = ref<HTMLDivElement | null>(null);
const messagesArea = ref<HTMLDivElement | null>(null);

// --- Component State ---
const isChatOpen = ref(false);

onMounted(() => {
  gsap.set(neonBox.value, { "--shadow-color": shadowColors[0] });

  chatStore.setChatOpen(true);
  chatStore.initializeChat();
});

const formattedMessages = computed<Message[]>(() =>
  chatStore.currentMessages.map((m) => ({
    id: m.id,
    userId: m.senderId,
    text: m.isDeleted ? "[Message deleted]" : m.content,
    time: formatTime(m.createdAt),
  })),
);

const usersMap = computed<Record<string, User>>(() => {
  const map: Record<string, User> = {};
  for (const m of chatStore.currentMessages) {
    if (m.sender && !map[m.senderId]) {
      const isOnline = userStore.onlineUsers.has(m.senderId);
      map[m.senderId] = {
        name: m.sender.username,
        avatar: m.sender.avatar || "/images/avatars/avatar-0.webp",
        online: isOnline,
      };
    }
  }
  return map;
});

async function handleSendMessage() {
  const text = newMessageText.value.trim();
  if (!text) return;
  await chatStore.sendMessage(text);
  newMessageText.value = "";
}

function handleScroll(e: Event) {
  const target = e.target as HTMLElement;
  if (target.scrollTop <= 50 && chatStore.currentHasMore && !chatStore.isLoadingMore) {
    chatStore.loadMore();
  }
}

function formatTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const openChat = () => {
  if (isExpanded.value) return;
  if (isChatOpen.value || !morphContainer.value) return;

  const state = Flip.getState(morphContainer.value);
  morphContainer.value.classList.add("is-expanded");

  Flip.from(state, {
    duration: 0.8,
    ease: "expo.inOut",
    onComplete: () => {
      gsap.to(chatUI.value, {
        opacity: 1,
        visibility: "visible",
        duration: 0.5,
        delay: 0.3,
        onComplete: () => {
          isExpanded.value = true;
          // Scroll to bottom of messages after chat opens
          if (messagesArea.value) {
            gsap.to(messagesArea.value, {
              duration: 0.3,
              scrollTo: "max",
              ease: "power2.out",
              delay: 0.1,
            });
          }
        },
      });
    },
  });

  isChatOpen.value = true;
  chatStore.setChatOpen(true); // Sync to store for layout visibility
};

const closeChat = () => {
  if (!isExpanded.value) return;
  isExpanded.value = false;
  if (!isChatOpen.value || !morphContainer.value) return;

  const state = Flip.getState(morphContainer.value);

  gsap.to(chatUI.value, {
    opacity: 0,
    visibility: "hidden",
    duration: 0.3,
    onComplete: () => {
      morphContainer.value?.classList.remove("is-expanded");
      Flip.from(state, {
        duration: 0.8,
        ease: "expo.inOut",
      });
    },
  });
  isChatOpen.value = false;
  chatStore.setChatOpen(false); // Sync to store for layout visibility
};

// --- Watch for new messages to scroll to bottom ---
watch(
  () => formattedMessages.value.length,
  (newLen, oldLen) => {
    if (messagesArea.value && (oldLen === undefined || newLen > oldLen)) {
      const lastMsg = formattedMessages.value[newLen - 1];
      if (lastMsg && lastMsg.id !== "typing-indicator") {
        gsap.to(messagesArea.value, {
          duration: 0.5,
          scrollTo: "max",
          ease: "power2.out",
          delay: 0.1,
        });
      }
    }
  },
);
</script>
<template>
  <div v-if="shouldShowMorphContainer" id="morph-container" ref="morphContainer" @click="openChat">
    <div id="neon-box" ref="neonBox" class="text-white border-white zIndex-1">
      <!-- <img v-if="!isExpanded" src="../../assets/flamelogo60x60.webp" alt="Chat Logo"
        style="width: 90%; height: 90%; object-fit: cover; position: absolute" /> -->
      <VGSprite
        v-if="!isExpanded"
        id="logoShine"
        class="flex"
        image-src="/images/bottom/logo_shine_trans.webp"
        :sprite-sheet-data="LogoJson"
        style="position: absolute; transform: scale(0.9); z-index: -1"
        :speed="60"
        :delay="6000"
        :offset="5000"
        :autoplay="true"
      />
      <!--background-repeat: no-repeat; z-index: 10; margin-top: -200px; padding-top: 30px; margin-right: -27px; transform: scale(0.6) translateY(55px)-->
      <!-- Close Button -->
      <div id="close-chat" @click.stop="closeChat">
        <img
          id="close-chat-img"
          :src="closeImgSrc"
          alt="Close Chat"
          @mouseover="closeImgSrc = closePressedImgSrc"
          @mouseout="closeImgSrc = closeDefaultImgSrc"
          @mousedown="closeImgSrc = closePressedImgSrc"
          @mouseup="closeImgSrc = closeDefaultImgSrc"
        />
      </div>

      <div id="chat-ui" ref="chatUI" class="chat-view opacity-0 invisible">
        <div class="chat-sidebar">
          <!-- <div class="sidebar-header">
            <h2 class="sidebar-title">Chat</h2>
          </div> -->
          <ChatTabs />
        </div>

        <div class="chat-main">
          <MOTDBanner />

          <div ref="messagesArea" class="chat-messages-area" @scroll="handleScroll">
            <div v-if="chatStore.isLoadingMore" class="loading-more">Loading more messages...</div>
            <ChatMessageList
              v-if="formattedMessages.length > 0"
              :messages="formattedMessages"
              :users="usersMap"
            />
            <div v-else-if="!chatStore.isLoading" class="no-messages">
              No messages yet. Start the conversation!
            </div>
            <div v-if="chatStore.isLoading" class="loading-messages">Loading...</div>
          </div>

          <form class="chat-input-form" @submit.prevent="handleSendMessage">
            <input
              v-model="newMessageText"
              type="text"
              placeholder="Type a message..."
              class="chat-input"
              maxlength="500"
            />
            <button type="submit" class="send-btn" :disabled="!newMessageText.trim()">Send</button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
#morph-container {
  z-index: 100000;
  position: absolute;
  bottom: 1rem;
  right: 0.4rem;
  width: 4rem;
  height: 4rem;
  cursor: pointer;
  will-change: transform;
  border-radius: 1rem;
}

#neon-box {
  z-index: 99;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  box-shadow: 0 0 15px 5px var(--shadow-color);
  background-color: #080b2a;
  border: 2px solid white;
  position: relative;
}

#morph-container.is-expanded {
  top: 1.5rem !important;
  left: 1.5rem !important;
  bottom: 1.5rem !important;
  right: 1.5rem !important;
  width: unset !important;
  height: unset !important;
  cursor: default;
}

#morph-container.is-expanded #neon-box {
  border-radius: 1rem;
  border-width: 0.5px;
}

#close-chat {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  width: 2rem;
  height: 2rem;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.3s,
    visibility 0.3s;
  z-index: 999;
}

#close-chat img {
  width: 100%;
  height: 100%;
}

#morph-container.is-expanded #close-chat {
  opacity: 1;
  visibility: visible;
  transition-delay: 0.5s;
}

/* ===== ENHANCED CHAT FORM STYLES ===== */

.chat-form-container {
  position: relative;
  margin: 0.75rem;
  padding: 0.3rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: rgba(8, 11, 42, 0.6);
  backdrop-filter: blur(12px);
  border-radius: 9999px;
  border: 1px solid transparent;
  background-clip: padding-box;
  box-shadow:
    0 4px 30px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.chat-form-container::before {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: 9999px;
  padding: 1px;
  background: linear-gradient(135deg, #7206b5, #3b82f6, #7206b5);
  background-size: 200% 200%;
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: gradientRotate 3s ease infinite;
  opacity: 0.7;
  pointer-events: none;
}

@keyframes gradientRotate {
  0%,
  100% {
    background-position: 0% 50%;
  }

  50% {
    background-position: 100% 50%;
  }
}

.input-wrapper {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
}

.chat-input {
  width: 100%;
  /* padding: 0.625rem 1rem; */
  background: transparent;
  border: none;
  color: #fff;
  font-size: 0.9375rem;
  outline: none;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.3s ease;
}

.chat-input:focus {
  outline: none;
  box-shadow: none;
}

.chat-input:focus-visible {
  outline: none;
  box-shadow: none;
}

.chat-input::placeholder {
  color: rgba(156, 163, 175, 0.6);
  transition: all 0.3s ease;
}

.chat-input:focus::placeholder {
  color: rgba(156, 163, 175, 0.3);
  transform: translateX(4px);
}

.send-button {
  position: relative;
  width: 1.5rem;
  /* height: 2rem; */
  min-width: 1.5rem;
  /* min-height: 2rem; */
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #7206b5 0%, #3b82f6 100%);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow:
    0 0 15px rgba(114, 6, 181, 0.4),
    0 4px 15px rgba(59, 130, 246, 0.3);
}

.send-button:hover:not(:disabled) {
  transform: scale(1.05);
  box-shadow:
    0 0 25px rgba(114, 6, 181, 0.6),
    0 0 35px rgba(59, 130, 246, 0.4),
    0 6px 20px rgba(0, 0, 0, 0.3);
}

.send-button:active:not(:disabled) {
  transform: scale(0.95);
}

.send-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #2d3748;
  box-shadow: none;
}

.send-icon {
  width: 1.125rem;
  height: 1.125rem;
  color: white;
  fill: white;
  z-index: 2;
  transition: transform 0.2s ease;
  margin-left: 1px;
}

.send-button:hover:not(:disabled) .send-icon {
  transform: translateX(1px);
}

.send-glow {
  position: absolute;
  inset: -2px;
  background: inherit;
  border-radius: 50%;
  filter: blur(8px);
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 1;
}

.send-button:hover:not(:disabled) .send-glow {
  opacity: 0.6;
}

/* Focus state for the entire form */
.chat-form-container:focus-within::before {
  opacity: 1;
  box-shadow: 0 0 20px rgba(114, 6, 181, 0.3);
}

.chat-view {
  display: flex;
  height: 100%;
  width: 100%;
  background: rgba(8, 11, 42, 0.95);
  color: white;
  flex-direction: row;
  border-radius: 1rem;
}

.chat-sidebar {
  width: 16rem;
  flex-shrink: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  background: rgba(8, 11, 42, 0.6);
  border-top-left-radius: 1rem;
  border-top-right-radius: 1rem;
}

.sidebar-header {
  padding: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-title {
  font-size: 1.125rem;
  font-weight: 600;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.chat-messages-area {
  flex: 1;
  overflow-y: auto;
  position: relative;
  min-height: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.chat-messages-area::-webkit-scrollbar {
  display: none;
}

.loading-more {
  text-align: center;
  padding: 0.75rem;
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.8125rem;
}

.no-messages {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: rgba(255, 255, 255, 0.4);
  font-size: 0.9375rem;
}

.loading-messages {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: rgba(255, 255, 255, 0.5);
}

.chat-input-form {
  display: flex;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 11, 42, 0.4);
}

.chat-input {
  flex: 1;
  padding: 0.625rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  color: white;
  font-size: 0.875rem;
  outline: none;
  transition: border-color 0.2s;
}

.chat-input:focus {
  border-color: rgba(114, 6, 181, 0.5);
}

.chat-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.send-btn {
  padding: 0.625rem 1.25rem;
  background: linear-gradient(135deg, #7206b5, #3b82f6);
  border: none;
  border-radius: 9999px;
  color: white;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: opacity 0.2s;
}

.send-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.send-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .chat-view {
    flex-direction: column;
  }

  .chat-sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    max-height: 8rem;
  }
}
</style>
