<script setup lang="ts">
import AppShell from "@/components/layout/AppShell.vue";
import ModalContainer from "@/components/layout/ModalContainer.vue";
import { useMonitor } from "@/composables/useMonitor";

useMonitor();
</script>

<template>
  <div class="default-layout">
    <AppShell>
      <slot />
    </AppShell>
    <ModalContainer />
  </div>
</template>

<style scoped>
.default-layout {
  position: relative;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
