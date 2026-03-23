<template>
  <div class="min-h-screen" style="background-color: #1a0f3a; font-family: &quot;FugazOne&quot;">
    <!-- Tab Navigation -->
    <div class="px-1 py-2 max-w-full mx-auto overflow-x-auto">
      <div class="bg-background-card rounded-lg p-1 flex overflow-x-auto min-w-max">
        <MorphingTabs
          :tabs="tabs"
          :active-tab="activeTab"
          @update:active-tab="activeTab = $event"
        />
      </div>
    </div>

    <!-- Content Area -->
    <div class="max-w-full mx-auto px-4 py-4">
      <!-- Dashboard Tab -->
      <DashboardView v-if="activeTab === 'Dashboard'" />
      <ReferralsView v-if="activeTab === 'Dashboard2'" />

      <!-- My Rewards Tab -->
      <RewardView v-else-if="activeTab === 'Rewards'" />

      <!-- Referral Codes & Friends Tab -->
      <ReferralCodesFriendsView v-else-if="activeTab === 'Referrals'" />

      <!-- Rate & Rules Tab -->
      <RateRuleView v-else-if="activeTab === 'Rate'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import DashboardView from "./DashboardView.vue";
import RateRuleView from "./RateRuleView.vue";
import ReferralCodesFriendsView from "./ReferralCodesFriendsView.vue";
import RewardView from "./RewardView.vue";
import ReferralsView from "./referrals.vue";

// Router
const route = useRoute();

// Tab configuration
const tabs = ["Dashboard", "Dashboard2", "Rewards", "Referrals", "Rate"];

// Reactive state
const activeTab = ref("Dashboard");

// Lifecycle and watchers
watch(
  () => route.params.tab,
  (newTab) => {
    if (newTab && typeof newTab === "string") {
      activeTab.value = newTab;
    }
  },
  { immediate: true },
);
</script>

<style scoped>
/* Custom styles can be added here */
</style>
