<template>
  <div class="battles">
    <div class="battles-header">
      <BattlesHeaderOverview v-if="battlesGetRouteName === 'BattlesOverview'" />
      <BattlesHeaderCreate v-else-if="battlesGetRouteName === 'BattlesCreate'" />
      <BattlesHeaderGame v-else-if="battlesGetRouteName === 'BattlesGame'" />
    </div>
    <div class="battles-content">
      <transition name="slide-fade" mode="out-in">
        <!-- <router-view v-bind:key="$route.fullPath" /> -->
        <slot></slot>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { onBeforeRouteLeave, useRoute } from "vue-router";
import BattlesHeaderCreate from "@/components/battles/BattlesHeaderCreate.vue";
import BattlesHeaderGame from "@/components/battles/BattlesHeaderGame.vue";
import BattlesHeaderOverview from "@/components/battles/BattlesHeaderOverview.vue";

const route = useRoute();
// TODO: Implement socket store or remove socket functionality
// const socketStore = useSocketStore()

const battlesGetRouteName = computed(() => route.name);

onMounted(() => {
  // socketStore.connectBattles()
});

onBeforeRouteLeave((_to, _from, next) => {
  // socketStore.disconnectBattles()
  next();
});
</script>

<style scoped>
.battles {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 50px 10px;
}

.battles .battles-header {
  width: 1250px;
  border-bottom: 1px solid rgba(28, 71, 182, 0.15);
}

.battles .battles-content {
  width: 1250px;
  margin-top: 20px;
}

@media only screen and (max-width: 1270px) {
  .battles .battles-header {
    width: 100%;
  }

  .battles .battles-content {
    width: 100%;
  }
}
</style>
