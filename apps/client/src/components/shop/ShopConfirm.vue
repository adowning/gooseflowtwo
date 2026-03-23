<script lang="ts" setup>
import { computed, nextTick, onMounted, ref } from "vue";
import { useEventManager } from "@/composables/useEventManager";
import { useAuthStore } from "@/stores/auth.store";
import { useTransactionStore } from "@/stores/transaction.store";
import { useUserStore } from "@/stores/user.store";

const eventBus = useEventManager();
const authStore = useAuthStore();
const userStore = useUserStore();
const depositStore = useTransactionStore();
const { operatorData, getSelectedPaymentMethod, getSelectedProduct } = storeToRefs(depositStore);

const { userWithRelations } = storeToRefs(authStore);

const _cashtag = ref();
const _cashtagName = ref();
const changeStores = ref(false);
const showKeyboard = ref(false);
const showCashAppIframe = ref(false);
const cashAppUrl = ref("");

// Computed storeId that stays in sync with operatorData
const storeId = computed(() => operatorData.value?.id ?? null);

if (userWithRelations?.value?.cashtag !== undefined) {
  _cashtag.value = userWithRelations.value?.cashtag;
}

if (userWithRelations?.value?.cashtagName !== undefined) {
  _cashtagName.value = userWithRelations.value?.cashtagName;
}

const errorMsg = ref("");
const value = ref<any>([]);
const badTag = ref(false);
const badStore = ref(false);
const paymentMethodCorrect = ref(false);
const method = ref();
const _cashtag_field = ref("");
const _cashtagName_field = ref("");

async function setCashtag(val: string) {
  const response: any = await userStore.dispatchUserCashtag(val);
  _cashtag_field.value = "";
  errorMsg.value = "";
  // updateUser() already spreads the response into authStore.userWithRelations
  _cashtag.value = userWithRelations.value?.cashtag ?? response.data?.cashtag ?? response.cashtag;
  // Only proceed if cashtagName is also set
  if (_cashtagName.value) {
    paymentMethodCorrect.value = true;
    // depositStore.depositScreenName = DepositScreenName.CONFIRM
    method.value = 0;
  }
}

async function setCashtagName(val: string) {
  const response: any = await userStore.dispatchUserCashtagName(val);
  _cashtagName_field.value = "";
  errorMsg.value = "";
  // updateUser() already spreads the response into authStore.userWithRelations
  _cashtagName.value =
    userWithRelations.value?.cashtagName ?? response.data?.cashtagName ?? response.cashtagName;
  // Only proceed if cashtag is also set
  if (_cashtagName.value) {
    paymentMethodCorrect.value = true;
    // depositStore.depositScreenName = DepositScreenName.CONFIRM
    method.value = 0;
    console.log("cashtagName", _cashtagName.value);
  }
}

async function setStore(_val: any) {
  if (badStore.value) {
    setTimeout(() => {
      badStore.value = false;
      value.value = [];
      window.focus();
      errorMsg.value = "";
    }, 3000);
    return;
  }

  if (operatorData.value?.acceptedPayments?.includes(getSelectedPaymentMethod.value)) {
    paymentMethodCorrect.value = true;
  } else {
    paymentMethodCorrect.value = false;
  }
  method.value = 0;
}

function isMobileDevice() {
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    !!(
      window as unknown as { Capacitor?: { isNativePlatform: () => boolean } }
    ).Capacitor?.isNativePlatform()
  );
}

async function confirm(_paymentMethod: string) {
  const product = depositStore.getSelectedProduct;
  if (!product) return;

  const methodMap: Record<string, "deposit_cashapp" | "deposit_instore_cash"> = {
    cashapp: "deposit_cashapp",
    INSTORE: "deposit_instore_cash",
  };

  try {
    await depositStore.dispatchInitiateDeposit({
      productId: product.id,
      paidAmount: product.priceInCents,
      cashtag: _cashtag.value,
      method: methodMap[_paymentMethod] ?? "deposit_cashapp",
    });

    if (_paymentMethod === "cashapp" && _cashtag.value) {
      const amount = product.priceInCents / 100;
      const tag = _cashtag.value.startsWith("$") ? _cashtag.value : `$${_cashtag.value}`;
      const url = `https://cash.app/${tag}/${amount}`;

      if (isMobileDevice()) {
        window.location.href = url;
      } else {
        cashAppUrl.value = url;
        showCashAppIframe.value = true;
      }
    } else {
      nextTick(() => {
        eventBus.emit("activeName", "none");
      });
    }
  } catch {
    // Error handled by store
  }
}

