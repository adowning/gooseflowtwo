<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

// IMPORTANT: Ensure this path matches your project structure or update accordingly
import { useEventManager } from "@/composables/useEventManager";

// ---------------------------------------------------------
// Types & Interfaces
// ---------------------------------------------------------

interface Point {
  x: number;
  y: number;
}

interface AnimationConfig {
  coinTextureUrl: string;
  coinDataUrl: string;
  starBaseUrl: string;
  starCount: number;

  // Animation settings
  coinCount: number;
  spawnDelay: number;
  duration: number;
  animationSpeed: number;
  baseScale: number;

  // Dynamic properties from event
  type: "coin" | "star";
  startPoint?: Point;
  endPoint?: Point; // Explicit end coordinates (optional)
  targetElementId?: string; // ID of the DOM element to fly to (optional)
}

interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
  name?: string;
  filename?: string;
}

// ---------------------------------------------------------
// Default Configuration
// ---------------------------------------------------------

const DEFAULT_CONFIG: AnimationConfig = {
  coinTextureUrl: "https://gameui.cashflowcasino.com/public/CoinRotation-hd.png",
  coinDataUrl: "https://gameui.cashflowcasino.com/public/coinrotation.json",
  starBaseUrl: "https://gameui.cashflowcasino.com/public/stars/star",
  starCount: 4,
  coinCount: 8,
  spawnDelay: 60,
  duration: 800,
  animationSpeed: 30,
  baseScale: 0.4,
  type: "star",
  targetElementId: "xp-target", // Default ID to look for
};

// ---------------------------------------------------------
// Component State
// ---------------------------------------------------------

const canvasRef = ref<HTMLCanvasElement | null>(null);
const eventBus = useEventManager();

// State containers
let ctx: CanvasRenderingContext2D | null = null;
let animationId: number | null = null;
let lastTime = 0;

// Assets
let coinFrames: FrameRect[] = [];
let coinImage: HTMLImageElement | null = null;
const starImages: HTMLImageElement[] = [];

// Physics Objects
let projectiles: Projectile[] = [];
const particles: Particle[] = [];
let currentConfig: AnimationConfig = { ...DEFAULT_CONFIG };

// ---------------------------------------------------------
// Classes
// ---------------------------------------------------------

const PARTICLE_COLORS = ["#ffffff", "#fffbe6", "#ffeebb", "#fff7cc"];

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  color: string;

  constructor(x: number, y: number) {
    this.x = x + (Math.random() - 0.5) * 32;
    this.y = y + (Math.random() - 0.5) * 32;
    this.vx = (Math.random() - 0.5) * 1.5;
    this.vy = (Math.random() - 0.5) * 1.5;
    this.life = 1.0;
    this.decay = 0.03 + Math.random() * 0.05;
    this.size = 2.4 + Math.random() * 6.4;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.1;

    this.color = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)]!;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.rotation += this.rotSpeed;
    this.life -= this.decay;
  }

  draw(context: CanvasRenderingContext2D) {
    if (this.life <= 0) return;

    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.rotation);

    context.globalCompositeOperation = "lighter";
    context.globalAlpha = this.life;

    context.shadowBlur = 8;
    context.shadowColor = this.color;
    context.fillStyle = this.color;

    context.beginPath();
    const s = this.size;
    context.moveTo(0, -s);
    context.quadraticCurveTo(s / 4, -s / 4, s, 0);
    context.quadraticCurveTo(s / 4, s / 4, 0, s);
    context.quadraticCurveTo(-s / 4, s / 4, -s, 0);
    context.quadraticCurveTo(-s / 4, -s / 4, 0, -s);
    context.fill();

    context.fillStyle = "#ffffff";
    context.beginPath();
    context.arc(0, 0, s / 4, 0, Math.PI * 2);
    context.fill();

    context.restore();
  }
}

class Projectile {
  active: boolean = false;
  waiting: boolean = false;
  spawnTime: number = 0;
  type: "coin" | "star" = "coin";

  // Bezier points
  p0: Point = { x: 0, y: 0 };
  p1: Point = { x: 0, y: 0 };
  p2: Point = { x: 0, y: 0 };

  t: number = 0;
  x: number = 0;
  y: number = 0;

  rotation: number = 0;
  rotSpeed: number = 0;
  targetScale: number = 1;
  currentScale: number = 1;

  frameIndex: number = 0;
  frameTimer: number = 0;

  constructor() {
    this.reset();
  }

  activate(delay: number, type: "coin" | "star") {
    this.type = type;
    this.reset();
    this.spawnTime = Date.now() + delay;
    this.waiting = true;
  }

