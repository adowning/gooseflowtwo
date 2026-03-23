<template>
  <div
    class="relative w-screen h-screen flex items-center justify-center overflow-hidden bg-background-dark text-white font-sans selection:bg-primary/30"
  >
    <!-- Background Effects -->
    <div class="absolute inset-0 z-0">
      <div
        class="absolute inset-0 opacity-20 bg-[url('https://images.unsplash.com/photo-1547447134-cd3f5c716030?q=80&w=1964&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay"
      ></div>
      <div class="absolute -bottom-20 left-1/4 w-96 h-96 bg-primary magic-flare rounded-full"></div>
      <div
        class="absolute -bottom-20 right-1/4 w-96 h-96 bg-magic-pink magic-flare rounded-full"
      ></div>
      <div
        class="absolute inset-0 bg-gradient-to-b from-transparent via-background-dark/40 to-background-dark"
      ></div>
    </div>

    <!-- Dealer Portrait -->
    <div class="absolute top-[5%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
      <div class="relative w-48 h-64 md:w-64 md:h-80 floating">
        <img
          alt="Fantasy Dealer Portrait"
          class="w-full h-full object-cover object-top mask-dealer drop-shadow-2xl rounded-full"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuC7tTyCAfkbRvviWycwMZlmyarFWPxV0xxLwSvg_v4GEsc7mMQX6SGzC7wPB72JCV0BufZoawY8f3Lr1EWoids6uhi1xjT7NJ6dXcGTiM8DK3I53Hecjjucb22GNqf-XQFH0k8FQWUy_5batI2o06cn6hrFEqZPAOuDbyjZ25CWreNA8hbAIRR3XZqmOgDJNzJzENNFuDIsILk7gA_rpjBAZWgMevCtFm5Mg_huIpYK-lN00UBrvV8CGxAa7c-525mP9fcBGJpg91Xx"
          style="
            mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
            -webkit-mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
          "
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-primary/20 to-transparent pointer-events-none"
        ></div>
      </div>
    </div>

    <!-- Poker Table -->
    <div class="relative z-10 w-[95%] max-w-5xl h-[70%] mt-24 perspective-table">
      <div class="table-surface relative w-full h-full">
        <div class="absolute inset-0 -bottom-4 bg-black/50 blur-xl rounded-[150px]"></div>
        <div
          class="absolute inset-0 rounded-[180px] border-[16px] border-table-rim bg-gradient-to-b from-purple-800 via-magenta-600 to-purple-900 shadow-glow-purple ring-8 ring-purple-500/20"
        >
          <div class="absolute inset-4 rounded-[160px] shadow-inner bg-black/40"></div>
          <div
            class="absolute inset-4 rounded-[160px] bg-gradient-to-br from-blue-700 via-blue-600 to-blue-900 border-4 border-blue-500/30 overflow-hidden"
          >
            <div
              class="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"
            ></div>

            <!-- Community Cards -->
            <div
              class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-3 scale-75 md:scale-100"
            >
              <div
                class="w-16 h-24 bg-white rounded-lg border-2 border-gray-200 flex flex-col items-center justify-between p-2 shadow-lg transform -rotate-1"
              >
                <span class="text-black font-bold text-xl self-start">7</span>
                <span class="material-icons text-black text-2xl">eco</span>
                <span class="text-black font-bold text-xl self-end rotate-180">7</span>
              </div>
              <div
                class="w-16 h-24 bg-white rounded-lg border-2 border-gray-200 flex flex-col items-center justify-between p-2 shadow-lg"
              >
                <span class="text-black font-bold text-xl self-start">J</span>
                <span class="material-icons text-black text-2xl">spa</span>
                <span class="text-black font-bold text-xl self-end rotate-180">J</span>
              </div>
              <div
                class="w-16 h-24 bg-white rounded-lg border-2 border-gray-200 flex flex-col items-center justify-between p-2 shadow-lg transform rotate-1"
              >
                <span class="text-red-600 font-bold text-xl self-start">A</span>
                <span class="material-icons text-red-600 text-2xl">favorite</span>
                <span class="text-red-600 font-bold text-xl self-end rotate-180">A</span>
              </div>
              <div
                class="w-16 h-24 bg-white rounded-lg border-2 border-gray-200 flex flex-col items-center justify-between p-2 shadow-lg transform rotate-2"
              >
                <span class="text-red-600 font-bold text-xl self-start">Q</span>
                <span class="material-icons text-red-600 text-2xl">diamond</span>
                <span class="text-red-600 font-bold text-xl self-end rotate-180">Q</span>
              </div>
            </div>

            <!-- Decorative Chips -->
            <div class="absolute top-1/4 left-1/4 scale-75 rotate-12 opacity-90">
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-blue-500 shadow-md"
              ></div>
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-blue-500 absolute -top-1 left-1 shadow-md"
              ></div>
            </div>
            <div class="absolute bottom-1/4 right-1/4 scale-75 -rotate-45 opacity-90">
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-cyan-400 shadow-md"
              ></div>
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-cyan-400 absolute -top-1 left-1 shadow-md"
              ></div>
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-cyan-400 absolute -top-2 left-2 shadow-md"
              ></div>
            </div>
            <div class="absolute top-1/3 right-1/3 scale-50 opacity-80">
              <div
                class="w-10 h-10 rounded-full border-4 border-dashed border-white bg-primary shadow-md"
              ></div>
            </div>
          </div>
        </div>

        <!-- Table Legs -->
        <div
          class="absolute -bottom-16 left-1/4 w-12 h-32 bg-purple-900/80 rounded-b-full blur-sm"
        ></div>
        <div
          class="absolute -bottom-16 right-1/4 w-12 h-32 bg-purple-900/80 rounded-b-full blur-sm"
        ></div>
      </div>
    </div>

    <!-- Magic Particles -->
    <div class="absolute inset-0 pointer-events-none z-30">
      <div
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex justify-around items-center opacity-30"
      >
        <div class="w-1 h-1 bg-white rounded-full animate-pulse"></div>
        <div class="w-2 h-2 bg-primary rounded-full animate-ping delay-700"></div>
        <div class="w-1.5 h-1.5 bg-magic-pink rounded-full animate-bounce"></div>
        <div class="w-1 h-1 bg-white rounded-full animate-pulse delay-1000"></div>
        <div class="w-2 h-2 bg-white rounded-full animate-ping delay-300"></div>
      </div>
    </div>

    <!-- Location Badge -->
    <div class="absolute top-6 right-8 flex flex-col items-end gap-1 z-50">
      <div
        class="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 flex items-center gap-2"
      >
        <span class="material-icons text-sm text-yellow-500">auto_awesome</span>
        <span class="text-xs font-display tracking-widest uppercase">The Void Hall</span>
      </div>
    </div>

    <!-- Home Indicator -->
    <div
      class="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/20 rounded-full z-50"
    ></div>

    <!-- Portrait Mode Warning -->
    <div
      class="fixed inset-0 bg-background-dark z-[100] flex flex-col items-center justify-center text-center p-8 landscape:hidden"
    >
      <span class="material-icons text-6xl text-primary mb-4 animate-bounce">screen_rotation</span>
      <h2 class="font-display text-2xl mb-2">Please Rotate Your Device</h2>
      <p class="text-gray-400">
        This fantasy table experience is designed for landscape orientation.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
