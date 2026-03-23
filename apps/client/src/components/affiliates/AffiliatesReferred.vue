<template>
  <div class="affiliates-referred">
    <div class="referred-header">
      <div class="header-user">USER</div>
      <div class="header-earned">TOTAL EARNED</div>
      <div class="header-deposited">TOTAL WAGERED</div>
    </div>
    <div class="referred-list">
      <div key="data" v-if="referredUsers && referredUsers.length > 0" class="list-data">
        <AffiliatesReferredElement
          v-for="(referred, index) in referredUsers as any"
          :key="index"
          :referred="referred"
        />
      </div>
      <div key="empty" v-else-if="referredUsers !== null" class="list-empty">
        No referred users found.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import AffiliatesReferredElement from "@/components/affiliates/AffiliatesReferredElement.vue";
import { useAffiliatesStore } from "@/stores/affiliates.store";

const affiliatesStore = useAffiliatesStore();
const { referredUsers } = storeToRefs(affiliatesStore);
</script>

<style scoped>
.affiliates-referred {
  width: 955px;
  margin-top: 35px;
}

.affiliates-referred .referred-header {
  width: 100%;
  display: flex;
  align-items: center;
  padding: 0 25px;
}

.affiliates-referred .header-user {
  width: 60%;
  font-size: 12px;
  font-weight: 800;
  color: #8bacc8;
}

.affiliates-referred .header-earned,
.affiliates-referred .header-deposited {
  width: 20%;
  font-size: 12px;
  font-weight: 800;
  color: #8bacc8;
}

.affiliates-referred .referred-list {
  width: 100%;
  margin-top: 10px;
}

.affiliates-referred .list-loading {
  width: 100%;
  height: 270px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.affiliates-referred .list-loading.fade-leave-active {
  transition: opacity 0.5s;
}

.affiliates-referred .list-loading.fade-leave-to {
  opacity: 0;
}

.affiliates-referred .list-data {
  width: 100%;
}

.affiliates-referred .list-empty {
  width: 100%;
  height: 270px;
  display: flex;
  justify-content: center;
  align-items: center;
  text-transform: uppercase;
  font-size: 12px;
  font-weight: 600;
  color: #5e768e;
}

.affiliates-referred .list-data.fade-enter-active,
.affiliates-referred .list-empty.fade-enter-active {
  transition: opacity 0.5s;
}

.affiliates-referred .list-data.fade-enter-from,
.affiliates-referred .list-empty.fade-enter-from {
  opacity: 0;
}

@media only screen and (max-width: 975px) {
  .affiliates-referred {
    width: 100%;
  }
}

@media only screen and (max-width: 700px) {
  .affiliates-referred .header-user {
    width: 100%;
  }

  .affiliates-referred .header-earned,
  .affiliates-referred .header-deposited {
    display: none;
  }
}
</style>
