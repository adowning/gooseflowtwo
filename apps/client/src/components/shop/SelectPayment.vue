<script lang="ts" setup>
import { ref } from "vue";
import { DepositScreenName, useTransactionStore } from "@/stores/transaction.store";

const depositStore = useTransactionStore();

const method = ref(0);
const cashappSelected = ref(false);
const cashinstore = ref(false);
const hasPendingBalanceTransaction = ref(false);

async function setMethod(_method: number) {
  console.log(_method);
  if (_method === 1) {
    cashappSelected.value = true;
    cashinstore.value = false;
    depositStore.setSelectedPaymentMethod("CASH_APP");
  } else {
    cashappSelected.value = false;
    cashinstore.value = true;
    depositStore.setSelectedPaymentMethod("INSTORE_CASH");
  }
  method.value = _method;
}
</script>

<template>
  <div class="mx-auto flex w-[140%] flex-col items-center justify-center">
    <div
      v-if="!hasPendingBalanceTransaction"
      class="flex flex-col mx-auto items-center justify-center gap-4"
    >
      <div
        :class="`${!depositStore.getOperatorData?.acceptedPayments?.includes('CASH_APP') ? '' : 'grayscale'}`"
        class="color-white relative gap-3 m-auto my-2 flex flex-row justify-start"
        :style="`background-repeat: no-repeat;background-size: 100% 100%; background-image: url(${!cashappSelected ? '/images/shop/shopbar.avif' : '/images/shop/shopbar-selected.avif'});`"
        @click="setMethod(1)"
      >
        <div class="pa-0 flex flex-row items-center" style="width: 20%; min-height: 40px">
          <img
            src="/images/layout/cashappicon.avif"
            class="ml-1 px-0"
            style="width: 40px; height: 40px; margin-left: 8px"
          />
        </div>
        <div class="pa-0 mr-12 flex flex-row items-center" style="min-height: 50px">
          <div style="font-size: 22px; font-weight: 600; padding-bottom: 3px; color: white">
            use cashapp
          </div>
        </div>
      </div>
      <div
        :class="`${!depositStore.getOperatorData?.acceptedPayments?.includes('INSTORE_CASH') ? '' : 'grayscale'}`"
        class="color-white relative gap-3 m-auto my-2 flex flex-row justify-start"
        :style="`background-repeat: no-repeat;background-size: 100% 100%; background-image: url(${!cashinstore ? '/images/shop/shopbar.avif' : '/images/shop/shopbar-selected.avif'});`"
        @click="setMethod(2)"
      >
        <div class="pa-0 flex w-full flex-row items-center" style="width: 20%; min-height: 40px">
          <img
            src="/images/shop/storebag.avif"
            class="ml-1 px-0"
            style="width: 40px; height: 50px; margin-left: 4px"
          />
        </div>
        <div class="pa-0 mr-8 flex flex-row items-center" style="min-height: 40px">
          <div style="font-size: 22px; font-weight: 600; color: white; padding-bottom: 3px">
            pay in store
          </div>
        </div>
        <div class="grow-1 flex" />
        <div
          class="grow-1 pa-0 flex flex-col items-start justify-start"
          style="position: absolute; top: 10px; right: 9px; min-height: 40px"
        >
          <div class="flex flex-col items-end">
            <div
              style="font-size: 12px; line-height: 1; font-weight: 600; font-style: italic"
            ></div>
            <div
              style="
                font-size: 12px;
                line-height: 1;
                font-weight: 700;
                color: lightskyblue;
                text-decoration: underline;
              "
            >
              change
            </div>
          </div>
        </div>
      </div>
      <div class="mb-12 flex w-full flex-row justify-center" style="margin-bottom: 150px">
        <div @click="depositStore.depositScreenName = DepositScreenName.CONFIRM">
          <GlassButton :disabled="method === 0 ? true : false">
            Next
            <span class="loading loading-spinner loading-lg" />
          </GlassButton>
        </div>
      </div>
    </div>
  </div>

  <!-- </div> -->
</template>
