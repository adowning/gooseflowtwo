import { onUnmounted } from "vue";

/**
 * Composable providing time-related utilities with automatic cleanup.
 */
export function useTime() {
  const timeoutIds: number[] = [];

  /**
   * Delays the execution for a specified number of milliseconds.
   * Automatically cleared if the component is unmounted.
   *
   * @param ms - Milliseconds to delay
   */
  const delay = (ms: number): Promise<void> => {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        const index = timeoutIds.indexOf(id);
        if (index > -1) timeoutIds.splice(index, 1);
        resolve();
      }, ms);
      timeoutIds.push(id);
    });
  };

  onUnmounted(() => {
    timeoutIds.forEach((id) => window.clearTimeout(id));
    timeoutIds.length = 0;
  });

  return {
    delay,
  };
}
