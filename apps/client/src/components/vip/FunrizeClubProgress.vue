<script setup lang="ts">
import { ref } from "vue";
import { useVipStore } from "@/stores/vip.store";
import LockedLevelCard from "./LockedLevelCard.vue";
import ProgressTracker from "./ProgressTracker.vue";

const vipStore = useVipStore();
const currentXp = ref(vipStore.getTotalXp);
</script>

<template>
  <section>
    <LockedLevelCard />
    <ProgressTracker :current-xp="currentXp" />
  </section>
</template>
