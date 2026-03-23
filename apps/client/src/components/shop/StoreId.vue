<script lang="ts" setup>
import { ref } from "vue";

const authStore = useAuthStore();
const { userWithRelations } = storeToRefs(authStore);
const _storeId = ref();

async function setStoreId(_val: string) {
  if (
    userWithRelations.value?.activeWallet?.creditBalance &&
    userWithRelations.value.activeWallet.creditBalance > 0
  ) {
    // Logic for setting store when balance > 0
  }
}
</script>

<template>
  <div
    v-if="
      userWithRelations?.activeOperatorId === 'dxsxjssj9ecw32z' ||
      userWithRelations?.activeOperatorId === undefined ||
      userWithRelations?.activeOperatorId === ''
    "
  >
    <div class="w-full flex flex-col justify-center">
      <h6 id="words" class="text-h6 mx-auto mb-2 text-white">Please enter the store's Id</h6>
      <div inset>
        <Input
          v-model="_storeId"
          class="justify-center bg-black"
          center
          minlength="4"
          maxlength="15"
          style="
            font-size: 22px;
            background-color: black;
            border-style: solid;
            border-radius: 10px;
            border-color: white;
            border-width: 3px;
            border: 3px solid #4195fc;
            -webkit-border-radius: 14px;
            -moz-border-radius: 14px;
            border-radius: 14px;

            -webkit-box-shadow: 0px 0px 14px #4195fc;
            -moz-box-shadow: 0px 0px 14px #4195fc;
            box-shadow: 0px 0px 14px #4195fc;
          "
        />
      </div>

      <GlassButton
        :disabled="_storeId.length < 4"
        class=""
        style="padding-left: 22px; padding-right: 22px; font-weight: 800; font-size: x-large"
        type="submit"
        @click="setStoreId"
      >
        Next
        <span class="loading loading-spinner loading-lg" />
      </GlassButton>
    </div>
  </div>
</template>