  reset() {
    if (!canvasRef.value) return;
    const canvas = canvasRef.value;

    // 1. Start Point
    if (currentConfig.startPoint) {
      this.p0 = { ...currentConfig.startPoint };
    } else {
      this.p0 = { x: canvas.width - 50, y: canvas.height - 50 };
    }

    this.x = this.p0.x;
    this.y = this.p0.y;

    // 2. End Point Determination
    // Priority: Explicit Config Point > Target Element ID > Fallback Class > Default Fixed
    let targetEl: Element | null = null;

    // A. Check config ID
    if (currentConfig.targetElementId) {
      targetEl = document.getElementById(currentConfig.targetElementId);
    }
    console.log("targetEl", targetEl);
    // B. Fallback: Search for the specific money backing container class
    if (!targetEl) {
      targetEl = document.querySelector(".glow-container");
    }

    if (currentConfig.endPoint) {
      this.p2 = { ...currentConfig.endPoint };
    } else if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      // Target: Far left of the element, centered vertically
      // Adding a small 15px offset so it doesn't clip the exact edge
      this.p2 = {
        x: rect.left + 15,
        y: rect.top + rect.height / 2,
      };
    } else {
      // Fallback if nothing found
      this.p2 = { x: 100, y: 100 };
    }

    // 3. Control Point calculation
    const mx = (this.p0.x + this.p2.x) / 2;
    const my = (this.p0.y + this.p2.y) / 2;

    const dx = this.p2.x - this.p0.x;
    const dy = this.p2.y - this.p0.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Normal vector
    const nx = -dy / dist;
    const ny = dx / dist;

    // Randomize spread
    const spread = (Math.random() - 0.5) * 250;

    this.p1 = {
      x: mx + nx * spread,
      y: my + ny * spread,
    };

    this.t = 0;

    // Rotation Logic
    if (this.type === "star") {
      this.rotation = Math.random() * Math.PI * 2;
      this.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * (0.1 + Math.random() * 0.15);
    } else {
      const rotOptions = [0, Math.PI / 4, Math.PI / 2];
      this.rotation = rotOptions[Math.floor(Math.random() * rotOptions.length)]!;
      this.rotSpeed = 0;
    }

    this.targetScale = currentConfig.baseScale * (0.8 + Math.random() * 0.4);
    this.currentScale = this.targetScale;

    this.frameIndex = 0;
    this.frameTimer = 0;
    this.active = false;
    this.waiting = false;
  }

  update(dt: number, currentTime: number) {
    if (this.waiting) {
      if (currentTime >= this.spawnTime) {
        this.active = true;
        this.waiting = false;
      }
      return;
    }

    if (!this.active) return;

    this.t += dt / currentConfig.duration;

    if (this.t >= 1) {
      this.active = false;
      return;
    }

    const invT = 1 - this.t;
    const invT2 = invT * invT;
    const t2 = this.t * this.t;

    this.x = invT2 * this.p0.x + 2 * invT * this.t * this.p1.x + t2 * this.p2.x;
    this.y = invT2 * this.p0.y + 2 * invT * this.t * this.p1.y + t2 * this.p2.y;

    this.rotation += this.rotSpeed;

    // Exit scale animation
    if (this.t > 0.8) {
      const exitProgress = (this.t - 0.8) / 0.2;
      this.currentScale = this.targetScale * (1 - exitProgress);
    } else {
      this.currentScale = this.targetScale;
    }

    this.frameTimer += dt;

    if (this.frameTimer >= currentConfig.animationSpeed) {
      this.frameTimer = 0;
      if (this.type === "coin") {
        this.frameIndex = (this.frameIndex + 1) % coinFrames.length;
      } else {
        this.frameIndex = (this.frameIndex + 1) % starImages.length;
      }
    }
  }

  draw(context: CanvasRenderingContext2D) {
    if (!this.active) return;
    if (this.currentScale <= 0) return;

    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.rotation);
    context.scale(this.currentScale, this.currentScale);

    if (this.type === "coin") {
      if (coinImage && coinFrames.length > 0) {
        const frame = coinFrames[this.frameIndex];
        if (frame) {
          context.drawImage(
            coinImage,
            frame.x,
            frame.y,
            frame.w,
            frame.h,
            -frame.w / 2,
            -frame.h / 2,
            frame.w,
            frame.h,
          );
        }
      }
    } else if (this.type === "star") {
      if (starImages.length > 0) {
        const img = starImages[this.frameIndex % starImages.length];
        if (img) {
          context.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height);
        }
      }
    }

    context.restore();
  }
}

// ---------------------------------------------------------
// Methods
// ---------------------------------------------------------

