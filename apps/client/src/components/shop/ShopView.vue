<script setup lang="ts">
import type { Product } from "@cashflow/api";
import { onMounted, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { useAuthStore } from "@/stores/auth.store";
import { useModalsStore } from "@/stores/modal.store";
import { DepositScreenName, useTransactionStore } from "@/stores/transaction.store";

const eventBus = useEventManager();
const activeName = ref("selectProduct");

eventBus.on("activeName", (val: string) => {
  activeName.value = val;
  if (val === "none") close();
});

const target = ref();
const authStore = useAuthStore();
const depositStore = useTransactionStore();
const modalsStore = useModalsStore();

const { userWithRelations } = storeToRefs(authStore);

const { dispatchOperatorData, depositScreenName } = depositStore;

const closePressed = ref(false);
const products = ref();
const pendingTransaction = ref();

export interface ProductWithSelected extends Product {
  selected: false;
}

const selectedProduct = ref<ProductWithSelected>({
  amountToReceiveInCredits: 0,
  bonusSpins: 0,
  selected: false,
  title: "",
  url: "",
  priceInCents: 0,
  bonusTotalInCredits: 0,
  totalDiscountInCents: 0,
  bestValue: false,
  id: "",
  isActive: false,
  isFeatured: false,
  image: "",
  targeting: "all",
  minDeposits: 0,
  availability: "both",
  themeColor: "purple",
  createdAt: new Date(),
  updatedAt: new Date(),
  operatorId: "",
});

async function close() {
  await depositStore.dispatchUserTransactionHistory();
  target.value?.classList.add(`animate__animated`, "animate__fadeOut");
  setTimeout(() => {
    modalsStore.close();
    eventBus.emit("shopOpen", false);
  }, 500);
}

async function cancelBalanceTransactions() {
  if (pendingTransaction.value?.id) {
    await depositStore.dispatchCancelPending(pendingTransaction.value.id);
  }
  activeName.value = "selectProduct";
}

onMounted(async () => {
  await depositStore.dispatchUserTransactionHistory();
  await dispatchOperatorData();

  products.value = depositStore.getOperatorData?.products;

  for (const item of depositStore.depositHistory) {
    if (item.status === "pending") {
      activeName.value = "pendingTransaction";
      pendingTransaction.value = item;
    }
  }
});
</script>

<template>
  <div ref="target" class="shop-modal-container animate__animated animate__fadeIn overflow-hidden">
    <div class="shop-modal-content flex flex-col items-center justify-start overflow-hidden">
      <div
        class="mt-3 flex w-full flex-row items-center justify-center"
        style="
          max-width: 480px;
          margin-top: 4px;
          margin-bottom: 0px;
          padding: 0px;
          background-color: transparent;
        "
      >
        <div class="pt-0 flex flex-row align-center justify-around w-full" style="font-size: 50px">
          <div v-if="activeName !== 'selectProduct'" class="flex w-1/3 mt-7 pl-2 float">
            <img
              src="/images/filterbar/side-arrow-prev.avif"
              style="height: 30px; z-index: 999"
              @click="
                depositScreenName === DepositScreenName.SELECT_PAYMENT
                  ? (depositScreenName = DepositScreenName.SELECT_PRODUCT)
                  : depositScreenName === DepositScreenName.CONFIRM
                    ? (depositScreenName = DepositScreenName.SELECT_PAYMENT)
                    : (depositScreenName = DepositScreenName.SELECT_PRODUCT)
              "
            />
          </div>
          <div v-else class="flex w-1/3"></div>

          <div class="flex w-1/3 mr-8">
            <AuroraText> DEPOSIT </AuroraText>
          </div>
          <div class="flex w-1/3"></div>
        </div>
        <div class="absolute right-0 top-1 flex">
          <img
            :src="`${closePressed ? '/images/common/close.webp' : '/images/common/close.webp'}`"
            style="z-index: 999; width: 40px; height: 40px; right: 0px; top: 0px"
            @click="close()"
          />
        </div>
      </div>
      <img
        src="/images/shop/store-banner.webp"
        style="z-index: 899; width: 85vw; height: 100px; right: 0px; top: 0px"
      />
      <div
        v-if="userWithRelations !== undefined && products !== undefined && products.length > 0"
        class="min-h-100 w-100 flex flex-col items-center justify-center"
        style="max-width: 100%"
      >
        <div class="flex w-full items-center justify-stretch px-1" style="width: 100vw">
          <!-- <div class="top-13 absolute left-12 flex">
            <img
              v-if="activeName !== 'selectProduct'"
              src="/images/filterbar/side-arrow-prev.avif"
              style="height: 30px; z-index: 999"
              @click="
                activeName === 'selectPayment'
                  ? (activeName = 'selectProduct')
                  : activeName === 'shopConfirm'
                    ? (activeName = 'selectPayment')
                    : (activeName = 'selectProduct')
              "
            />
          </div> -->
          <div
            style="margin: auto; font-size: 36px"
            class="glow flex items-center justify-center py-5 pl-5"
          />
        </div>
        <div v-if="activeName === 'pendingTransaction'">
          <div
            class="glow text-small my-3 flex w-full items-start justify-start py-3 text-white"
            style="font-size: 18px"
          >
            <div class="margin-auto flex items-center align-ceter justify-center">
              You already have a pending balance transaction. Would you like to cancel it?
            </div>
          </div>
          <div
            class="mx-16 mb-12 flex flex-row justify-center gap-3"
            style="margin-bottom: 150px; margin-top: 16px"
          >
            <div @click="close()">
              <GlassButton color="red" :shine="false"> No </GlassButton>
            </div>
            <div @click="cancelBalanceTransactions()">
              <GlassButton color="green" :shine="false"> Yes </GlassButton>
            </div>
          </div>
        </div>
        <div v-else>
          <div
            v-if="
              depositStore.depositScreenName == DepositScreenName.SELECT_PRODUCT &&
              depositStore.getProducts !== undefined
            "
          >
            <SelectProduct :current-user="userWithRelations" />
          </div>

          <div v-if="depositStore.depositScreenName == DepositScreenName.SELECT_PAYMENT">
            <SelectPayment :current-user="userWithRelations" />
          </div>

          <div v-if="activeName === 'enterStoreId'">
            <StoreId :current-user="userWithRelations" />
          </div>
          <div v-if="depositStore.depositScreenName == DepositScreenName.CONFIRM">
            <ShopConfirm :selected-product="selectedProduct" :current-user="userWithRelations" />
          </div>
        </div>

        <!-- <div class="mx-12 flex flex-row justify-between"></div> -->
      </div>
      <div
        style="
          position: absolute;
          bottom: 2%;
          padding-bottom: 10px;
          left: 15px;
          width: 92%;
          height: 115px;
          z-index: -1;
          /* margin-left: 8px; */
          /* margin-top: 40px; */
          background-position-y: top;
          background-size: 92vw 115px;
          background: url(&quot;/images/shop/gold-bottom2.avif&quot;);
        "
      />
    </div>
  </div>
</template>

<style scoped>
/* Shop Modal Container - Positions relative to app-content on desktop */
.shop-modal-container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 2px;
}

/* Modal Content - The actual styled modal box */
.shop-modal-content {
  width: 100%;
  max-width: 480px;
  height: 100%;
  margin: auto;
  padding: 20px;
  background-repeat: no-repeat;
  background-size: 100% 100%;
  border-image: url("/images/common/cell-2.webp") 20 20 20 20 fill / 20px 20px 20px 20px;
  z-index: 9999;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.7s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.Tabs__nav {
  background-color: transparent !important;
  color: transparent !important;
}

.glow {
  font-size: 30px;
  font-weight: 800;
  color: #fff;
  text-align: end;
  /* text-shadow:  #FC0 1px 0 10px; */
  text-shadow:
    0px 0px 10px #fff,
    0 0 20px #c74dff,
    0 0 30px #720fc4;
}

.not-glow {
  font-size: 18px;
  font-weight: 900;
  color: #fff;
  text-align: center;
  /* -webkit-animation: glow 1s ease-in-out infinite alternate;
  -moz-animation: glow 1s ease-in-out infinite alternate;
  animation: glow 1s ease-in-out infinite alternate; */
}
</style>
