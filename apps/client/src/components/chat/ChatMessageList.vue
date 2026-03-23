<script setup lang="ts">
import type { PropType } from "vue";
import ChatMessage from "./ChatMessage.vue";
import type { Message, User } from "./types";

const props = defineProps({
  messages: {
    type: Array as PropType<Message[]>,
    required: true,
  },
  users: {
    type: Object as PropType<Record<string, User>>,
    required: true,
  },
});

const animatedMessageIds = new Set<string>();

function isMessageAnimated(id: string): boolean {
  if (animatedMessageIds.has(id)) {
    return false;
  }
  animatedMessageIds.add(id);
  return true;
}
</script>

<template>
  <div class="message-list p-4 space-y-4">
    <template v-for="message in messages" :key="message.id">
      <ChatMessage
        v-if="users[message.userId]"
        :message="message"
        :user="users[message.userId]!"
        :animate="isMessageAnimated(message.id)"
      >
        <div v-if="message.id === 'typing-indicator'" class="typing-indicator">
          <div class="dot"></div>
          <div class="dot"></div>
          <div class="dot"></div>
        </div>
      </ChatMessage>
    </template>
  </div>
</template>

<style scoped>
.message-list {
  scrollbar-width: thin;
  scrollbar-color: #530080ff transparent;
}

.message-list::-webkit-scrollbar {
  width: 6px;
}

.message-list::-webkit-scrollbar-track {
  background: transparent;
}

.message-list::-webkit-scrollbar-thumb {
  background-color: #530080ff;
  border-radius: 6px;
  border: 2px solid transparent;
}

.typing-indicator {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0;
}

.typing-indicator .dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background-color: #9ca3af;
  animation: bounce 1.2s infinite;
}

.typing-indicator .dot:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator .dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-5px);
  }
}
</style>
