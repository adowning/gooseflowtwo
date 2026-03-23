<script setup lang="ts">
import { MessageCircle, Search } from "lucide-vue-next";
import { ref, watch } from "vue";
import OverlayLayer from "@/components/common/OverlayLayer.vue";
import { apiClient } from "@/libs/orpc";
import { useChatStore } from "@/stores/chat.store";

const props = defineProps<{ visible: boolean }>();
const emit = defineEmits<{ close: [] }>();

const chatStore = useChatStore();

const query = ref("");
const results = ref<Array<{ id: string; username: string; avatar: string | null }>>([]);
const isSearching = ref(false);
const error = ref("");
const isStarting = ref(false);
let searchTimeout: ReturnType<typeof setTimeout> | null = null;

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      query.value = "";
      results.value = [];
      error.value = "";
    }
  },
);

function onQueryInput() {
  error.value = "";
  if (searchTimeout) clearTimeout(searchTimeout);

  const q = query.value.trim();
  if (!q) {
    results.value = [];
    isSearching.value = false;
    return;
  }

  isSearching.value = true;
  searchTimeout = setTimeout(async () => {
    try {
      const data = await apiClient.users.search({ query: q });
      results.value = data.slice(0, 10);
    } catch {
      error.value = "Search failed. Try again.";
    } finally {
      isSearching.value = false;
    }
  }, 300);
}

async function selectUser(userId: string) {
  if (isStarting.value) return;
  isStarting.value = true;
  error.value = "";

  try {
    await chatStore.startDM(userId);
    emit("close");
  } catch {
    error.value = "Failed to start DM. Try again.";
  } finally {
    isStarting.value = false;
  }
}

function onOverlayClick() {
  emit("close");
}
</script>

<template>
  <OverlayLayer v-if="visible" @overlayClick="onOverlayClick">
    <div class="new-dm-modal" @click.stop>
      <div class="modal-header">
        <h3 class="modal-title">New Message</h3>
        <button class="close-btn" title="Close" @click="emit('close')">
          <img src="/images/profile/pencil.png" alt="Close" class="close-icon" />
        </button>
      </div>

      <div class="search-wrapper">
        <Search class="search-icon" :size="16" />
        <input
          v-model="query"
          type="text"
          placeholder="Search players..."
          class="search-input"
          maxlength="50"
          @input="onQueryInput"
        />
      </div>

      <div class="results-area">
        <div v-if="isSearching" class="state-msg">Searching...</div>
        <div v-else-if="error" class="state-msg error">{{ error }}</div>
        <div v-else-if="query && results.length === 0" class="state-msg">No players found</div>
        <div v-else-if="!query" class="state-msg">Search for a player to message</div>
        <template v-else>
          <button
            v-for="user in results"
            :key="user.id"
            class="user-item"
            :disabled="isStarting"
            @click="selectUser(user.id)"
          >
            <img
              :src="user.avatar || '/images/avatars/avatar-0.webp'"
              :alt="user.username"
              class="user-avatar"
            />
            <span class="user-name">{{ user.username }}</span>
            <MessageCircle class="dm-icon" :size="16" />
          </button>
        </template>
      </div>
    </div>
  </OverlayLayer>
</template>

<style scoped>
.new-dm-modal {
  width: 22rem;
  max-width: 90vw;
  background: rgba(8, 11, 42, 0.98);
  border: 1px solid rgba(114, 6, 181, 0.4);
  border-radius: 1rem;
  overflow: hidden;
  box-shadow: 0 0 30px rgba(114, 6, 181, 0.3);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.875rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.modal-title {
  font-size: 0.9375rem;
  font-weight: 600;
  color: white;
  margin: 0;
}

.close-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.25rem;
  opacity: 0.5;
  transition: opacity 0.2s;
}

.close-btn:hover {
  opacity: 1;
}

.close-icon {
  width: 1rem;
  height: 1rem;
  filter: invert(1);
}

.search-wrapper {
  position: relative;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.search-icon {
  position: absolute;
  left: 1.625rem;
  top: 50%;
  transform: translateY(-50%);
  color: rgba(255, 255, 255, 0.4);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.5rem;
  color: white;
  font-size: 0.875rem;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.search-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.search-input:focus {
  border-color: rgba(114, 6, 181, 0.5);
}

.results-area {
  max-height: 20rem;
  overflow-y: auto;
  padding: 0.5rem;
  scrollbar-width: none;
}

.results-area::-webkit-scrollbar {
  display: none;
}

.state-msg {
  text-align: center;
  padding: 1.5rem 1rem;
  color: rgba(255, 255, 255, 0.4);
  font-size: 0.875rem;
}

.state-msg.error {
  color: #ef4444;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.625rem 0.75rem;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: background 0.15s;
  text-align: left;
}

.user-item:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.06);
}

.user-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.user-avatar {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.user-name {
  flex: 1;
  font-size: 0.875rem;
  color: rgba(255, 255, 255, 0.9);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dm-icon {
  color: rgba(255, 255, 255, 0.3);
  flex-shrink: 0;
  transition: color 0.15s;
}

.user-item:hover:not(:disabled) .dm-icon {
  color: #3b82f6;
}
</style>
