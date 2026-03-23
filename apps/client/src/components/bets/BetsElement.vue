<script setup lang="ts">
import type { User } from "@cashflow/api";
import type { PropType } from "vue";
import { computed } from "vue";
import AvatarImage from "../AvatarImage.vue";

export interface Bet {
  method: string;
  amount: number | { main: number; sideLeft: number; sideRight: number };
  payout: number;
  multiplier: number;
  updatedAt: string | Date;
  users: User | null;
  actions?: string[];
}

// --- Props ---
const props = defineProps({
  bet: {
    type: Object as PropType<Bet>,
    required: true,
  },
});

// --- Dynamic Imports for Icons ---

// --- Helper Functions ---
const betsFormatValue = (value: number): string[] => {
  const formatted = (Math.floor(value / 10) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return formatted.split(".");
};
const betsGetRank = (user: User): string => {
  if (user.roles?.includes("admin")) return "admin";
  if (user.roles?.includes("operator")) return "mod";
  if (user.roles?.includes("partner")) return "partner";
  return "user";
};

const betsGetLevelColor = (user: User): string => {
  const level = user.vipLevel ?? 0;
  if (level >= 100) return "purple";
  if (level >= 76) return "red";
  if (level >= 51) return "orange";
  if (level >= 26) return "green";
  if (level >= 2) return "blue";
  return "default";
};

// --- Computed Properties for Styling and Data ---

const betsGetMethod = computed(() => {
  if (props.bet.method === "duels") return "Dice Duels";
  return props.bet.method.charAt(0).toUpperCase() + props.bet.method.slice(1);
});

const betsGetDate = computed(() => {
  const date = new Date(props.bet.updatedAt).toLocaleString("en-US", {
    hour12: true,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return date.split(",");
});

const betsGetAmount = computed(() => {
  if (props.bet.method === "blackjack" && typeof props.bet.amount === "object") {
    let amount = props.bet.amount.main + props.bet.amount.sideLeft + props.bet.amount.sideRight;
    if (props.bet.actions?.includes("split")) amount += props.bet.amount.main;
    return Math.floor(amount);
  }
  return props.bet.amount as number;
});

const betsGetMultiplier = computed(() => {
  if (["crash", "roll"].includes(props.bet.method)) {
    return betsGetAmount.value > 0 ? props.bet.payout / betsGetAmount.value : 0;
  }
  return props.bet.multiplier / 100;
});
</script>

<template>
  <div class="bets-element">
    <div class="element-game">
      <IconCrash v-if="bet.method === 'crash'" />
      <IconRoll v-else-if="bet.method === 'roll'" />
      <IconBlackjack v-else-if="bet.method === 'blackjack'" />
      <IconDuels v-else-if="bet.method === 'duels'" />
      <IconMines v-else-if="bet.method === 'mines'" />
      <IconTowers v-else-if="bet.method === 'towers'" />
      <IconUnbox v-else-if="bet.method === 'unbox'" />
      <IconBattles v-else-if="bet.method === 'battles'" />
      <span
        :class="{
          'gradient-yellow': bet.method === 'crash',
          'gradient-green': bet.method === 'roll',
          'gradient-blue-dark': bet.method === 'blackjack',
          'gradient-red': bet.method === 'duels',
          'gradient-purple': bet.method === 'mines',
          'gradient-blue': bet.method === 'towers',
          'gradient-pink': bet.method === 'unbox',
          'gradient-orange': bet.method === 'battles',
        }"
        >{{ betsGetMethod }}</span
      >
    </div>
    <div
      class="element-user"
      :class="[
        bet.users === null
          ? 'user-hidden'
          : ['user-' + betsGetRank(bet.users), 'user-' + betsGetLevelColor(bet.users)],
      ]"
    >
      <div class="user-avatar">
        <AvatarImage :image="bet.users?.avatar || undefined" />
      </div>
      <div v-if="bet.users !== null" class="user-username" v-html="bet.users.username"></div>
      <div v-else>Anonymous</div>
    </div>
    <div class="element-time">
      <span>{{ betsGetDate[0] }},</span>{{ betsGetDate[1] }}
    </div>
    <div class="element-wager">
      <img src="@/assets/img/icons/coin.svg" alt="icon" />
      <div class="wager-value">
        <span>{{ betsFormatValue(betsGetAmount)[0] }}</span
        >.{{ betsFormatValue(betsGetAmount)[1] }}
      </div>
    </div>
    <div class="element-multiplier">
      <span :class="{ 'gradient-green': betsGetMultiplier > 0 }"
        >{{ betsGetMultiplier.toFixed(2) }}x</span
      >
    </div>
    <div class="element-payout" :class="{ 'payout-positive': bet.payout / betsGetAmount > 0 }">
      <img src="@/assets/img/icons/coin.svg" alt="icon" />
      <div class="payout-value">
        <span>{{ betsFormatValue(bet.payout)[0] }}</span
        >.{{ betsFormatValue(bet.payout)[1] }}
      </div>
    </div>
  </div>
</template>
<style scoped>
.bets-element {
  width: 100%;
  height: 52px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 35px;
  background-color: #031b2e;
}

.bets-element:nth-child(even) {
  background-color: #051e33;
}

.bets-element .element-game {
  width: 20%;
  display: flex;
  align-items: center;
}

.bets-element .element-game svg {
  margin-right: 10px;
  fill: #bbbfd0;
}

.bets-element .element-game span {
  font-size: 14px;
  font-weight: 700;
}

.bets-element .element-user {
  width: 20%;
  display: flex;
  align-items: center;
  font-size: 14px;
  font-weight: 400;
  color: #bbbfd0;
}

.bets-element .element-users.user-hidden {
  font-style: italic;
}

.bets-element .user-avatar {
  width: 26px;
  height: 26px;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  margin-right: 10px;
  border-radius: 50%;
  border: 1px solid #9e9e9e;
  overflow: hidden;
}

.bets-element .element-users.user-blue .user-avatar {
  border: 1px solid #559ee4;
}

.bets-element .element-users.user-green .user-avatar {
  border: 1px solid #b8e92d;
}

.bets-element .element-users.user-orange .user-avatar {
  border: 1px solid #fca311;
}

.bets-element .element-users.user-red .user-avatar {
  border: 1px solid #ff4e4e;
}

.bets-element .element-users.user-purple .user-avatar {
  border: 1px solid #6953f1;
}

.bets-element .element-users.user-partner .user-avatar {
  border: 1px solid #eca822;
}

.bets-element .element-users.user-mod .user-avatar {
  border: 1px solid #ffb703;
}

.bets-element .element-users.user-admin .user-avatar {
  border: 1px solid #00ffc2;
}

.bets-element .user-avatar .image-image {
  width: 100%;
  height: 100%;
}

.bets-element .user-hidden .user-avatar .image-image {
  width: 100%;
  height: 100%;
}

.bets-element .user-username {
  max-width: 100px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bets-element .element-time {
  width: 20%;
  display: flex;
  align-items: center;
  font-size: 14px;
  font-weight: 400;
  color: #bbbfd0;
}

.bets-element .element-time span {
  margin-right: 4px;
}

.bets-element .element-wager,
.bets-element .element-payout {
  width: 15%;
  display: flex;
  align-items: center;
}

.bets-element .element-payout {
  justify-content: flex-end;
}

.bets-element .element-wager img,
.bets-element .element-payout img {
  width: 18px;
  height: 18px;
  margin-right: 10px;
}

.bets-element .wager-value,
.bets-element .payout-value {
  font-size: 10px;
  font-weight: 600;
  color: #bbbfd0;
}

.bets-element .wager-value span,
.bets-element .payout-value span {
  font-size: 14px;
  font-weight: 800;
}

.bets-element .wager-value span,
.bets-element .payout-positive .payout-value span {
  color: #ffffff;
}

.bets-element .element-multiplier {
  width: 10%;
  display: flex;
  align-items: center;
  font-size: 14px;
  font-weight: 400;
  color: #bbbfd0;
}

@media only screen and (max-width: 950px) {
  .bets-element {
    height: auto;
    position: relative;
    display: grid;
    grid-template-rows: 42px 54px;
    grid-template-columns: 33.33% 33.33% 33.33%;
    padding: 0;
    background: none;
    border-top: 1px solid #0f324e;
  }

  .bets-element:nth-child(even) {
    background: none;
  }

  .bets-element .element-game,
  .bets-element .element-user,
  .bets-element .element-time {
    width: 100%;
    height: 100%;
    justify-content: center;
    background-color: rgba(15, 50, 78, 0.35);
  }

  .bets-element .element-game {
    grid-row: 1;
  }

  .bets-element .element-user {
    grid-column: 1;
    grid-row: 1;
  }

  .bets-element .user-username {
    max-width: 90px;
  }

  .bets-element .element-time {
    grid-column: 2;
    grid-row: 1;
  }

  .bets-element .element-wager,
  .bets-element .element-multiplier,
  .bets-element .element-payout {
    width: 100%;
    height: 100%;
    justify-content: center;
    background-color: rgba(4, 26, 45, 0.5);
  }

  .bets-element .element-wager {
    grid-column: 1;
    grid-row: 2;
  }

  .bets-element .element-multiplier {
    position: relative;
    grid-column: 2;
    grid-row: 2;
  }

  .bets-element .element-multiplier::before {
    content: "";
    width: 1px;
    height: 18px;
    position: absolute;
    top: 50%;
    left: 0;
    transform: translate(0, -50%);
    background-color: #0c324e;
  }

  .bets-element .element-multiplier::after {
    content: "";
    width: 1px;
    height: 18px;
    position: absolute;
    top: 50%;
    right: 0;
    transform: translate(0, -50%);
    background-color: #0c324e;
  }

  .bets-element .element-payout {
    grid-column: 3;
    grid-row: 2;
  }
}

@media only screen and (max-width: 475px) {
  .bets-element .user-username {
    max-width: 85px;
  }

  .bets-element .element-time span {
    display: none;
  }
}
</style>
