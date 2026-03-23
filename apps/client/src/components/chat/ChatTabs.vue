<script setup lang="ts">
import { ref } from "vue";
import { useChatStore } from "@/stores/chat.store";
import NewDMModal from "./NewDMModal.vue";

const chatStore = useChatStore();
const showNewDMModal = ref(false);

const tabs = computed(() => chatStore.tabs);
const activeTabId = computed(() => chatStore.activeTabId);

function selectTab(tabId: string) {
  chatStore.setActiveTab(tabId);
  const tab = chatStore.tabs.find((t) => t.id === tabId);
  if (tab?.type === "dm") {
    chatStore.fetchDmHistory(tabId);
  } else {
    chatStore.fetchHistory(tabId);
  }
}
</script>

<template>
  <div class="chat-tabs-container">
    <!-- <div class="sidebar-header"> -->
    <!-- <h2 class="sidebar-title">Chat</h2> -->
    <!-- <button class="new-dm-btn" title="New Message" @click="showNewDMModal = true">
      <MessageCircle :size="16" />
    </button> -->
    <!-- </div> -->
    <div class="chat-tabs-scroll">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        class="chat-tab"
        :class="{ active: tab.id === activeTabId }"
        @click="selectTab(tab.id)"
      >
        <span v-if="tab.type === 'dm'" class="dm-indicator"></span>
        {{ tab.name }}
      </button>
    </div>
  </div>
  <NewDMModal :visible="showNewDMModal" @close="showNewDMModal = false" />
</template>

<style scoped>
.chat-tabs-container {
  flex-shrink: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(8, 11, 42, 0.4);
}

.sidebar-header {
  padding: 0.75rem 0.75rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar-title {
  font-size: 1rem;
  font-weight: 600;
  margin: 0;
}

.new-dm-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  background: rgba(114, 6, 181, 0.25);
  border: 1px solid rgba(114, 6, 181, 0.4);
  border-radius: 0.5rem;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: all 0.2s;
}

.new-dm-btn:hover {
  background: rgba(114, 6, 181, 0.4);
  color: white;
}

.chat-tabs-scroll {
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  gap: 0.25rem;
  padding: 0.5rem 0.75rem;
  /* max-width: 95%;
  margin: auto; */
}

.chat-tabs-scroll::-webkit-scrollbar {
  display: none;
}

.chat-tab {
  flex-shrink: 0;
  padding: 0.375rem 0.875rem;
  border-radius: 9999px;
  font-size: 0.8125rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.6);
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.chat-tab:hover {
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.05);
}

.chat-tab.active {
  color: white;
  background: linear-gradient(135deg, rgba(114, 6, 181, 0.4), rgba(59, 130, 246, 0.3));
  border-color: rgba(114, 6, 181, 0.5);
}

.dm-indicator {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: #3b82f6;
}
</style>
