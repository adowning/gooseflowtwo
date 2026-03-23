import { readonly, ref } from "vue";

// Snackbar notification types
export interface SnackbarOptions {
  variant?: "success" | "error" | "warning" | "info";
  timeout?: number;
  position?: "top" | "bottom";
}

export interface SnackbarItem extends SnackbarOptions {
  id: number;
  message: string;
  timer?: number;
}

// Global state
const notifications = ref<SnackbarItem[]>([]);

// Composable function
export function useSnackbar() {
  const removeSnackbar = (id: number) => {
    const index = notifications.value.findIndex((n) => n.id === id);
    if (index !== -1) {
      const item = notifications.value[index];
      if (item?.timer) {
        clearTimeout(item.timer);
      }
      notifications.value.splice(index, 1);
    }
  };

  function enqueueSnackbar(message: string, options: SnackbarOptions = {}) {
    const id = Date.now();
    const timeout = options.timeout ?? 3000;

    const item: SnackbarItem = {
      id,
      message,
      ...options,
    };

    if (timeout > 0) {
      item.timer = window.setTimeout(() => removeSnackbar(id), timeout);
    }

    notifications.value.push(item);
  }

  return {
    notifications: readonly(notifications),
    enqueueSnackbar,
    removeSnackbar,
  };
}
