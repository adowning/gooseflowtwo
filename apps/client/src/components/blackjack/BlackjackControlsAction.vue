<template>
  <div
    class="relative z-10 mt-[14px] flex flex-col items-center text-center text-[24px] font-black text-white [text-shadow:0_4px_4px_rgba(0,0,0,0.25)]"
  >
    MAKE A DECISION
    <div class="mt-[3px] flex text-[14px] font-semibold">
      TIME REMAINING
      <span class="ml-[5px] flex w-[38px] text-[#ffd600]">
        {{ parseFloat(blackjackTimer.toString()).toFixed(2) }}s
      </span>
    </div>

    <div
      class="absolute top-9.25 left-1/2 z-[-1] h-23.75 w-117.5-translate-x-1/2 bg-[url('@/assets/img/blackjack/action-blackjack.webp')] bg-cover bg-center bg-no-repeat px-5"
    >
      <div class="flex h-full w-full items-center justify-between">
        <template v-if="table.playersPos === 'all'">
          <button class="group h-14.75 w-[calc(50%-4px)] p-px" @click="$emit('insurance', true)">
            <div class="absolute inset-0 bg-[#214059]" :style="{ clipPath: clipPathPolygon }"></div>
            <div
              class="relative flex h-full w-full items-center justify-center bg-[#061724] text-white transition-colors group-hover:bg-[#092134]"
              :style="{ clipPath: clipPathPolygon }"
            >
              <svg class="mr-1.75 fill-[#00ffc2]" width="15" height="17" viewBox="0 0 15 17">
                <path
                  d="M6.72515 1.38565C6.87264 1.16442 6.81069 0.865324 6.58746 0.720892L5.59163 0.0765408C5.37269 -0.0651261 5.08055 -0.00460695 4.9359 0.212359L3.70282 2.06194L5.63139 3.02621L6.72515 1.38565Z"
                />
                <path
                  d="M8.41887 4.42046L9.32163 3.06631C9.46912 2.84509 9.40717 2.54599 9.18394 2.40156L8.18811 1.7572C7.96917 1.61554 7.67703 1.67606 7.53238 1.89302L6.4903 3.45616L8.41887 4.42046Z"
                />
                <path
                  d="M8.63535 6.81909L9.50852 7.20716C9.72075 7.30147 9.97005 7.22915 10.0989 7.03593L11.7138 4.61354C11.8613 4.39232 11.7993 4.09322 11.5761 3.94879L10.7853 3.43708C10.5664 3.29541 10.2742 3.35593 10.1296 3.57289L8.43224 6.11889C8.26836 6.36482 8.3653 6.69907 8.63535 6.81909Z"
                />
                <path
                  d="M13.9689 5.4977L13.1781 4.98603C12.9592 4.84436 12.6671 4.90488 12.5224 5.12184L11.0744 7.29392C10.9104 7.53981 11.0074 7.87407 11.2774 7.99409L12.1506 8.38216C12.3628 8.47646 12.6121 8.40418 12.741 8.21093L14.1066 6.16243C14.2541 5.94127 14.1921 5.64217 13.9689 5.4977Z"
                />
                <path
                  d="M12.3437 9.37601C12.3436 9.37601 12.3436 9.37601 12.3436 9.37601C12.1424 9.37601 11.947 9.3345 11.7629 9.25265L7.30735 7.27246H7.00606L9.00894 11.2782C9.13011 11.5206 9.0255 11.8167 8.77487 11.9277C8.54011 12.0316 8.26485 11.9222 8.15004 11.6926L5.93995 7.27246H3.90022C3.64349 7.27246 3.42258 7.07517 3.41051 6.81872C3.3976 6.54492 3.61578 6.3189 3.88674 6.3189H6.89821C7.05761 6.3189 7.20649 6.23921 7.29492 6.10657L7.58661 5.66902C7.7457 5.43041 7.65962 5.10635 7.40312 4.9781L3.54597 3.04953C3.33092 2.942 3.06942 3.01145 2.93605 3.21151L0.742196 6.50233C0.630629 6.66965 0.636065 6.889 0.755768 7.0506L4.26985 11.7946C4.35472 11.9091 4.38387 12.0557 4.34928 12.194L3.47741 15.6814C3.40218 15.9823 3.62979 16.2738 3.93995 16.2738H11.1507C11.414 16.2738 11.6275 16.0604 11.6275 15.797V13.2523C11.6275 13.0931 11.7069 12.9445 11.8392 12.856C11.8392 12.856 11.9588 12.776 12.1357 12.658C12.9201 12.1351 13.3884 11.2601 13.3884 10.3174V8.92192C13.1203 9.20929 12.7442 9.37601 12.3437 9.37601Z"
                />
              </svg>
              INSURANCE
            </div>
          </button>
          <button class="group h-14.75 w-[calc(50%-4px)] p-px" @click="$emit('insurance', false)">
            <div class="absolute inset-0 bg-[#214059]" :style="{ clipPath: clipPathPolygon }"></div>
            <div
              class="relative flex h-full w-full items-center justify-center bg-[#061724] text-white transition-colors group-hover:bg-[#092134]"
              :style="{ clipPath: clipPathPolygon }"
            >
              <svg class="mr-1.75 fill-[#00ffc2]" width="13" height="18" viewBox="0 0 13 18">
                <path
                  d="M12.0707 5.28109C12.5841 5.28109 13.0004 4.86485 13.0004 4.35139C13.0004 3.83793 12.5841 3.42169 12.0707 3.42169C11.5572 3.42169 11.141 3.83793 11.141 4.35139C11.141 4.86485 11.5572 5.28109 12.0707 5.28109Z"
                />
                <path
                  d="M9.59138 3.42196C10.1048 3.42196 10.5211 3.00572 10.5211 2.49226C10.5211 1.9788 10.1048 1.56256 9.59138 1.56256C9.07792 1.56256 8.66168 1.9788 8.66168 2.49226C8.66168 3.00572 9.07792 3.42196 9.59138 3.42196Z"
                />
                <path
                  d="M7.11207 2.80178C7.62553 2.80178 8.04177 2.38554 8.04177 1.87208C8.04177 1.35862 7.62553 0.942383 7.11207 0.942383C6.59861 0.942383 6.18237 1.35862 6.18237 1.87208C6.18237 2.38554 6.59861 2.80178 7.11207 2.80178Z"
                />
                <path
                  d="M4.63313 4.0414C5.14658 4.0414 5.56282 3.62516 5.56282 3.1117C5.56282 2.59825 5.14658 2.18201 4.63313 2.18201C4.11967 2.18201 3.70343 2.59825 3.70343 3.1117C3.70343 3.62516 4.11967 4.0414 4.63313 4.0414Z"
                />
                <path
                  d="M11.1408 4.35077V8.37946C11.1408 8.55053 11.002 8.68936 10.8309 8.68936C10.6599 8.68936 10.521 8.55053 10.521 8.37946V2.49138H8.66164V7.75966C8.66164 7.93073 8.5228 8.06956 8.35174 8.06956C8.18068 8.06956 8.04184 7.93073 8.04184 7.75966V1.87158H6.18245V7.75966C6.18245 7.93073 6.04361 8.06956 5.87255 8.06956C5.70148 8.06956 5.56265 7.93073 5.56265 7.75966V3.11118H3.70325V10.8587L2.44816 9.14119C2.07628 8.56788 1.3505 8.37574 0.818715 8.70424C0.288788 9.04017 0.157391 9.77277 0.524311 10.3442C0.524311 10.3442 2.54857 13.4079 3.41133 14.7194C4.27409 16.0309 5.67173 17.0566 8.28542 17.0566C12.6129 17.0566 13.0002 13.7147 13.0002 12.718C13.0002 11.7214 13.0002 4.35077 13.0002 4.35077H11.1408Z"
                />
              </svg>
              NO INSURANCE
            </div>
          </button>
        </template>

        <template v-else>
          <button class="group relative h-14.75 flex-1 p-px" @click="$emit('hit')">
            <div class="absolute inset-0 bg-[#214059]" :style="{ clipPath: clipPathPolygon }"></div>
            <div
              class="relative flex h-full w-full items-center justify-center bg-[#061724] px-[15px] text-base font-extrabold text-white transition-colors group-hover:bg-[#092134]"
              :style="{ clipPath: clipPathPolygon }"
            >
              <svg class="mr-1.75 fill-[#00ffc2]" width="15" height="17" viewBox="0 0 15 17">
                <path
                  d="M6.72515 1.38565C6.87264 1.16442 6.81069 0.865324 6.58746 0.720892L5.59163 0.0765408C5.37269 -0.0651261 5.08055 -0.00460695 4.9359 0.212359L3.70282 2.06194L5.63139 3.02621L6.72515 1.38565Z"
                />
                <path
                  d="M8.41887 4.42046L9.32163 3.06631C9.46912 2.84509 9.40717 2.54599 9.18394 2.40156L8.18811 1.7572C7.96917 1.61554 7.67703 1.67606 7.53238 1.89302L6.4903 3.45616L8.41887 4.42046Z"
                />
                <path
                  d="M8.63535 6.81909L9.50852 7.20716C9.72075 7.30147 9.97005 7.22915 10.0989 7.03593L11.7138 4.61354C11.8613 4.39232 11.7993 4.09322 11.5761 3.94879L10.7853 3.43708C10.5664 3.29541 10.2742 3.35593 10.1296 3.57289L8.43224 6.11889C8.26836 6.36482 8.3653 6.69907 8.63535 6.81909Z"
                />
                <path
                  d="M13.9689 5.4977L13.1781 4.98603C12.9592 4.84436 12.6671 4.90488 12.5224 5.12184L11.0744 7.29392C10.9104 7.53981 11.0074 7.87407 11.2774 7.99409L12.1506 8.38216C12.3628 8.47646 12.6121 8.40418 12.741 8.21093L14.1066 6.16243C14.2541 5.94127 14.1921 5.64217 13.9689 5.4977Z"
                />
                <path
                  d="M12.3437 9.37601C12.3436 9.37601 12.3436 9.37601 12.3436 9.37601C12.1424 9.37601 11.947 9.3345 11.7629 9.25265L7.30735 7.27246H7.00606L9.00894 11.2782C9.13011 11.5206 9.0255 11.8167 8.77487 11.9277C8.54011 12.0316 8.26485 11.9222 8.15004 11.6926L5.93995 7.27246H3.90022C3.64349 7.27246 3.42258 7.07517 3.41051 6.81872C3.3976 6.54492 3.61578 6.3189 3.88674 6.3189H6.89821C7.05761 6.3189 7.20649 6.23921 7.29492 6.10657L7.58661 5.66902C7.7457 5.43041 7.65962 5.10635 7.40312 4.9781L3.54597 3.04953C3.33092 2.942 3.06942 3.01145 2.93605 3.21151L0.742196 6.50233C0.630629 6.66965 0.636065 6.889 0.755768 7.0506L4.26985 11.7946C4.35472 11.9091 4.38387 12.0557 4.34928 12.194L3.47741 15.6814C3.40218 15.9823 3.62979 16.2738 3.93995 16.2738H11.1507C11.414 16.2738 11.6275 16.0604 11.6275 15.797V13.2523C11.6275 13.0931 11.7069 12.9445 11.8392 12.856C11.8392 12.856 11.9588 12.776 12.1357 12.658C12.9201 12.1351 13.3884 11.2601 13.3884 10.3174V8.92192C13.1203 9.20929 12.7442 9.37601 12.3437 9.37601Z"
                />
              </svg>
              HIT
            </div>
          </button>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { onBeforeUnmount, ref, watch } from "vue";