const fireAnimation = (payload: Partial<AnimationConfig>) => {
  console.log("firing animation");
  // Merge payload with default config
  currentConfig = { ...DEFAULT_CONFIG, ...payload };

  // Re-initialize projectile pool if count changed
  if (projectiles.length !== currentConfig.coinCount) {
    projectiles = [];
    for (let i = 0; i < currentConfig.coinCount; i++) {
      projectiles.push(new Projectile());
    }
  }

  // Fire projectiles
  for (let i = 0; i < projectiles.length; i++) {
    const randomDelay = Math.random() * 20;
    projectiles[i]!.activate(i * currentConfig.spawnDelay + randomDelay, currentConfig.type);
  }
};

const resize = () => {
  if (canvasRef.value) {
    canvasRef.value.width = window.innerWidth;
    canvasRef.value.height = window.innerHeight;
  }
};

const loadAssets = async () => {
  try {
    const promises: Promise<void>[] = [];

    // 1. Load Coin JSON
    promises.push(
      fetch(DEFAULT_CONFIG.coinDataUrl)
        .then((res) => {
          if (!res.ok) throw new Error(`Failed to load JSON: ${res.statusText}`);
          return res.json();
        })
        .then((data) => {
          let frameArray: any[] = [];
          if (Array.isArray(data.frames)) {
            frameArray = data.frames;
          } else {
            frameArray = Object.keys(data.frames).map((key) => {
              const f = data.frames[key];
              return { name: key, ...(f.frame ? f.frame : f) };
            });
          }

          frameArray.sort((a, b) => {
            const nameA = a.filename || a.name || "";
            const nameB = b.filename || b.name || "";
            const numA = parseInt((nameA.match(/\d+/) || ["0"])[0]);
            const numB = parseInt((nameB.match(/\d+/) || ["0"])[0]);
            return numA - numB;
          });

          coinFrames = frameArray.map((f) => {
            const rect = f.frame || f;
            return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
          });
        }),
    );

    // 2. Load Coin Image
    promises.push(
      new Promise((resolve, reject) => {
        const img = new Image();
        img.src = DEFAULT_CONFIG.coinTextureUrl;
        img.onload = () => {
          coinImage = img;
          resolve();
        };
        img.onerror = () => reject(new Error("Failed to load coin image"));
      }),
    );

    // 3. Load Star Images
    for (let i = 0; i < DEFAULT_CONFIG.starCount; i++) {
      promises.push(
        new Promise((resolve, reject) => {
          const img = new Image();
          img.src = `${DEFAULT_CONFIG.starBaseUrl}${i}.avif`;
          img.onload = () => {
            starImages[i] = img;
            resolve();
          };
          img.onerror = () => reject(new Error(`Failed to load star${i}.avif`));
        }),
      );
    }

    await Promise.all(promises);

    // Initialize pool
    for (let i = 0; i < DEFAULT_CONFIG.coinCount; i++) {
      projectiles.push(new Projectile());
    }

    // Start loop
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  } catch (err) {
    console.error("XP Animation Asset Error:", err);
  }
};

const gameLoop = (timestamp: number) => {
  const dt = timestamp - lastTime;
  lastTime = timestamp;

  if (canvasRef.value && ctx) {
    ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height);

    const currentTime = Date.now();

    // 1. Update/Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (!p) continue;
      p.update();
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else if (ctx) {
        p.draw(ctx);
      }
    }

    let groupX = 0;
    let groupY = 0;
    let activeCount = 0;

    // 2. Update/Draw Projectiles
    projectiles.forEach((p) => {
      p.update(dt, currentTime);
      if (ctx) p.draw(ctx);

      if (p.active && p.currentScale > 0.1) {
        groupX += p.x;
        groupY += p.y;
        activeCount++;
      }
    });

    // 3. Emit Trail Particles
    if (activeCount > 0) {
      const centerX = groupX / activeCount;
      const centerY = groupY / activeCount;
      for (let k = 0; k < 3; k++) {
        particles.push(new Particle(centerX, centerY));
      }
    }
  }

  animationId = requestAnimationFrame(gameLoop);
};

// ---------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------

onMounted(() => {
  if (canvasRef.value) {
    ctx = canvasRef.value.getContext("2d");
    resize();
    window.addEventListener("resize", resize);

    loadAssets();

    // Bind Event Listener
    eventBus.on("xp:increase", fireAnimation);
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", resize);
  if (animationId) cancelAnimationFrame(animationId);

  // Unbind Event Listener
  // Assuming useEventManager has an 'off' or generic cleanup,
  // if not, adjust based on your specific composable implementation
  if (eventBus.off) {
    eventBus.off("xp:increase", fireAnimation);
  }
});
</script>

<template>
  <canvas ref="canvasRef" class="xp-canvas"></canvas>
</template>

<style scoped>
.xp-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 500;
  pointer-events: none; /* Ignore clicks */
  background: transparent;
}
</style>
