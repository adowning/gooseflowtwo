<template>
  <div class="w-full">
    <transition
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      mode="out-in"
    >
      <slot />
    </transition>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { useBlackjackStore } from "@/stores/blackjack.store";

const blackjackStore = useBlackjackStore();

onMounted(() => {
  blackjackStore.fetchTables();
});
</script>
