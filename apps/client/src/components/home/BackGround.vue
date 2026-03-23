<script setup lang="ts">
// import { useMonitor } from "@/composables/useMonitor";

// const sparks = ref<any[]>([])
// let z = 1
// for (var i = 0; i < 20; i++) {
//   z = z + 1
//   let spark = {
//     top: Math.floor(Math.random() * 90) + 5 + '%',
//     left: Math.floor(Math.random() * 90) + 5 + '%',
//     animationDelay: Math.floor(Math.random() * 5 + z) + 's',
//     image: Math.floor(z)
//   }
//   if (z >= 3) z = 0
//   sparks.value.push(spark)
// }
const stars = ref<any[]>([]);

// Generate stars on mount
onMounted(() => {
  /* Stars Logic */
  const starCount = 7; // Maintain ~20-25 stars on screen

  // Initialize stars pool
  for (let i = 0; i < starCount; i++) {
    stars.value.push({
      id: i,
      top: 0,
      left: 0,
      size: 0,
      src: "",
      animClass: "",
      visible: false,
    });
  }

  // Function to start a single star's lifecycle
  const animateStar = (index: number) => {
    const star = stars.value[index];

    // 1. Randomize Position & Appearance
    // Ensure stars are never more than 1/5th (20%) size of screen close to one another
    const minDistance = 20; // 20% of screen
    let newTop = 0;
    let newLeft = 0;
    let attempts = 0;
    let isTooClose = false;

    do {
      newTop = Math.random() * 100;
      newLeft = Math.random() * 100;
      isTooClose = false;
      attempts++;

      // Check distance against all other visible stars
      for (let i = 0; i < stars.value.length; i++) {
        if (i === index) continue;
        const otherStar = stars.value[i];
        if (!otherStar.visible) continue;

        const dx = newLeft - otherStar.left;
        const dy = newTop - otherStar.top;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < minDistance) {
          isTooClose = true;
          break;
        }
      }
    } while (isTooClose && attempts < 50);

    star.top = newTop;
    star.left = newLeft;

    const sizeMultiplier = Math.random() > 0.8 ? 3 : Math.random() > 0.6 ? 2 : 1;
    star.size = (5 + Math.random() * 10) * sizeMultiplier;

    // Random star image & Type Determination
    const starTypes = [
      "https://gameui.cashflowcasino.com/public/stars/star2.avif",
      "https://gameui.cashflowcasino.com/public/stars/star1.avif",
      "svg-star",
      "svg-star",
    ];

    const typeIndex = Math.floor(Math.random() * starTypes.length);
    star.src = starTypes[typeIndex];

    // 2. Select Animation and Duration based on Type
    // Type 0,1 (<2) -> Fast Spin In/Out (2s)
    // Type 2,3 (>=2) -> Slow Bloat & Spin (8s)
    let animName = "";
    let duration = 0;

    if (typeIndex < 2) {
      animName = "star-fast";
      duration = 2000;
    } else {
      animName = "star-slow";
      duration = 7000;
    }

    // 3. Reset Animation
    star.visible = false;
    star.animClass = "";

    // Force DOM update to reset animation, then start it
    setTimeout(() => {
      star.visible = true;
      star.animClass = animName;

      // 4. Schedule next run based on animation duration + random delay
      // We add a variable delay (0-5s) to spacing
      const nextDelay = Math.random() * 6000;

      setTimeout(() => {
        animateStar(index);
      }, duration + nextDelay);
    }, 50);
  };

  // Start the loops with staggered initial starts
  stars.value.forEach((_, index) => {
    setTimeout(() => {
      animateStar(index);
    }, Math.random() * 6000); // Initial random stagger
  });
});
</script>
<template>
  <!-- <div class="home h-full position absolute"> -->
  <!-- <div class=" relative h-screen w-full flex flex-col max-w-120 mx-auto bg-[#020618] shadow-2xl overflow-hidden"> -->
  <!-- Background Stars (Rendered once, fixed behind content) -->
  <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
    <div
      class="absolute bottom-0 z-0 w-full h-1/4 overflow-hidden rotate-180 pointer-events-none text-primary"
    >
      <svg
        viewBox="0 0 1440 181"
        preserveAspectRatio="none"
        class="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <mask id="path-1-inside-1_footer" fill="white">
          <path d="M0 0H1440V181H0V0Z"></path>
        </mask>
        <path d="M0 0H1440V181H0V0Z" fill="url(#paint0_linear_footer)" fill-opacity="0.22"></path>
        <path
          d="M0 2H1440V-2H0V2Z"
          fill="url(#paint1_linear_footer)"
          mask="url(#path-1-inside-1_footer)"
        ></path>
        <defs>
          <linearGradient
            id="paint0_linear_footer"
            x1="720"
            y1="0"
            x2="720"
            y2="181"
            gradientUnits="userSpaceOnUse"
          >
            <stop stop-color="currentColor"></stop>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
          </linearGradient>
          <linearGradient
            id="paint1_linear_footer"
            x1="0"
            y1="90.5"
            x2="1440"
            y2="90.5"
            gradientUnits="userSpaceOnUse"
          >
            <stop stop-color="currentColor" stop-opacity="0"></stop>
            <stop offset="0.395" stop-color="currentColor"></stop>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
      </svg>
    </div>
    <div
      v-for="(star, index) in stars"
      :key="index"
      class="absolute opacity-60 flex items-center justify-center"
      :style="{
        top: star.top + '%',
        left: star.left + '%',
        width: star.size + 'px',
        height: star.size + 'px',
        animationDelay: star.delay + 's',
      }"
    >
      <img
        v-if="!star.src.includes('svg')"
        :src="star.src"
        class="max-w-full max-h-full object-contain origin-center"
        :class="star.animClass"
        style="filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.3))"
      />
      <div
        v-else
        class="max-w-full max-h-full flex items-center justify-center star-svg-container origin-center"
        :class="star.animClass"
      >
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="w-full h-full">
          <polygon
            points="50,5 63,33 96,36 71,58 78,89 50,73 23,89 29,58 5,36 37,33"
            fill="none"
            stroke="white"
            stroke-width="3"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </div>
  </div>
  <!-- </div> -->

  <!-- <div class="sparkle" style="top: 15%; left: 20%"></div>
    <div class="sparkle" style="top: 25%; left: 40%; animation-delay: 0.5s"></div>
    <div class="sparkle" style="top: 10%; left: 60%; animation-delay: 1s"></div>
    <div class="sparkle-image"
      style="top: 30%; left: 80%; animation-delay: 1.5s; background-image: url('/images/stars/star1.avif')" />

    <div class="sparkle" style="top: 50%; left: 30%; animation-delay: 2s"></div>
    <div class="sparkle-image" style="top: 60%; left: 70%; animation-delay: 2.5s"></div>
    <div class="sparkle-fadeout"
      style="top: 60%; left: 20%; animation-delay: 1.2s; background-image: url('/images/stars/star3.avif')"></div>
    <div class="sparkle-image-turn"
      style="top: 50%; left: 10%; animation-delay: 1.2s; background-image: url('/images/stars/star0.avif')"></div>
    <div class="sparkle" style="top: 70%; left: 50%; animation-delay: 0.7s"></div>
    <div class="sparkle-pop"
      style="top: 70%; left: 50%; animation-delay: 1s; background-image: url('/images/stars/star1.avif')"></div>

    <div class="sparkle" style="top: 90%; left: 80%; animation-delay: 1.7s"></div>
    <div class="sparkle-image"
      style="top: 70%; left: 20%; animation-delay: 1.9s; background-image: url('/images/stars/star1.avif')" />
    <div class="sparkle-image-turn"
      style="top: 40%; left: 30%; animation-delay: 1.9s; background-image: url('/images/stars/star1.avif')" />

    <div class="sparkle-image-turn"
      style="top: 10%; left: 10%; animation-delay: 0.2s; background-image: url('/images/stars/star3.avif')" />
    <div class="sparkle-fadeout"
      style="top: 20%; left: 20%; animation-delay: 0.4s; background-image: url('/images/stars/star2.avif')" />
    <div class="sparkle-image-turn"
      style="top: 40%; left: 40%; animation-delay: 0.5s; background-image: url('/images/stars/star1.avif')" />
    <div class="sparkle-pop"
      style="top: 60%; left: 70%; animation-delay: 0.1s; background-image: url('/images/stars/star2.avif')" /> -->
  <!-- </div> -->
