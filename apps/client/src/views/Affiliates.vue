<template>
  <div class="affiliates">
    <AffiliatesBanner />
    <AffiliatesCode />
    <AffiliatesStats />
    <AffiliatesReferred />
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onMounted } from "vue";
import AffiliatesBanner from "@/components/affiliates/AffiliatesBanner.vue";
import AffiliatesCode from "@/components/affiliates/AffiliatesCode.vue";
import AffiliatesReferred from "@/components/affiliates/AffiliatesReferred.vue";
import AffiliatesStats from "@/components/affiliates/AffiliatesStats.vue";
import { useAffiliatesStore } from "@/stores/affiliates.store";

const affiliatesStore = useAffiliatesStore();
const { dashboard, loading } = storeToRefs(affiliatesStore);

onMounted(() => {
  if (dashboard.value === null && loading.value === false) {
    affiliatesStore.getAffiliateData();
  }
});
</script>

<style scoped>
.affiliates {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 65px 10px 45px 10px;
}

@media only screen and (max-width: 1150px) {
  .affiliates {
    padding: 25px 10px 45px 10px;
  }
}
</style>
