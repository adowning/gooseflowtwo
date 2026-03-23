<script setup lang="ts">
import { ref } from "vue";

interface Benefit {
  name: string;
  value: string;
  icon: string;
}

const benefits = ref<Benefit[]>([
  {
    name: "Chips & Gold Packages",
    value: "1.75x",
    icon: "https://images.cashflowcasino.com/vip/vipIcon_PurchaseMultiplier.webp",
  },
  {
    name: "Collection Multiplier",
    value: "3.5x",
    icon: "https://images.cashflowcasino.com/vip/vipIcon_collectionBonus.webp",
  },
  {
    name: "Daily Spin Bonus",
    value: "2x",
    icon: "https://images.cashflowcasino.com/vip/vipIcon_dailySpin.webp",
  },
  {
    name: "Hourly VIP Bonus",
    value: "5,000",
    icon: "https://images.cashflowcasino.com/vip/vipIcon_VipBonus.webp",
  },
  {
    name: "VIP Points Multiplier",
    value: "1.5x",
    icon: "https://images.cashflowcasino.com/vip/vipIcon_VipPointsMultiplier.webp",
  },
]);
</script>

<template>
  <div class="flex items-center justify-center min-h-screen bg-gray-900 bg-opacity-80">
    <div
      class="relative w-full max-w-sm h-[80vh] max-h-[700px] vip-panel-bg p-4 pt-12 pb-10 flex flex-col mt-14"
    >
      <button class="absolute top-0 right-0 z-20 close-button"></button>

      <div class="absolute -top-14 left-1/2 -translate-x-1/2 w-[80%] h-28 z-10">
        <img
          src="https://images.cashflowcasino.com/vip/tierUpBadgeRibbon.webp"
          class="w-full h-full object-contain"
          alt="Tier Ribbon"
        />
      </div>

      <div class="relative z-0 flex-grow flex flex-col mt-4 space-y-4 min-h-0">
        <div class="bg-black bg-opacity-40 rounded-xl p-3 border-2 border-purple-400">
          <h2 class="text-center text-xl font-bold text-yellow-300 text-shadow-soft">
            Reach the next Tier!
          </h2>
          <div class="relative w-full h-10 mt-2 flex items-center">
            <div class="progress-bar-frame">
              <div class="progress-bar-fill" style="width: 50%"></div>
            </div>
            <div
              class="absolute right-0 -mr-2 w-12 h-12 flex items-center justify-center number-badge-bg"
            >
              <span
                class="font-lilita text-2xl text-white text-shadow-hard"
                style="transform: translateY(-2px)"
                >2</span
              >
            </div>
          </div>
          <p class="text-center text-xs text-white mt-2 flex items-center justify-center">
            Earn VIP points by spinning or purchasing!
            <img
              src="https://images.cashflowcasino.com/vip/infoBtn.webp"
              class="w-4 h-4 ml-1"
              alt="Info"
            />
          </p>
        </div>

        <div
          class="bg-black bg-opacity-40 rounded-xl p-3 border-2 border-purple-400 flex-grow flex flex-col min-h-0"
        >
          <h3 class="text-center text-lg font-bold text-yellow-300 mb-2 text-shadow-soft">
            Tier 1 Benefits
          </h3>
          <div class="flex-grow overflow-y-auto benefits-scrollbar pr-2">
            <ul class="space-y-2">
              <template v-for="(benefit, index) in benefits" :key="benefit.name">
                <li class="flex items-center space-x-4">
                  <img :src="benefit.icon" class="w-14 h-14" :alt="benefit.name" />
                  <div class="flex-grow">
                    <p class="font-bold text-base">{{ benefit.name }}</p>
                    <p class="font-black text-2xl text-yellow-300 font-lilita tracking-wider">
                      {{ benefit.value }}
                    </p>
                  </div>
                </li>
                <li v-if="index < benefits.length - 1">
                  <img
                    src="https://images.cashflowcasino.com/vip/vipBenefitsDivider.webp"
                    class="w-full h-auto"
                    alt="Divider"
                  />
                </li>
              </template>
            </ul>
          </div>
        </div>
      </div>

      <div
        class="absolute bottom-2 left-8 -translate-x-1/2 w-5/6 h-12 z-10"
        style="transform: translateY(50%)"
      >
        <button class="w-full h-full awesome-button"></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Montserrat:wght@700;900&family=Lilita+One&display=swap");

.font-lilita {
  font-family: "Lilita One", cursive;
}

.vip-panel-bg {
  background-image: url("https://images.cashflowcasino.com/vip/vipBenefitsBG.webp");
  background-size: 100% 100%;
  background-repeat: no-repeat;
  color: white;
}

.awesome-button {
  background-image: url("https://images.cashflowcasino.com/vip/vipAwesomeBtn.webp");
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
  transition:
    transform 0.1s ease-in-out,
    background-image 0.1s;
}

.awesome-button:active {
  background-image: url("https://images.cashflowcasino.com/vip/vipAwesomeBtnPressed.webp");
  transform: scale(0.98);
}

.benefits-scrollbar::-webkit-scrollbar {
  width: 8px;
}

.benefits-scrollbar::-webkit-scrollbar-track {
  background: #4c1d95;
  border-radius: 10px;
}

.benefits-scrollbar::-webkit-scrollbar-thumb {
  background: #fde047;
  border-radius: 10px;
}

.benefits-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #facc15;
}

.text-shadow-hard {
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}
.text-shadow-soft {
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.5);
}

.close-button {
  background-image: url("https://images.cashflowcasino.com/vip/closeBtnGold.webp");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  width: 42px;
  height: 42px;
  transition: transform 0.1s ease-in-out;
}

.close-button:active {
  background-image: url("https://images.cashflowcasino.com/vip/closeBtnGold-pressed.webp");
  transform: scale(0.98);
}

.progress-bar-frame {
  border-style: solid;
  border-width: 15px;
  border-image-source: url("https://images.cashflowcasino.com/vip/vipProgressBarFrame.webp");
  border-image-slice: 30 fill;
  border-image-repeat: stretch;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 2px;
}

.progress-bar-fill {
  height: 100%;
  border-style: solid;
  border-color: transparent;
  border-width: 0 15px;
  border-image-source: url("https://images.cashflowcasino.com/vip/vipProgressBarFill.webp");
  border-image-slice: 0 15 0 15 fill;
  border-image-repeat: stretch;
  border-radius: 9999px;
}

.number-badge-bg {
  background-image: url("https://images.cashflowcasino.com/vip/vipNumberBadge.webp");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}
</style>
