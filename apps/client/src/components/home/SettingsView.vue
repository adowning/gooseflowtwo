<script lang="ts" setup>
import { computed, reactive } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";

const authStore = useAuthStore();
const modalsStore = useModalsStore();
const router = useRouter();

// Role-based computed properties
const userRoles = computed(() => authStore.userWithRelations?.roles ?? []);
const canAccessAgent = computed(
  () => userRoles.value.includes("admin") || userRoles.value.includes("agent"),
);
const canAccessCashier = computed(
  () => userRoles.value.includes("admin") || userRoles.value.includes("cashier"),
);
const canAccessOperator = computed(
  () => userRoles.value.includes("admin") || userRoles.value.includes("operator"),
);

async function logout() {
  // Clear persisted auth store first to prevent race conditions
  localStorage.removeItem("auth-store");

  // Clear all cookies
  document.cookie.split(";").forEach((c) => {
    const eqPos = c.indexOf("=");
    const name = eqPos > -1 ? c.substring(0, eqPos).trim() : c.trim();
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`;
  });

  // Clear other localStorage items (but auth-store was already removed)
  localStorage.clear();

  // Call auth store logout (this will call signOut API and reset state)
  await authStore.logout();

  modalsStore.close();

  // Use router.replace instead of push to avoid history stack issues
  await router.replace("/login");
}

const customElementsForm = reactive({
  checkbox: ["lorem"],
  radio: "one",
  switch: ["one", "two", "three"],
  file: null,
});

function gotoAgent() {
  modalsStore.setShow(null);
  router.replace("/agent");
}

function gotoCashier() {
  modalsStore.setShow(null);
  router.replace("/cashier");
}

function gotoOperator() {
  modalsStore.setShow(null);
  router.replace("/operators");
}
</script>

<template>
  <div
    class="flex-col relative max-h-modal w-11/12 md:w-3/5 lg:w-2/5 xl:w-4/12 z-50"
    style="
      background-repeat: no-repeat;
      margin: auto;
      border-image: url(&quot;/images/common/cell-2.webp&quot;) 30 30 30 30 fill / 30px 30px 30px
        30px;
      padding: 30px 30px 30px 30px;
    "
  >
    <div
      class="absolute right-0 gap-2"
      style="top: -0px; right: -0px"
      @click="modalsStore.setShow(null)"
    >
      <CloseButton
        width="40"
        height="40"
        idle-image="/images/common/close.webp"
        pressed-image="/images/common/close-pressed.webp"
      />
    </div>
    <div class="flex justify-end pb-3 w-full px-4 text-white font-bold">version: 1.08</div>
    <div class="flex justify-between w-full glow px-4 gap-2 pb-1">
      Full Screen
      <FormCheckRadioGroup
        v-model="customElementsForm.switch"
        name="sample-switch"
        type="switch"
        :options="{ one: '' }"
      />
    </div>
    <div class="flex justify-between w-full glow px-4 pb-1">
      Sound Effects
      <FormCheckRadioGroup
        v-model="customElementsForm.switch"
        name="sample-switch"
        type="switch"
        :options="{ two: '' }"
      />
    </div>
    <div class="flex justify-between w-full glow px-4 pb-1">
      Music
      <FormCheckRadioGroup
        v-model="customElementsForm.switch"
        name="sample-switch"
        type="switch"
        :options="{ three: '' }"
      />
    </div>
    <div />
    <div
      class="flex justify-around items-center w-full glow px-4"
      style="margin-top: 30px; margin-bottom: 0px; padding-bottom: 0px"
    >
      <GlassButton color="red" :shine="false" @click="logout"> LOG OUT </GlassButton>
    </div>
    <div
      v-if="canAccessAgent || canAccessCashier || canAccessOperator"
      class="flex justify-around items-center w-full glow px-4"
      style="margin-top: 10px; margin-bottom: 0px; padding-bottom: 0px"
    >
      <GlassButton v-if="canAccessAgent" :shine="false" @click="gotoAgent"> AGENT </GlassButton>
      <GlassButton v-if="canAccessCashier" :shine="false" @click="gotoCashier">
        CASHIER
      </GlassButton>
      <GlassButton v-if="canAccessOperator" :shine="false" @click="gotoOperator">
        OPERATOR
      </GlassButton>
    </div>
  </div>
</template>

<style scoped>
@media (min-width: 1024px) {
  .about {
    min-height: 100vh;
    display: flex;
    align-items: center;
  }
}
</style>