onMounted(async () => {
  if (depositStore.operatorData?.acceptedPayments?.includes(getSelectedPaymentMethod.value)) {
    paymentMethodCorrect.value = true;
  }
  console.log(getSelectedPaymentMethod.value);
});
</script>

<template>
  <div
    v-if="userWithRelations !== null"
    class="flex flex-col items-end justify-between"
    style="min-height: 400px"
  >
    <!-- DEBUG: paymentMethod={{ getSelectedPaymentMethod }}, cashtag={{ _cashtag }}, storeId={{ storeId }}, userCashtag={{ userWithRelations?.cashtag }} -->
    <div v-if="getSelectedPaymentMethod === 'CASH_APP'">
      <div v-if="!_cashtag || !_cashtagName">
        <div class="mx-auto mt-6 flex flex-col justify-center">
          <h3
            id="words"
            class="glow text-xsmall mb-2 w-full px-6 text-white"
            style="font-size: 18px"
          >
            {{
              !_cashtag
                ? "Enter the cashtag your deposit will be coming from"
                : "Enter your name for the cashtag"
            }}
          </h3>
          <div
            v-if="badTag"
            style="color: red; font-size: 18px; font-weight: 600; margin: auto; padding-bottom: 4px"
          >
            {{ errorMsg }}
          </div>

          <div
            v-else
            style="color: red; font-size: 18px; font-weight: 600; margin: auto; padding-bottom: 4px"
          >
            &nbsp;
          </div>

          <!-- Cashtag input (shown when cashtag is missing) -->
          <div v-if="!_cashtag">
            <input
              ref="inputEl"
              v-model="_cashtag_field"
              class="futex-cell-3 mt-12"
              style="
                font-size: 28px;
                color: white;
                padding: 8px;
                background-color: black;
                border-style: solid;
                border-radius: 10px;
                border-color: white;
                border-width: 1px;
                width: 70vw;
                margin: auto;
                margin-top: 12px;
              "
              placeholder="Cashtag (e.g. $username)"
            />
            <div
              class="mx-16 mb-12 flex flex-row justify-center"
              style="margin-bottom: 10px; margin-top: 16px"
            >
              <div @click="setCashtag(_cashtag_field)">
                <GlassButton :disabled="_cashtag_field.length < 4 || badTag === true" color="green">
                  Submit Cashtag
                </GlassButton>
              </div>
            </div>
          </div>

          <!-- CashtagName input (shown when cashtagName is missing) -->
          <div v-if="!_cashtagName">
            <input
              ref="inputEl2"
              v-model="_cashtagName_field"
              class="futex-cell-3 mt-12"
              style="
                font-size: 28px;
                color: white;
                padding: 8px;
                background-color: black;
                border-style: solid;
                border-radius: 10px;
                border-color: white;
                border-width: 1px;
                width: 70vw;
                margin: auto;
                margin-top: 12px;
              "
              placeholder="Name for cashtag"
            />
            <div
              class="mx-16 mb-12 flex flex-row justify-center"
              style="margin-bottom: 10px; margin-top: 16px"
            >
              <div @click="setCashtagName(_cashtagName_field)">
                <GlassButton
                  :disabled="_cashtagName_field.length < 2 || badTag === true"
                  color="green"
                >
                  Submit Name
                </GlassButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        v-if="
          _cashtag !== null &&
          _cashtag !== undefined &&
          _cashtag !== '' &&
          _cashtagName !== null &&
          _cashtagName !== undefined &&
          _cashtagName !== '' &&
          storeId !== null &&
          getSelectedPaymentMethod === 'CASH_APP'
        "
        class="flex flex-col"
      >
        <div
          v-if="showCashAppIframe"
          class="flex flex-col items-center w-full"
          style="margin-top: 10px"
        >
          <div class="glow font-small my-2" style="font-size: medium">
            Complete your payment in CashApp
          </div>
          <iframe
            :src="cashAppUrl"
            style="width: 100%; max-width: 400px; height: 500px; border: none; border-radius: 12px"
            allow="payment"
          />
        </div>
        <template v-else class="onacona">
          <div class="glow font-small my-2" style="font-size: medium">
            Click confirm to be taken to cashapp
          </div>
          <div
            class="margin-auto text-align-center mx-3 flex flex-row justify-start pt-2"
            style="
              height: 80px;
              background: url(&quot;/images/input.avif&quot;) no-repeat;
              background-size: 100% 100%;
              background-position: center;
              padding: 18px;
            "
          >
            <div
              class="text-align-center flex flex-row items-center justify-between pt-1"
              style="margin: auto"
            >
              <img
                src="/images/shop/shopcoin.avif"
                style="color: white; width: 35px; height: 35px"
              />
              <div class="bungee mt-0" style="font-weight: 700; font-size: x-large; color: white">
                <h4 class="bungee" style="font-size: x-large">
                  &nbsp;&nbsp;{{ getSelectedProduct?.amountToReceiveInCredits }}
                </h4>
              </div>

              <div class="grow-1 flex" style="width: 15px" />
              <div />
              <img src="/images/shop/shoparrow.avif" style="width: 20px; height: 20px" />
              <div style="width: 15px; font-weight: 700" />
              <div
                class="text-align-center mt-0"
                style="font-weight: 700; font-size: small; color: white"
              >
                {{ userWithRelations.cashtagName }}
              </div>
            </div>
          </div>
          <h3
            class="margin-auto mt-2 text-center onacona text-white"
            style="font-size: 18px; font-weight: 500"
          >
            Amount due:
          </h3>
          <div>
            <h1 class="margin-auto glow my-1 text-center text-green-500" style="font-size: 32px">
              ${{ getSelectedProduct ? getSelectedProduct.priceInCents / 100 : 0 }}.00
            </h1>
          </div>
          <div
            class="margin-auto w-100% mb-12 mt-3 flex flex-row justify-center"
            style="
              margin: auto;
              margin-bottom: 89px;
              margin-top: 16px;
              width: 100%;
              justify-content: center;
              height: 40px;
            "
          >
            <div class="flex flex-col w-full items-center gap-3">
              <!-- <GlassButton color="green"
                style="margin: auto; margin-bottom: 12px; max-width: 130px; font-size: 24px; font-weight: 700; padding: 8px 18px">
                Confirm
                <span class="loading loading-spinner loading-lg" />
              </GlassButton> -->
              <div
                class="max-w-1/2 m-auto justify-center items-center align-center w-[100%]"
                style="display: flex; justify-content: center"
              >
                <GlassButton
                  :shine="true"
                  @click="confirm('cashapp')"
                  class="flex w-[%100] mx-auto"
                >
                  Confirm
                </GlassButton>
              </div>
              <div
                class="color-white-900 flex text-center"
                style="
                  line-height: 1;
                  color: white;
                  font-size: 15px;
                  font-weight: 700;
                  margin: auto;
                  width: 80vw;
                "
              >
                <span
                  >Purchase will be applied to the account with cashtag
                  <span style="color: yellow; line-height: 1.8"
                    >${{ userWithRelations.cashtag }}</span
                  >
                </span>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <div v-if="getSelectedPaymentMethod === 'INSTORE_CASH'">
      <div
        v-if="
          storeId == null ||
          storeId.length === 0 ||
          storeId === undefined ||
          (changeStores === true && paymentMethodCorrect === false)
        "
      >
        <div class="mx-auto flex flex-col justify-start">
          <h3
            v-if="changeStores === false"
            id="words"
            class="glow text-small mb-2 w-full text-pretty text-white"
            style="font-size: 24px"
          >
            Cannot find a store associated with this account. <br />Please enter a valid store id
          </h3>
          <h3
            v-if="changeStores === true"
            id="words"
            class="glow text-small mb-2 w-full text-pretty text-white"
            style="font-size: 24px"
          >
            <br />Please enter a valid store id
          </h3>
          <div
            v-if="badStore"
            style="color: red; font-size: 18px; font-weight: 600; margin: auto; padding-bottom: 4px"
          >
            {{ errorMsg }}
          </div>
          <div
            v-else
            style="color: red; font-size: 18px; font-weight: 600; margin: auto; padding-bottom: 4px"
          >
            &nbsp;
          </div>
          <div class="m-auto flex" />
          <div class="m-auto flex">
            <input
              :value="value.join('')"
              @focus="showKeyboard = true"
              @complete="setStore(value)"
            />
          </div>
        </div>
      </div>

      <div
        v-if="
          getSelectedPaymentMethod === 'INSTORE_CASH' &&
          storeId !== null &&
          changeStores === false &&
          !depositStore.operatorData?.acceptedPayments?.includes('INSTORE_CASH') &&
          paymentMethodCorrect === false
        "
      >
        <div class="mx-auto flex flex-col justify-start">
          <h3
            id="words"
            class="glow text-small mb-2 w-full text-pretty text-white"
            style="font-size: 24px"
          >
            Your current active store/agent does not accept in store payments. Do you want to change
            your active store to a new store?
          </h3>
        </div>
        <div
          class="mx-16 mb-12 flex flex-row justify-center gap-3"
          style="margin-bottom: 150px; margin-top: 16px"
        >
          <div @click="eventBus.emit('selectPayment')">
            <GlassButton color="red"> No </GlassButton>
          </div>
          <div @click="changeStores = true">
            <GlassButton color="green"> Yes </GlassButton>
          </div>
        </div>
      </div>

      <div
        v-if="
          getSelectedPaymentMethod === 'INSTORE_CASH' &&
          storeId !== null &&
          depositStore.operatorData?.acceptedPayments?.includes('INSTORE_CASH') &&
          paymentMethodCorrect === true
        "
        class="flex flex-col justify-start"
      >
        <div class="futex-cell">
          Once submitted the order will remain pending until a cashier at the store confirms payment
        </div>
        <div
          class="margin-auto text-align-center mx-3 flex flex-row justify-start pt-2"
          style="
            height: 80px;
            background: url(&quot;/images/input.avif&quot;) no-repeat;
            background-size: 100% 100%;
            background-position: center;
            padding: 18px;
          "
        >
          <div
            class="h-100 text-align-center flex flex-row items-center justify-between pt-5"
            style="margin: auto"
          >
            <img src="/images/shop/shopcoin.avif" style="color: white; width: 35px; height: 35px" />
            <div class="bungee mt-0" style="font-weight: 700; font-size: x-large; color: white">
              <h4 class="bungee" style="font-size: x-large">
                &nbsp;&nbsp;{{ getSelectedProduct?.priceInCents }}
              </h4>
            </div>

            <div class="grow-1 flex" style="width: 15px" />
            <div />
            <img src="/images/shop/shoparrow.avif" style="width: 20px; height: 20px" />
            <div style="width: 15px; font-weight: 700" />
            <div
              class="text-align-center mt-0"
              style="font-weight: 700; font-size: x-large; color: white"
            >
              {{ userWithRelations?.name }}
            </div>
          </div>
        </div>
        <h3
          class="margin-auto mb-2 text-center text-white"
          style="font-size: 18px; font-weight: 500"
        >
          Amount due:
        </h3>
        <div>
          <h1 class="margin-auto glow mb-2 text-center text-white" style="font-size: 32px">
            ${{ getSelectedProduct?.priceInCents }}
          </h1>
        </div>
        <div
          class="margin-auto w-100% mb-12 mt-4 flex flex-row justify-center"
          style="
            margin: auto;
            margin-bottom: 89px;
            margin-top: 16px;
            width: 100%;
            justify-content: center;
            height: 40px;
            display: flex;
            justify-content: center;
          "
        >
          <div
            @click="confirm('INSTORE')"
            style="display: flex; justify-content: center; width: 100%"
          >
            <GlassButton color="green" :shine="true">
              Confirm
              <span class="loading loading-spinner loading-lg" />
            </GlassButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