// PokerTable - Fantasy themed poker table view
// This component displays a 3D-styled poker table with community cards and magical effects
</script>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&family=Inter:wght@400;600&display=swap");
@import url("https://fonts.googleapis.com/icon?family=Material+Icons");

.bg-background-dark {
  background: radial-gradient(circle at center, #1e1b4b 0%, #020617 100%);
}

.font-sans {
  font-family: "Inter", sans-serif;
}

.font-display {
  font-family: "Cinzel", serif;
}

.perspective-table {
  perspective: 1200px;
}

.table-surface {
  transform: rotateX(45deg);
  transform-style: preserve-3d;
}

.floating {
  animation: floating 3s ease-in-out infinite;
}

@keyframes floating {
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
  100% {
    transform: translateY(0px);
  }
}

.magic-flare {
  filter: blur(40px);
  opacity: 0.3;
}

/* Custom Colors */
.bg-primary {
  background-color: #a855f7;
}

.bg-background-dark {
  background-color: #020617;
}

.bg-background-light {
  background-color: #1e1b4b;
}

.border-table-rim {
  border-color: #7e22ce;
}

.bg-table-felt {
  background-color: #1d4ed8;
}

.bg-magic-pink {
  background-color: #ec4899;
}

.text-primary {
  color: #a855f7;
}

.text-magic-pink {
  color: #ec4899;
}

.selection\:bg-primary\/30::selection {
  background-color: rgba(168, 85, 247, 0.3);
}

/* Shadow utilities */
.shadow-glow-purple {
  box-shadow: 0 0 25px 5px rgba(168, 85, 247, 0.4);
}

.shadow-glow-pink {
  box-shadow: 0 0 20px 2px rgba(236, 72, 153, 0.6);
}

/* Animation delays */
.delay-300 {
  animation-delay: 300ms;
}

.delay-700 {
  animation-delay: 700ms;
}

.delay-1000 {
  animation-delay: 1000ms;
}

/* Landscape media query helper */
@media (orientation: landscape) {
  .landscape\:hidden {
    display: none;
  }
}

/* Material Icons */
.material-icons {
  font-family: "Material Icons";
  font-weight: normal;
  font-style: normal;
  font-size: 24px;
  line-height: 1;
  letter-spacing: normal;
  text-transform: none;
  display: inline-block;
  white-space: nowrap;
  word-wrap: normal;
  direction: ltr;
  -webkit-font-feature-settings: "liga";
  -webkit-font-smoothing: antialiased;
}
</style>
