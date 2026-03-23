import { useDebounceFn } from "@vueuse/core";
import { computed, onUnmounted, type Ref, readonly, ref } from "vue";

export type CountdownTimerConfig = {
  duration: number;
  onTick?: (remaining: number) => void;
  onComplete?: () => void;
  autoStart?: boolean;
  loop?: boolean;
};

export type CountdownTimerReturn = {
  remainingTime: Readonly<Ref<number>>;
  formattedTime: Readonly<Ref<string>>;
  progress: Readonly<Ref<number>>;
  isActive: Readonly<Ref<boolean>>;
  isCompleted: Readonly<Ref<boolean>>;
  start: () => void;
  pause: () => void;
  reset: () => void;
  stop: () => void;
};

export const useCountdownTimer = (config: CountdownTimerConfig): CountdownTimerReturn => {
  const { duration, onTick, onComplete, autoStart = true, loop = false } = config;

  const remainingTime = ref<number>(duration);
  const isActive = ref<boolean>(false);
  const isCompleted = ref<boolean>(false);
  let intervalId: number | null = null;

  const formattedTime = computed((): string => {
    const minutes = Math.floor(remainingTime.value / 60);
    const seconds = remainingTime.value % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  });

  const progress = computed((): number => {
    return duration > 0 ? (duration - remainingTime.value) / duration : 0;
  });

  const debouncedOnTick = useDebounceFn((remaining: number) => {
    onTick?.(remaining);
  }, 100);

  const tick = (): void => {
    if (remainingTime.value <= 0) {
      isCompleted.value = true;
      isActive.value = false;

      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }

      onComplete?.();

      if (loop) {
        reset();
        start();
      }
      return;
    }

    remainingTime.value--;
    debouncedOnTick(remainingTime.value);
  };

  const start = (): void => {
    if (isActive.value || isCompleted.value) return;

    isActive.value = true;
    isCompleted.value = false;
    intervalId = window.setInterval(tick, 1000);
  };

  const pause = (): void => {
    if (!isActive.value) return;

    isActive.value = false;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };

  const reset = (): void => {
    pause();
    remainingTime.value = duration;
    isCompleted.value = false;
  };

  const stop = (): void => {
    pause();
    remainingTime.value = 0;
    isCompleted.value = true;
  };

  // Cleanup on unmount
  onUnmounted(() => {
    if (intervalId) {
      clearInterval(intervalId);
    }
  });

  // Auto-start if configured
  if (autoStart) {
    start();
  }

  return {
    remainingTime: readonly(remainingTime),
    formattedTime: readonly(formattedTime),
    progress: readonly(progress),
    isActive: readonly(isActive),
    isCompleted: readonly(isCompleted),
    start,
    pause,
    reset,
    stop,
  };
};