</template>
<style scoped>
.star-fast {
  animation: var(--animate-star-fast);
}

.star-slow {
  animation: var(--animate-star-slow);
}

.star-svg-container {
  width: 100%;
  height: 100%;
}

.star-svg-container svg {
  width: 100%;
  height: 100%;
}

.star-svg-container polygon {
  /* Drastically reduced shadow for a barely visible glow */
  filter: drop-shadow(0 0 4px #bc13fe) drop-shadow(0 0 8px #4b0082);
}

.sparkle-image {
  position: relative;
  width: 34px;
  background-size: cover;
  height: 34px;
  /* border-radius: 50%; */
  /* box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8); */
  animation: sparkle-image 15s infinite;
}

.sparkle-fadeout {
  position: relative;
  width: 64px;
  background-size: cover;
  height: 64px;
  /* border-radius: 50%; */
  /* box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8); */
  animation-timing-function: linear;

  animation: sparkle-fadeout 5s infinite;
}

.sparkle-pop {
  position: relative;
  width: 34px;
  background-size: cover;
  height: 34px;
  /* border-radius: 50%; */
  /* box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8); */
  animation: sparkle-pop 2s infinite;
}

.sparkle-image-turn {
  position: relative;
  width: 54px;
  background-size: cover;
  height: 54px;
  /* border-radius: 50%; */
  /* box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8); */
  animation: sparkle-image-turn 12s infinite;
}

@keyframes sparkle-image {
  0% {
    opacity: 0;
    size: 0;
  }

  90% {
    opacity: 0;
    size: 0;
  }

  92% {
    opacity: 1;
    size: 1;
    /* transform: rotate(140deg); */
  }

  100% {
    opacity: 1;
    size: 1;
    /* transform: rotate(0deg); */
  }
}

@keyframes sparkle-image-turn {
  0% {
    opacity: 0;
    size: 0;
  }

  80% {
    opacity: 0;
    size: 0;
  }

  90% {
    opacity: 0.5;
    size: 0.5;
  }

  91% {
    opacity: 1;
    size: 1;
    /* transform: rotate(140deg); */
    transform: rotate(120deg);
  }

  100% {
    opacity: 0;
    size: 1;
    transform: rotate(220deg);
  }
}

.sparkle-fadeout {
  position: relative;
  width: 64px;
  background-size: cover;
  height: 64px;
  /* border-radius: 50%; */
  /* box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8); */
  /* animation-timing-function: linear; */

  animation: sparkle-fadeout 5s infinite;
}

@keyframes sparkle-pop {
  0% {
    opacity: 0;
    size: 0;
  }

  95% {
    opacity: 0;
    size: 0;
    /* transform: rotate(140deg); */
  }

  100% {
    opacity: 1;
    size: 1;

    /* transform: rotate(0deg); */
  }
}

@keyframes sparkle-fadeout {
  0% {
    opacity: 0;
    size: 0;
  }

  25% {
    opacity: 0.25;
    size: 0.25;
    /* transform: rotate(140deg); */
    /* transform: rotate(20deg); */
  }

  50% {
    opacity: 0.75;
    size: 0.5;
    /* transform: rotate(40deg); */

    /* transform: rotate(140deg); */
  }

  85% {
    opacity: 1;
    size: 1;
    /* transform: rotate(140deg); */
    transform: rotate(60deg);
  }

  100% {
    opacity: 0;
    size: 1;
    transform: rotate(30deg);
  }
}

.sparkle {
  position: relative;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background-color: white;
  box-shadow: 0 0 10px 2px rgba(255, 255, 255, 0.8);
  animation: sparkle 3s infinite;
}

@keyframes sparkle {
  0% {
    opacity: 0;
  }

  50% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}
</style>