import { useAuthStore } from "@/stores/auth.store";
import type { BlackjackTable } from "@/types/blackjack";

// defineProps is a compiler macro, no import needed!
const props = defineProps<{
  table: BlackjackTable;
}>();

defineEmits<{
  (e: "hit"): void;
  (e: "stand"): void;
  (e: "split"): void;
  (e: "double"): void;
  (e: "insurance", value: boolean): void;
}>();

const authStore = useAuthStore();
const { timeDiff } = storeToRefs(authStore);

// A variable for the clip-path to keep the template clean
const clipPathPolygon =
  "polygon(8px 0, calc(100% - 8px) 0, 100% 25%, 100% 75%, calc(100% - 8px) 100%, 8px 100%, 0 75%, 0 25%)";

const blackjackTimer = ref(10);
let blackjackTimerRepeater: number | null = null;

const startTimer = () => {
  const timeEnding = new Date(props.table.game.updatedAt).getTime() + 10000;
  blackjackTimer.value = (timeEnding - (Date.now() + (timeDiff.value || 0))) / 1000;

  if (blackjackTimer.value <= 0) {
    blackjackTimer.value = 0;
  } else {
    blackjackTimerRepeater = requestAnimationFrame(startTimer);
  }
};

watch(
  () => props.table,
  (newTable) => {
    const gameState = newTable.game.state;
    if (gameState === "countdown" || (gameState === "running" && newTable.playersPos !== null)) {
      startTimer();
    }
  },
  { deep: true, immediate: true },
);

onBeforeUnmount(() => {
  if (blackjackTimerRepeater) cancelAnimationFrame(blackjackTimerRepeater);
});
</script>
