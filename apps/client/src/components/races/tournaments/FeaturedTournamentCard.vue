<script setup lang="ts">
interface Tournament {
  name: string;
  startDate: string;
}

const props = withDefaults(
  defineProps<{
    tournament: Tournament;
  }>(),
  {
    tournament: () => ({
      name: "Team Races",
      startDate: "29 May 2025, 09:00 AM",
    }),
  },
);
</script>

<template>
  <div
    class="p-1 rounded-xl shadow-2xl text-center relative overflow-hidden"
    style="
      background-size: 120% 100%;
      background-repeat: no-repeat;
      background-position: center;
      background-image: url(&quot;/images/tournaments/team-race-banner-mob.webp&quot;);
    "
  >
    <div
      class="absolute -top-10 -left-10 w-40 h-40 bg-purple-500/30 rounded-full filter blur-2xl opacity-70"
    ></div>
    <div
      class="absolute -bottom-10 -right-10 w-40 h-40 bg-sky-500/30 rounded-full filter blur-2xl opacity-70"
    ></div>

    <div class="relative z-10 pt-3 flex justify-center flex-col items-center">
      <h3
        class="flex pt-2 text-sm max-w-30 font-semibold uppercase tracking-wider text-purple-300 mb-1"
      >
        {{ tournament.name }}
      </h3>
      <h2 class="text-2xl md:text-4xl font-bold text-white mb-2 leading-tight">
        RACE TOGETHER,<br />WIN TOGETHER!
      </h2>

      <div class="flex justify-center items-center my-4 space-x-4">
        <div class="text-center">
          <div class="text-2xl md:text-3xl font-bold text-white my-2 min-h-[50px]"></div>
          <p class="text-sm text-gray-300">Starts</p>
          <p class="text-lg font-semibold text-white">{{ tournament.startDate }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
